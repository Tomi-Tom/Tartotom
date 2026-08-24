/**
 * Quel pupitre montrer, quand il n'y a la place que pour un.
 *
 * Sur un téléphone, les sept pupitres ne tiennent pas côte à côte, et les
 * réduire jusqu'à ce qu'ils rentrent donnerait sept rangées de boutons
 * illisibles — la première loi de `docs/mobile.md` de la collection l'interdit
 * explicitement. On en montre donc un seul, en grand, et c'est ce module qui
 * décide lequel.
 *
 * La règle : **ce qui va expirer d'abord**. Un poste d'action dont la zone est
 * occupée l'emporte toujours, parce qu'on ne peut plus y revenir une fois le
 * moule passé ; un poste de réglage peut attendre, puisque la molette garde sa
 * position. À égalité, on prend le moule le plus avancé.
 *
 * Le joueur peut toujours forcer : son choix tient quelques secondes, puis le
 * suivi automatique reprend la main. Sans cette reprise, un joueur qui a ouvert
 * le pupitre des décors pour regarder perd son gâteau au four sans comprendre.
 */

import type { Chaine, Poste } from '@tartopom/engine';
import { ETAGES_MAX, dansLaZone, repereDe } from '@tartopom/engine';

/** Combien de temps un choix manuel tient avant que le suivi reprenne. */
export const PATIENCE_MANUELLE = 3.5;

/** Les trois postes qui exigent d'être là. Ce sont eux qui commandent l'écran. */
export const ACTIONS: Poste[] = ['pate', 'four', 'decor'];

/** Ce poste a-t-il encore quelque chose à recevoir de ce moule ? */
export function utile(chaine: Chaine, poste: Poste): boolean {
  return chaine.pieces.some((piece) => {
    if (piece.passes.includes(poste)) return false;
    if (!dansLaZone(poste, piece.x)) return false;
    if (poste === 'pate' && piece.gateau.couches.length >= ETAGES_MAX) return false;
    if (poste === 'four' && piece.defourneA !== null) return false;
    return true;
  });
}

/** Combien de tapis il reste avant que ce moule ne quitte la zone du poste. */
function marge(chaine: Chaine, poste: Poste): number {
  const repere = repereDe(poste);
  let plusCourte = Number.POSITIVE_INFINITY;
  for (const piece of chaine.pieces) {
    if (piece.passes.includes(poste)) continue;
    if (!dansLaZone(poste, piece.x)) continue;
    plusCourte = Math.min(plusCourte, repere.position + repere.rayon - piece.x);
  }
  return plusCourte;
}

/**
 * Quels postes d'action ont un moule sous la main, en une chaîne comparable.
 *
 * C'est ce qui décide si les boutons sont vivants ou gris, et **il faut que la
 * signature de re-rendu la contienne**. Le premier montage du jeu ne la
 * comprenait pas : un moule pouvait entrer dans la zone de la pâte sans qu'une
 * seule valeur suivie ne bouge — ni le nombre d'étages, ni les postes franchis,
 * ni même le pupitre conseillé, qui affichait déjà « Pâte » par anticipation.
 * Les boutons restaient donc gris pendant toute la traversée, et le jeu était
 * strictement injouable alors que le moteur, lui, fonctionnait parfaitement.
 *
 * La leçon vaut au-delà d'ici : une signature de re-rendu doit contenir ce que
 * l'écran *affiche*, et non ce que l'état *contient*.
 */
export function occupations(chaine: Chaine): string {
  return ACTIONS.map((poste) =>
    chaine.palier.postes.includes(poste) && utile(chaine, poste) ? '1' : '0',
  ).join('');
}

export function posteConseille(chaine: Chaine): Poste {
  const ouverts = new Set(chaine.palier.postes);

  const pressants = ACTIONS.filter((p) => ouverts.has(p) && utile(chaine, p));
  if (pressants.length > 0) {
    return pressants.reduce((a, b) => (marge(chaine, a) <= marge(chaine, b) ? a : b));
  }

  // Rien d'urgent : on montre le prochain poste que le moule de tête va
  // franchir, pour qu'on ait le temps de le régler d'avance.
  const tete = chaine.pieces.reduce<number | null>(
    (max, p) => (max === null || p.x > max ? p.x : max),
    null,
  );
  if (tete !== null) {
    const suivant = chaine.palier.postes
      .filter((p) => ouverts.has(p) && repereDe(p).position > tete)
      .sort((a, b) => repereDe(a).position - repereDe(b).position)[0];
    if (suivant) return suivant;
  }

  return 'moule';
}

/** Le poste réellement ouvert à l'écran, en tenant compte du choix manuel. */
export function pupitreAMontrer(
  chaine: Chaine,
  manuel: Poste | null,
  depuis: number,
  temps: number,
): Poste {
  if (manuel && temps - depuis < PATIENCE_MANUELLE && chaine.palier.postes.includes(manuel)) {
    return manuel;
  }
  return posteConseille(chaine);
}
