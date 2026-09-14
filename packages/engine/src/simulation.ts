/**
 * L'automate à information parfaite.
 *
 * Il ne remplace pas un joueur : il donne la **borne supérieure**. Si lui ne
 * finit pas un service en trois minutes avec trois étoiles, personne ne le
 * fera — et si lui passe dix secondes sans avoir rien à faire, le joueur les
 * passera aussi, à ceci près qu'il fermera l'onglet.
 *
 * Il vit dans le moteur, donc il est pur : son hasard vient d'une graine, son
 * temps d'un `dt` fixe. Cent secondes de chaîne coûtent une milliseconde.
 *
 * Trois mesures, et ce sont exactement les trois défauts que l'audit de v1 a
 * chiffrés : la durée du service, les étoiles atteignables, et le plus long
 * moment où il n'y a rien à faire.
 */

import type { Chaine, Piece } from './chaine';
import { ZONE_DOREE, basculerDecor, defourner, regler, verser } from './chaine';
import type { Decor, Forme, Glacage, Parfum } from './gateau';
import { dansLaZone, zoneDuPoste } from './postes';
import type { Partie } from './partie';
import { jouer, nouvellePartie, objectifsDe } from './partie';

export interface Mesure {
  graine: number;
  numero: number;
  secondes: number;
  etoiles: number;
  livrees: number;
  parfaits: number;
  faches: number;
  jetes: number;
  score: number;
  /** Nombre de gestes que l'automate a dû faire. */
  gestes: number;
  /**
   * Le plus long intervalle, en secondes, entre deux gestes — ou avant le
   * premier. C'est le temps mort au sens de l'audit : le joueur regarde le
   * tapis et n'a rien à faire.
   */
  plusLongVide: number;
  /**
   * Ce qu'il reste à regarder après le dernier geste : le dernier gâteau qui
   * glisse vers la vitrine. Compté à part parce qu'aucun levier de rythme ne
   * le raccourcit — c'est la longueur de tapis après le dernier poste — et
   * parce que c'est la chute du service, pas un trou dedans.
   */
  traine: number;
  /** Secondes par gâteau livré. */
  cadence: number;
}

const PAS = 1 / 60;
const LIMITE = 60 * 8; // huit minutes : au-delà, le service ne finit pas

/** La pièce que ce poste servirait, celle qui en sortira la première. */
function cible(chaine: Chaine, poste: 'pate' | 'four' | 'decor'): Piece | undefined {
  let trouvee: Piece | undefined;
  for (const p of chaine.pieces) {
    if (p.passes.includes(poste)) continue;
    if (!dansLaZone(poste, p.x)) continue;
    if (!trouvee || p.x > trouvee.x) trouvee = p;
  }
  return trouvee;
}

/**
 * Un geste, nommé comme le pupitre le nomme.
 *
 * `poste` est le groupe de boutons, `cle` est la valeur — exactement le couple
 * que `BoutonVue` porte côté client. C'est ce qui permet à l'automate du
 * navigateur (`scripts/jouer-les-dix.mjs`) de jouer **la même stratégie** que
 * la simulation sans la réécrire : elle lit un geste ici, elle cherche ce
 * bouton-là dans le DOM, elle le presse. Si les deux divergent un jour, c'est
 * l'écran qui ment, et c'est précisément ce qu'on veut mesurer.
 */
export type Geste =
  | { poste: 'four'; cle: 'defourner' }
  | { poste: 'moule'; cle: Forme }
  | { poste: 'glacage'; cle: Glacage }
  | { poste: 'pate'; cle: Parfum }
  | { poste: 'decor'; cle: Decor };

/**
 * Ce que l'automate ferait à cet instant, ou `null` s'il n'y a rien à faire.
 *
 * L'ordre des priorités est celui d'un bon joueur : d'abord ce qui se ferme
 * (le four, qui a un instant juste), puis ce qui se pré-règle et va être
 * prélevé, puis ce qui reste.
 *
 * Pur, sans effet, et sans partie modifiée : c'est une **décision**, pas un
 * coup joué. `unGeste` l'applique au moteur, l'automate la presse à l'écran.
 */
export function prochainGeste(partie: Partie): Geste | null {
  const c = partie.chaine;

  // 1. Défourner dans la bande dorée. C'est la seule fenêtre qu'on ne rattrape
  //    pas : elle se ferme, et un gâteau brûlé coûte la cinquième étoile.
  const auFour = cible(c, 'four');
  if (auFour && auFour.defourneA === null) {
    const z = zoneDuPoste('four');
    const avancement = (auFour.x - z.debut) / (z.fin - z.debut);
    if (avancement >= (ZONE_DOREE.debut + ZONE_DOREE.fin) / 2 - 0.02) {
      return { poste: 'four', cle: 'defourner' };
    }
  }

  // 2. Régler le moule si le prochain à verrouiller veut autre chose.
  const enFenetre = c.pieces
    .filter((p) => !p.passes.includes('moule'))
    .sort((a, b) => b.x - a.x)[0];
  const voulueMoule = enFenetre?.commande.gateau.forme ?? c.file[0]?.gateau.forme;
  if (voulueMoule && c.reglages.moule !== voulueMoule) {
    return { poste: 'moule', cle: voulueMoule };
  }

  // 3. Régler le glaçage pour le moule qui va franchir le poste.
  if (c.palier.postes.includes('glacage')) {
    const prochain = c.pieces
      .filter((p) => !p.passes.includes('glacage'))
      .sort((a, b) => b.x - a.x)[0];
    const voulu = prochain?.commande.gateau.glacage;
    if (voulu && c.reglages.glacage !== voulu) {
      return { poste: 'glacage', cle: voulu };
    }
  }

  // 4. Verser l'étage suivant.
  const aLaPate = cible(c, 'pate');
  if (aLaPate) {
    const fait = aLaPate.gateau.couches.length;
    const suivant = aLaPate.commande.gateau.couches[fait];
    if (suivant) return { poste: 'pate', cle: suivant };
  }

  // 5. Poser ou retirer un décor.
  const auDecor = cible(c, 'decor');
  if (auDecor) {
    const voulus = auDecor.commande.gateau.decors;
    const poses = auDecor.gateau.decors;
    const aPoser = voulus.find((d) => !poses.includes(d));
    const aRetirer = poses.find((d) => !voulus.includes(d));
    const decor = aPoser ?? aRetirer;
    if (decor) return { poste: 'decor', cle: decor };
  }

  return null;
}

/** La décision ci-dessus, appliquée au moteur. Au plus un geste par pas. */
function unGeste(partie: Partie): { partie: Partie; agi: boolean } {
  const g = prochainGeste(partie);
  if (!g) return { partie, agi: false };
  const c = partie.chaine;
  switch (g.poste) {
    case 'four':
      return { partie: { ...partie, chaine: defourner(c) }, agi: true };
    case 'moule':
      return { partie: { ...partie, chaine: regler(c, 'moule', g.cle) }, agi: true };
    case 'glacage':
      return { partie: { ...partie, chaine: regler(c, 'glacage', g.cle) }, agi: true };
    case 'pate':
      return { partie: { ...partie, chaine: verser(c, g.cle) }, agi: true };
    case 'decor':
      return { partie: { ...partie, chaine: basculerDecor(c, g.cle) }, agi: true };
  }
}

/** Joue un service entier à information parfaite, et rend ce qu'on en mesure. */
export function jouerParfaitement(numero: number, graine: number): Mesure {
  let partie = nouvellePartie('service', graine, { numeroService: numero });
  let secondes = 0;
  let gestes = 0;
  let depuisLeDernierGeste = 0;
  let plusLongVide = 0;
  let dernierGeste = 0;

  while (!partie.finie && secondes < LIMITE) {
    // Au plus quatre gestes par pas : un joueur ne tape pas soixante fois par
    // seconde, et laisser l'automate le faire cacherait les moments de bourre.
    for (let i = 0; i < 4; i += 1) {
      const essai = unGeste(partie);
      if (!essai.agi) break;
      partie = essai.partie;
      gestes += 1;
      if (depuisLeDernierGeste > plusLongVide) plusLongVide = depuisLeDernierGeste;
      depuisLeDernierGeste = 0;
      dernierGeste = secondes;
    }

    partie = jouer(partie, PAS).partie;
    secondes += PAS;
    depuisLeDernierGeste += PAS;
  }

  const { etoiles } = objectifsDe(partie);
  return {
    graine,
    numero,
    secondes: Math.round(secondes * 10) / 10,
    etoiles,
    livrees: partie.livrees,
    parfaits: partie.parfaits,
    faches: partie.faches,
    jetes: partie.jetes,
    score: partie.score,
    gestes,
    plusLongVide: Math.round(plusLongVide * 10) / 10,
    traine: Math.round((secondes - dernierGeste) * 10) / 10,
    cadence: partie.livrees === 0 ? 0 : Math.round((secondes / partie.livrees) * 10) / 10,
  };
}

/** Le tableau que la tâche de réglage lit. Sert aussi de rapport à l'écran. */
export function tableauDesServices(graines: readonly number[]): Mesure[][] {
  return Array.from({ length: 10 }, (_, i) =>
    graines.map((g) => jouerParfaitement(i + 1, g)),
  );
}
