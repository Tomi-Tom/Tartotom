/**
 * La partie : ce qui se souvient d'un gâteau à l'autre.
 *
 * Le tapis, lui, ne sait rien du score ni des vies — il ne sait qu'avancer et
 * livrer. Tout ce qui s'accumule vit ici, ce qui permet de faire tourner trois
 * modes très différents sur exactement la même chaîne.
 *
 * — **Le service** est le mode principal : dix journées numérotées, chacune
 *   avec un nombre fini de clients et trois objectifs. Elle se rejoue.
 * — **La nuit blanche** ne s'arrête pas : les paliers s'enchaînent au quota,
 *   et le seul verdict est le score.
 * — **Le défi** rejoue le même gâteau, celui qu'un code partagé décrit.
 *
 * La série est le seul multiplicateur du jeu, et elle ne compte que les gâteaux
 * **parfaits**. Un gâteau à quatre étoiles ne la casse pas, mais ne la fait pas
 * monter : servir correctement rapporte, servir exactement rapporte beaucoup,
 * et cette différence est tout ce qu'il y a à comprendre du barème.
 */

import type { Chaine, Franchissement, Livraison, Piece } from './chaine';
import {
  PRIX_POUBELLE,
  avancer,
  chaineVidee,
  changerDePalier,
  jeterDuTapis,
  nouvelleChaine,
} from './chaine';
import type { Gateau } from './gateau';
import type { Palier } from './paliers';
import { DERNIER_PALIER, palier } from './paliers';
import type { Bilan, Objectif, Service } from './services';
import { CLIENTS_PERDUS_MAX, DERNIER_SERVICE, evaluer, service } from './services';

export type Mode = 'service' | 'nuit' | 'defi';

export const VIES_DEPART = CLIENTS_PERDUS_MAX;
export const SECONDES_NUIT = 210;
export const SECONDES_DEFI = 90;
/** Ce qu'un client fâché coûte au chrono, faute de vies à prendre. */
export const PENALITE_CHRONO = 8;
/** Le multiplicateur plafonne : au-delà, la série ne récompense plus, elle écrase. */
export const SERIE_MAX = 10;

export interface Partie {
  mode: Mode;
  chaine: Chaine;
  /** Numéro du service, ou du palier courant en nuit blanche. */
  numeroPalier: number;
  /** Le service joué. Renseigné dans le seul mode Service. */
  service?: Service;
  score: number;
  /** Gâteaux parfaits d'affilée. */
  serie: number;
  meilleureSerie: number;
  vies: number;
  livrees: number;
  parfaits: number;
  faches: number;
  jetes: number;
  etoiles: number;
  /** Livrées depuis l'ouverture du palier courant. Sert à la nuit blanche. */
  dansLePalier: number;
  /** Secondes restantes, ou `null` quand le mode n'est pas chronométré. */
  chrono: number | null;
  finie: boolean;
  /** Vrai quand la journée est allée à son terme, faux quand on a perdu. */
  reussie: boolean;
  /** En mode Défi : le gâteau à reproduire. */
  cible?: Gateau;
}

export interface Retour {
  partie: Partie;
  livraisons: Livraison[];
  /** Les molettes qui viennent d'être prélevées par un moule, ce tour-ci. */
  franchissements: Franchissement[];
  /** Renseigné le tour où le palier change, en nuit blanche. */
  nouveauPalier?: Palier;
  viesPerdues: number;
  /** Vrai le tour exact où la partie se termine. */
  vientDeFinir: boolean;
}

export function multiplicateur(serie: number): number {
  return 1 + 0.2 * Math.min(serie, SERIE_MAX);
}

export function nouvellePartie(
  mode: Mode,
  graine: number,
  options: { numeroService?: number; cible?: Gateau } = {},
): Partie {
  const numero =
    mode === 'service'
      ? Math.min(Math.max(1, options.numeroService ?? 1), DERNIER_SERVICE)
      : mode === 'nuit'
        ? 1
        : DERNIER_PALIER;
  const s = mode === 'service' ? service(numero) : undefined;

  return {
    mode,
    chaine: nouvelleChaine(
      numero,
      graine,
      mode === 'defi' ? options.cible : undefined,
      s ? s.commandes : undefined,
    ),
    numeroPalier: numero,
    ...(s ? { service: s } : {}),
    score: 0,
    serie: 0,
    meilleureSerie: 0,
    // Seul le service compte des vies. La nuit blanche et le défi sont jugés
    // par le chrono, et cumuler les deux ferait deux comptes à rebours
    // concurrents dont on ne saurait jamais lequel va tomber le premier.
    vies: mode === 'service' ? VIES_DEPART : 0,
    livrees: 0,
    parfaits: 0,
    faches: 0,
    jetes: 0,
    etoiles: 0,
    dansLePalier: 0,
    chrono: mode === 'nuit' ? SECONDES_NUIT : mode === 'defi' ? SECONDES_DEFI : null,
    finie: false,
    reussie: false,
    ...(options.cible ? { cible: options.cible } : {}),
  };
}

/**
 * Jeter le gâteau le plus avancé. Rend la partie inchangée s'il n'y a rien à
 * jeter, pour que l'écran puisse appeler sans se défendre.
 */
export function jeter(partie: Partie): { partie: Partie; jetee: Piece | undefined } {
  if (partie.finie) return { partie, jetee: undefined };
  const { chaine, jetee } = jeterDuTapis(partie.chaine);
  if (!jetee) return { partie, jetee: undefined };
  return {
    partie: {
      ...partie,
      chaine,
      score: Math.max(0, partie.score - PRIX_POUBELLE),
      jetes: partie.jetes + 1,
    },
    jetee,
  };
}

/**
 * Un tour de boucle. Rendre un `Retour` plutôt qu'un simple état permet à
 * l'écran de savoir ce qui vient de se passer sans le déduire d'une
 * comparaison — comparer deux états pour retrouver un évènement, c'est
 * s'exposer à en manquer un quand deux gâteaux sortent dans la même image.
 */
export function jouer(partie: Partie, dt: number): Retour {
  if (partie.finie) {
    return { partie, livraisons: [], franchissements: [], viesPerdues: 0, vientDeFinir: false };
  }

  const { chaine, livraisons, franchissements } = avancer(partie.chaine, dt);

  let score = partie.score;
  let serie = partie.serie;
  let meilleureSerie = partie.meilleureSerie;
  let vies = partie.vies;
  let livrees = partie.livrees;
  let parfaits = partie.parfaits;
  let faches = partie.faches;
  let etoiles = partie.etoiles;
  let dansLePalier = partie.dansLePalier;
  let chrono = partie.chrono === null ? null : partie.chrono - dt;
  let viesPerdues = 0;

  for (const livraison of livraisons) {
    const b = livraison.bulletin;
    livrees += 1;
    dansLePalier += 1;
    etoiles += b.etoiles;
    if (b.parfait) {
      parfaits += 1;
      serie += 1;
      meilleureSerie = Math.max(meilleureSerie, serie);
    } else if (b.fache) {
      serie = 0;
    }
    // La série ne multiplie que les parfaits. Un gâteau correct rapporte ce
    // qu'il vaut, ni plus ni moins : sinon la série récompenserait le fait de
    // ne pas s'être trompé au point de fâcher, ce qui n'est pas un exploit.
    score += Math.round(b.points * (b.parfait ? multiplicateur(serie) : 1));
    if (b.fache) {
      faches += 1;
      if (partie.mode === 'service') {
        vies -= 1;
        viesPerdues += 1;
      } else if (chrono !== null) {
        chrono -= PENALITE_CHRONO;
      }
    }
  }

  let numeroPalier = partie.numeroPalier;
  let suivante = chaine;
  let nouveauPalier: Palier | undefined;
  if (partie.mode === 'nuit') {
    const courant = palier(numeroPalier);
    if (dansLePalier >= courant.quota && numeroPalier < DERNIER_PALIER) {
      numeroPalier += 1;
      dansLePalier = 0;
      suivante = changerDePalier(chaine, numeroPalier);
      nouveauPalier = palier(numeroPalier);
    }
  }

  const plusDeVies = partie.mode === 'service' && vies <= 0;
  const tempsEcoule = chrono !== null && chrono <= 0;
  const journeeFinie = partie.mode === 'service' && chaineVidee(suivante);
  const finie = plusDeVies || tempsEcoule || journeeFinie;

  return {
    partie: {
      ...partie,
      chaine: suivante,
      numeroPalier,
      score,
      serie,
      meilleureSerie,
      vies,
      livrees,
      parfaits,
      faches,
      etoiles,
      dansLePalier,
      chrono: chrono === null ? null : Math.max(0, chrono),
      finie,
      reussie: journeeFinie && !plusDeVies,
    },
    livraisons,
    franchissements,
    ...(nouveauPalier ? { nouveauPalier } : {}),
    viesPerdues,
    vientDeFinir: finie && !partie.finie,
  };
}

/** La moyenne d'étoiles, pour l'écran de fin. Zéro livraison rend zéro, pas `NaN`. */
export function moyenneEtoiles(partie: Partie): number {
  return partie.livrees === 0 ? 0 : partie.etoiles / partie.livrees;
}

/** Le bilan d'une partie, tel que les objectifs le lisent. */
export function bilanDe(partie: Partie): Bilan {
  return {
    termine: partie.reussie,
    livrees: partie.livrees,
    parfaits: partie.parfaits,
    faches: partie.faches,
    jetes: partie.jetes,
    score: partie.score,
  };
}

/** Les trois objectifs et le nombre d'étoiles. Vide hors du mode Service. */
export function objectifsDe(partie: Partie): { objectifs: Objectif[]; etoiles: number } {
  if (!partie.service) return { objectifs: [], etoiles: 0 };
  return evaluer(partie.service, bilanDe(partie));
}

/** Combien de clients il reste à servir dans la journée. */
export function resteAServir(partie: Partie): number {
  if (!partie.service) return 0;
  return Math.max(0, partie.service.commandes - partie.livrees);
}
