/**
 * De l'état à ce que le joueur voit.
 *
 * Ce module est la réponse au défaut qui a coûté le plus cher à v1 : le moteur
 * était juste, ses deux cent vingt tests étaient verts, et le jeu était
 * strictement injouable parce que la **traduction** état → affichage était
 * fausse et que rien ne la regardait. La leçon (`signature-de-rerendu`) a été
 * apprise une fois et n'avait pas été généralisée.
 *
 * Elle l'est ici, dans la structure : la file et le pupitre ne sont pas
 * calculés dans un composant React, ils sont calculés par cette fonction pure,
 * sans navigateur, et testés comme le moteur. « Au tick 312, le bouton chocolat
 * est vivant et porte l'échéance 1,4 s » est une assertion, pas une impression.
 *
 * Rien ici ne connaît le DOM, le canvas, `window` ni React. Ce qui bouge à
 * soixante images par seconde — le tapis, les moules, les particules — n'y
 * passe pas : c'est l'affaire du canvas, qui lit la chaîne directement.
 */

import type { Critere, Gateau, Livraison, Partie, Piece, Poste } from '@tartopom/engine';
import {
  DECOR_COURT,
  LIBELLE_CRITERE,
  bilanDeLaPiece,
  irrattrapable,
  nomForme,
  nomParfum,
} from '@tartopom/engine';

/**
 * Le fil de couleur qui relie une carte à son moule.
 *
 * Quatre teintes prises **hors des bandes de parfum** : le jeu demande déjà de
 * distinguer huit parfums à la teinte, et une cinquième famille de couleur qui
 * les recouperait ferait exactement le contraire de ce qu'on cherche. Ce sont
 * les quatre couleurs de la faïence, du tablier et du carrelage.
 *
 * Le fil est attribué par `piece.id`, pas par le rang dans la file : il doit
 * rester le même tant que le moule est sur le tapis, sinon les fils changent
 * de couleur sous l'œil à chaque livraison. Aucun palier ne met plus de trois
 * moules à la fois, et il y a quatre fils.
 */
export const FILS = ['#3c6e8f', '#b0563a', '#5d7f4e', '#7a5a8c'] as const;

/** Combien de cartes au plus. Au-delà, on ne les lit plus. */
export const CARTES_MAX = 3;

export interface LigneCritere {
  critere: Critere;
  /** Le libellé du poste : « Forme », « Étages », « Glaçage », « Décor ». */
  poste: string;
  /** Ce que le client veut, en toutes lettres : « cœur », « 2 étages chocolat ». */
  texte: string;
  etat: 'attente' | 'juste' | 'faux';
}

export interface CarteVue {
  pieceId: number;
  nom: string;
  /** La graine du visage. Le canvas s'en sert, la carte aussi. */
  visage: number;
  couleur: string;
  commande: Gateau;
  /** Ce que le moule porte en ce moment, pour le verdict de livraison. */
  enCours: Gateau;
  lignes: LigneCritere[];
  /** De 1 (il vient d'entrer) à 0 (il arrive au comptoir). */
  patience: number;
  /** La position du moule sur le tapis : sert à tracer le fil. */
  avancement: number;
  /** Vrai quand ce gâteau est déjà perdu et que la poubelle est une bonne idée. */
  compromis: boolean;
}

/** Ce que la carte écrit pour un critère. Jamais un identifiant d'énumération. */
export function phraseDuCritere(critere: Critere, voulu: Gateau): string {
  switch (critere) {
    case 'forme':
      return nomForme(voulu.forme);
    case 'etages': {
      const n = voulu.couches.length;
      const parfums = [...new Set(voulu.couches)].map(nomParfum);
      if (n === 0) return 'moule vide';
      if (parfums.length === 1) return `${n} étage${n > 1 ? 's' : ''} ${parfums[0]}`;
      return `${n} étages ${voulu.couches.map(nomParfum).join(', ')}`;
    }
    case 'glacage':
      return voulu.glacage === 'aucun' ? 'sans glaçage' : `glaçage ${nomParfum(voulu.glacage)}`;
    case 'decor':
      return voulu.decors.length === 0
        ? 'sans décor'
        : voulu.decors.map((d) => DECOR_COURT[d]).join(' + ');
  }
}

/** Le fil d'un moule, stable tant qu'il est sur le tapis. */
export function filDe(pieceId: number): string {
  return FILS[pieceId % FILS.length] as string;
}

function carteDe(piece: Piece): CarteVue {
  const cases = bilanDeLaPiece(piece);
  return {
    pieceId: piece.id,
    nom: piece.commande.client.nom,
    visage: piece.commande.client.graine,
    couleur: filDe(piece.id),
    commande: piece.commande.gateau,
    enCours: piece.gateau,
    lignes: cases.map((c) => ({
      critere: c.critere,
      poste: LIBELLE_CRITERE[c.critere],
      texte: phraseDuCritere(c.critere, piece.commande.gateau),
      etat: c.etat,
    })),
    patience: Math.max(0, Math.min(1, 1 - piece.x)),
    avancement: piece.x,
    compromis: irrattrapable(piece),
  };
}

/** La file : une carte par moule, le plus avancé en tête, trois au plus. */
function fileDe(partie: Partie): CarteVue[] {
  return [...partie.chaine.pieces]
    .sort((a, b) => b.x - a.x)
    .slice(0, CARTES_MAX)
    .map(carteDe);
}

export interface EtatVue {
  partie: Partie;
  /** Les gâteaux parfaits déjà servis, dans l'ordre. */
  vitrine: Gateau[];
  verdict: { livraison: Livraison; age: number } | null;
  /** Vrai sous 720 px : un seul groupe de pupitre à la fois. */
  etroit: boolean;
  /** Écrire le signe de chaque parfum sur les pastilles et les gâteaux. */
  motifs?: boolean;
}

export interface Vue {
  file: CarteVue[];
}

export function vue(etat: EtatVue): Vue {
  return { file: fileDe(etat.partie) };
}
