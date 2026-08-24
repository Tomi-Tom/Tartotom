/**
 * Ce que le joueur devrait savoir **pendant** que le gâteau avance.
 *
 * Jusqu'ici, tout le savoir du moteur sur un gâteau arrivait d'un coup à la
 * livraison, sous forme de bulletin. Entre l'entrée du moule et la vitrine —
 * c'est-à-dire pendant les vingt secondes où le joueur décide de tout — l'écran
 * ne pouvait rien dire d'autre que « voici la commande, voici le gâteau,
 * débrouillez-vous ». Comparer deux dessins de tête, sept fois par gâteau, trois
 * gâteaux à la fois, est le vrai coût qui rendait la boucle illisible.
 *
 * Ce module rend deux choses, toutes deux gratuites parce que la chaîne est
 * déterministe :
 *
 * — **ce qui est déjà scellé**, et si c'est juste ou faux. Un poste franchi fige
 *   sa valeur ; `Piece.passes` le sait depuis toujours et personne ne l'avait
 *   jamais montré.
 *
 * — **ce qui va mal tourner**, avant que cela n'arrive. Un poste de réglage est
 *   entièrement prévisible : si la molette du glaçage est sur fraise et que le
 *   moule qui approche veut de la myrtille, on le sait déjà. Avertir avant la
 *   faute plutôt que sanctionner après est la différence entre une machine
 *   qu'on pilote et une loterie.
 */

import type { Chaine, Piece } from './chaine';
import type { Commande } from './commande';
import type { Critere } from './criteres';
import type { Gateau } from './gateau';
import { nomFinition, nomForme, nomGarniture, nomParfum } from './nom';
import { critereJuste } from './note';
import type { Poste } from './postes';

/** L'état d'un critère à un instant donné. */
export type EtatCritere = 'attente' | 'juste' | 'faux';

export interface Case {
  critere: Critere;
  etat: EtatCritere;
  /** Le poste qui scelle ce critère. */
  poste: Poste;
}

/**
 * Quel poste scelle quel critère.
 *
 * La correspondance est presque un pour un, et c'est voulu : chaque poste du
 * tapis répond d'exactement un critère de la commande, ce qui permet de ranger
 * la fiche dans l'ordre où la machine travaille. Le joueur n'a alors qu'un seul
 * curseur mental, qui avance de gauche à droite sur la fiche et sur le tapis en
 * même temps.
 */
export const POSTE_DU_CRITERE: Record<Critere, Poste> = {
  forme: 'moule',
  etages: 'pate',
  garniture: 'garniture',
  glacage: 'glacage',
  finition: 'finition',
  decor: 'decor',
};

/**
 * L'état de chaque critère d'une commande, dans l'ordre du tapis.
 *
 * `passes` vient de la pièce : un critère dont le poste n'est pas encore
 * franchi reste en attente, même si le gâteau porte déjà une valeur — on peut
 * encore la changer, donc l'annoncer fausse serait un mensonge.
 */
export function bilanPartiel(
  commande: Commande,
  gateau: Gateau,
  passes: readonly Poste[],
): Case[] {
  return commande.criteres.map((critere) => {
    const poste = POSTE_DU_CRITERE[critere];
    if (!passes.includes(poste)) return { critere, etat: 'attente', poste };
    return {
      critere,
      etat: critereJuste(critere, commande.gateau, gateau) ? 'juste' : 'faux',
      poste,
    };
  });
}

/** Le même, pour une pièce du tapis. */
export function bilanDeLaPiece(piece: Piece): Case[] {
  return bilanPartiel(piece.commande, piece.gateau, piece.passes);
}

/** Combien de critères sont déjà ratés sans retour possible. */
export function dejaRates(piece: Piece): number {
  return bilanDeLaPiece(piece).filter((c) => c.etat === 'faux').length;
}

/**
 * Ce gâteau est-il déjà perdu ?
 *
 * Un client repart fâché en dessous de deux étoiles, ce qui arrive dès qu'une
 * bonne moitié des critères est fausse. On ne le dit qu'à coup sûr : le seuil
 * est franchi quand les critères déjà ratés suffisent, à eux seuls, à faire
 * tomber la note — même si tout le reste est parfait. C'est cette certitude qui
 * fait de la poubelle une décision plutôt qu'un pari.
 */
export function irrattrapable(piece: Piece): boolean {
  const cases = bilanDeLaPiece(piece);
  if (cases.length === 0) return false;
  const rates = cases.filter((c) => c.etat === 'faux').length;
  // Avec la moitié des critères faux et une cuisson parfaite, la note tombe à
  // deux étoiles ; au-delà, elle passe sous le seuil du client fâché.
  return rates * 2 > cases.length;
}

export interface Desaccord {
  poste: Poste;
  /** L'identifiant du moule concerné, ou `null` s'il s'agit du prochain à entrer. */
  pieceId: number | null;
  /** Ce que la molette donnera. */
  affiche: string;
  /** Ce que la commande veut. */
  voulu: string;
}

/**
 * Les valeurs sont nommées **en français dès ici**.
 *
 * Un désaccord finit sous les yeux du joueur, en toutes lettres, dans la chip de
 * la molette : « sans → crème ». Rendre l'identifiant brut de l'énumération
 * ferait écrire « creme » et « aucune » — c'est-à-dire du code, à l'endroit du
 * jeu où l'on a deux secondes pour lire et agir. Le nommage est bijectif, donc
 * la comparaison qui suit ne change pas de sens.
 */
function valeurAffichee(chaine: Chaine, poste: Poste): string | null {
  const r = chaine.reglages;
  switch (poste) {
    case 'moule':
      return nomForme(r.moule);
    case 'garniture':
      return r.garniture === 'aucune' ? 'sans' : nomGarniture(r.garniture);
    case 'glacage':
      return r.glacage === 'aucun' ? 'sans' : nomParfum(r.glacage);
    case 'finition':
      return nomFinition(r.finition);
    default:
      return null;
  }
}

/** Ce que la commande attend de ce poste. */
function valeurVoulue(commande: Commande, poste: Poste): string | null {
  const g = commande.gateau;
  switch (poste) {
    case 'moule':
      return nomForme(g.forme);
    case 'garniture':
      if (g.couches.length < 2) return null;
      return g.garniture === 'aucune' ? 'sans' : nomGarniture(g.garniture);
    case 'glacage':
      return g.glacage === 'aucun' ? 'sans' : nomParfum(g.glacage);
    case 'finition':
      return g.glacage === 'aucun' ? null : nomFinition(g.finition);
    default:
      return null;
  }
}

/**
 * Les molettes qui vont fabriquer une erreur.
 *
 * Pour chaque poste de réglage ouvert, on compare ce qu'il affiche à ce
 * qu'attendent les moules qui ne l'ont pas encore franchi — et, pour le moule,
 * à ce qu'attend la prochaine commande de la file, puisque la forme est prise
 * à l'entrée du tapis.
 *
 * Un poste ne figure qu'une fois : c'est le moule le plus proche qui compte,
 * puisque c'est lui qui franchira le poste en premier.
 */
export function desaccords(chaine: Chaine): Desaccord[] {
  const trouves: Desaccord[] = [];
  const ouverts = chaine.palier.postes;

  for (const poste of ouverts) {
    const affiche = valeurAffichee(chaine, poste);
    if (affiche === null) continue;

    if (poste === 'moule') {
      const prochaine = chaine.file[0];
      if (!prochaine) continue;
      const voulu = valeurVoulue(prochaine, 'moule');
      if (voulu !== null && voulu !== affiche) {
        trouves.push({ poste, pieceId: null, affiche, voulu });
      }
      continue;
    }

    // Le moule le plus avancé parmi ceux qui n'ont pas encore franchi ce poste :
    // c'est celui que la molette servira en premier.
    let cible: Piece | undefined;
    for (const piece of chaine.pieces) {
      if (piece.passes.includes(poste)) continue;
      if (!cible || piece.x > cible.x) cible = piece;
    }
    if (!cible) continue;

    const voulu = valeurVoulue(cible.commande, poste);
    if (voulu !== null && voulu !== affiche) {
      trouves.push({ poste, pieceId: cible.id, affiche, voulu });
    }
  }

  return trouves;
}

/** Les postes en désaccord, sous une forme comparable d'une image à l'autre. */
export function signatureDesaccords(chaine: Chaine): string {
  return desaccords(chaine)
    .map((d) => `${d.poste}:${d.pieceId ?? 'x'}`)
    .join(',');
}
