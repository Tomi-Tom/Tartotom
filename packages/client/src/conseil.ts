/**
 * Ce qui réclame le joueur, et quand.
 *
 * ## Ce module a changé de métier
 *
 * Il décidait autrefois **quel unique pupitre montrer**, les sept postes se
 * partageant un guichet unique sur téléphone. C'était la cause du « la boucle
 * est incompréhensible », et on peut le chiffrer : au neuvième service, les
 * trois postes d'action réclament ensemble 22 % du temps et à deux 27 %, si
 * bien que la moitié d'un service se jouait avec au moins une urgence
 * invisible. Pire, la règle « le poste dont la marge est la plus courte »
 * donnait structurellement la priorité à la pâte, dont la zone se ferme tôt :
 * **62 % de la fenêtre dorée du four se jouait sans le bouton Défourner à
 * l'écran**, pour le seul geste du jeu qui décide de la qualité.
 *
 * Les trois postes d'action sont désormais **tous visibles en permanence**, et
 * rien ne bascule plus tout seul. Ce module ne choisit plus : il dit simplement
 * ce qui réclame, pour que l'écran le souligne.
 *
 * ## La règle de complétion
 *
 * Un poste cesse de réclamer quand **la commande est satisfaite**, pas quand le
 * plafond du jeu est atteint. La version d'avant ne libérait la pâte qu'à trois
 * étages : un joueur qui versait exactement l'étage demandé restait accroché au
 * poste, donc puni d'avoir bien joué.
 */

import type { Chaine, Piece, Poste } from '@tartopom/engine';
import { dansLaZone, desaccords, repereDe } from '@tartopom/engine';

/** Les trois postes qui exigent d'être là. Ce sont eux qui commandent l'écran. */
export const ACTIONS: Poste[] = ['pate', 'four', 'decor'];

/** Les quatre molettes, qui peuvent attendre parce qu'elles gardent leur position. */
export const MOLETTES: Poste[] = ['moule', 'garniture', 'glacage', 'finition'];

/** Ce poste a-t-il encore quelque chose à donner à ce moule-là ? */
export function reclamePour(piece: Piece, poste: Poste): boolean {
  switch (poste) {
    case 'pate':
      // Ce que la commande demande, jamais le plafond du catalogue.
      return piece.gateau.couches.length < piece.commande.gateau.couches.length;
    case 'four':
      return piece.defourneA === null;
    case 'decor': {
      const voulus = piece.commande.gateau.decors;
      const poses = piece.gateau.decors;
      return (
        voulus.some((d) => !poses.includes(d)) || poses.some((d) => !voulus.includes(d))
      );
    }
    default:
      return false;
  }
}

/** Ce poste a-t-il un moule sous la main, à qui il reste quelque chose à donner ? */
export function utile(chaine: Chaine, poste: Poste): boolean {
  return chaine.pieces.some(
    (piece) =>
      !piece.passes.includes(poste) && dansLaZone(poste, piece.x) && reclamePour(piece, poste),
  );
}

/** Le moule qu'un appui sur ce poste servirait : le plus avancé qui réclame encore. */
export function cibleDuPoste(chaine: Chaine, poste: Poste): Piece | undefined {
  let trouvee: Piece | undefined;
  for (const piece of chaine.pieces) {
    if (piece.passes.includes(poste)) continue;
    if (!dansLaZone(poste, piece.x)) continue;
    if (!reclamePour(piece, poste)) continue;
    if (!trouvee || piece.x > trouvee.x) trouvee = piece;
  }
  return trouvee;
}

/**
 * Combien de tapis il reste avant que ce poste ne se ferme pour son moule.
 *
 * Rendu de 1 (le moule vient d'entrer dans la zone) à 0 (il en sort), pour
 * qu'une jauge puisse s'en servir sans rien savoir des rayons.
 */
export function margeDuPoste(chaine: Chaine, poste: Poste): number | null {
  const cible = cibleDuPoste(chaine, poste);
  if (!cible) return null;
  const repere = repereDe(poste);
  const reste = repere.position + repere.rayon - cible.x;
  return Math.max(0, Math.min(1, reste / (repere.rayon * 2)));
}

/**
 * Quels postes d'action ont un moule sous la main, en une chaîne comparable.
 *
 * C'est ce qui allume ou éteint les boutons, et **il faut que la signature de
 * re-rendu la contienne**. Le premier montage du jeu ne la comprenait pas : un
 * moule pouvait entrer dans la zone de la pâte sans qu'une seule valeur suivie
 * ne bouge, le HTML n'était pas refait, et les boutons restaient gris pendant
 * toute la traversée — moteur intact, jeu injouable.
 *
 * La leçon vaut au-delà d'ici : une signature de re-rendu doit contenir ce que
 * l'écran *affiche*, et non ce que l'état *contient*.
 */
export function occupations(chaine: Chaine): string {
  return ACTIONS.map((poste) =>
    chaine.palier.postes.includes(poste) && utile(chaine, poste) ? '1' : '0',
  ).join('');
}

/** Les postes d'action ouverts à ce palier, dans l'ordre du tapis. */
export function actionsOuvertes(chaine: Chaine): Poste[] {
  return ACTIONS.filter((p) => chaine.palier.postes.includes(p));
}

/** Les molettes ouvertes à ce palier, dans l'ordre du tapis. */
export function molettesOuvertes(chaine: Chaine): Poste[] {
  return MOLETTES.filter((p) => chaine.palier.postes.includes(p));
}

/**
 * L'erreur qu'une molette est sur le point de fabriquer, **avec son remède**.
 *
 * `desaccords` sait depuis le moteur qu'un réglage ne correspond pas à ce que le
 * moule qui approche demande. Reste à décider quand le dire, et comment.
 *
 * — **Quand.** Pas tout le temps. Un avertissement permanent n'est pas un
 *   avertissement : il apprend à ignorer la couleur qui le porte, et c'est
 *   justement celle du client fâché. On n'ouvre la bouche qu'à moins de deux
 *   secondes de tapis du prélèvement, c'est-à-dire au moment où l'on peut encore
 *   agir mais où l'on n'a plus le loisir d'y penser.
 *
 * — **Un seul à la fois**, le plus imminent. Quatre liserés rouges simultanés ne
 *   se hiérarchisent pas ; ils se subissent.
 *
 * — **Comment.** En donnant la réponse, pas le reproche : « fraise → myrtille ».
 *   Une alerte qui dit seulement qu'on a tort oblige à retourner lire la carte,
 *   c'est-à-dire à faire précisément le travail qu'on n'a pas le temps de faire.
 *
 * Le moule est écarté : sa forme est prise à l'entrée du tapis, sans zone ni
 * préavis, et le distributeur d'entrée le signale déjà par la couleur de son
 * cadre. Le dire deux fois n'ajouterait rien qu'un rouge de plus.
 */
export interface Remede {
  poste: Poste;
  /** Ce que la molette donnera. */
  affiche: string;
  /** Ce que le moule qui approche demande. */
  voulu: string;
}

/** Combien de tapis avant le prélèvement on ouvre la bouche. Environ deux secondes. */
export const PREVENIR_A = 0.12;

export function remedeImminent(chaine: Chaine, seuil = PREVENIR_A): Remede | null {
  let meilleur: { remede: Remede; distance: number } | null = null;

  for (const d of desaccords(chaine)) {
    if (d.poste === 'moule' || d.pieceId === null) continue;
    const cible = chaine.pieces.find((p) => p.id === d.pieceId);
    if (!cible) continue;
    const distance = repereDe(d.poste).position - cible.x;
    if (distance < 0 || distance > seuil) continue;
    if (!meilleur || distance < meilleur.distance) {
      meilleur = { remede: { poste: d.poste, affiche: d.affiche, voulu: d.voulu }, distance };
    }
  }

  return meilleur?.remede ?? null;
}

/** Le remède sous une forme comparable d'une image à l'autre, pour la signature. */
export function signatureRemede(chaine: Chaine): string {
  const r = remedeImminent(chaine);
  return r ? `${r.poste}:${r.voulu}` : '';
}
