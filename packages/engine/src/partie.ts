/**
 * La partie : ce qui se souvient d'un gâteau à l'autre.
 *
 * Le tapis, lui, ne sait rien du score ni des vies — il ne sait qu'avancer et
 * livrer. Tout ce qui s'accumule vit ici, ce qui permet de faire tourner trois
 * modes très différents sur exactement la même chaîne.
 *
 * La série est le seul multiplicateur du jeu, et elle ne compte que les
 * gâteaux **parfaits**. Un gâteau à quatre étoiles ne la casse pas, mais ne la
 * fait pas monter : servir correctement rapporte, servir exactement rapporte
 * beaucoup, et cette différence est tout ce qu'il y a à comprendre du barème.
 */

import type { Chaine, Livraison } from './chaine';
import { avancer, changerDePalier, nouvelleChaine } from './chaine';
import type { Gateau } from './gateau';
import type { Palier } from './paliers';
import { DERNIER_PALIER, palier } from './paliers';

export type Mode = 'carriere' | 'service' | 'defi';

export const VIES_DEPART = 3;
export const SECONDES_SERVICE = 180;
export const SECONDES_DEFI = 90;
/** Ce qu'un client fâché coûte au chrono, faute de vies à prendre. */
export const PENALITE_CHRONO = 8;
/** Le multiplicateur plafonne : au-delà, la série ne récompense plus, elle écrase. */
export const SERIE_MAX = 10;

export interface Partie {
  mode: Mode;
  chaine: Chaine;
  numeroPalier: number;
  score: number;
  /** Gâteaux parfaits d'affilée. */
  serie: number;
  meilleureSerie: number;
  vies: number;
  livrees: number;
  parfaits: number;
  etoiles: number;
  /** Livrées depuis l'ouverture du palier courant. */
  dansLePalier: number;
  /** Secondes restantes, ou `null` quand le mode n'est pas chronométré. */
  chrono: number | null;
  finie: boolean;
  /** En mode Défi : le gâteau à reproduire. */
  cible?: Gateau;
}

export interface Retour {
  partie: Partie;
  livraisons: Livraison[];
  /** Renseigné le tour où le palier change. */
  nouveauPalier?: Palier;
  viesPerdues: number;
  /** Vrai le tour exact où la partie se termine. */
  vientDeFinir: boolean;
}

export function multiplicateur(serie: number): number {
  return 1 + 0.2 * Math.min(serie, SERIE_MAX);
}

export function nouvellePartie(mode: Mode, graine: number, cible?: Gateau): Partie {
  const numeroPalier = mode === 'carriere' ? 1 : mode === 'service' ? 7 : DERNIER_PALIER;
  return {
    mode,
    chaine: nouvelleChaine(numeroPalier, graine, mode === 'defi' ? cible : undefined),
    numeroPalier,
    score: 0,
    serie: 0,
    meilleureSerie: 0,
    vies: mode === 'carriere' ? VIES_DEPART : 0,
    livrees: 0,
    parfaits: 0,
    etoiles: 0,
    dansLePalier: 0,
    chrono: mode === 'service' ? SECONDES_SERVICE : mode === 'defi' ? SECONDES_DEFI : null,
    finie: false,
    ...(cible ? { cible } : {}),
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
    return { partie, livraisons: [], viesPerdues: 0, vientDeFinir: false };
  }

  const { chaine, livraisons } = avancer(partie.chaine, dt);

  let score = partie.score;
  let serie = partie.serie;
  let meilleureSerie = partie.meilleureSerie;
  let vies = partie.vies;
  let livrees = partie.livrees;
  let parfaits = partie.parfaits;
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
      if (partie.mode === 'carriere') {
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
  if (partie.mode === 'carriere') {
    const courant = palier(numeroPalier);
    if (dansLePalier >= courant.quota && numeroPalier < DERNIER_PALIER) {
      numeroPalier += 1;
      dansLePalier = 0;
      suivante = changerDePalier(chaine, numeroPalier);
      nouveauPalier = palier(numeroPalier);
    }
  }

  const plusDeVies = partie.mode === 'carriere' && vies <= 0;
  const tempsEcoule = chrono !== null && chrono <= 0;
  const finie = plusDeVies || tempsEcoule;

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
      etoiles,
      dansLePalier,
      chrono: chrono === null ? null : Math.max(0, chrono),
      finie,
    },
    livraisons,
    ...(nouveauPalier ? { nouveauPalier } : {}),
    viesPerdues,
    vientDeFinir: finie && !partie.finie,
  };
}

/** La moyenne d'étoiles, pour l'écran de fin. Zéro livraison rend zéro, pas `NaN`. */
export function moyenneEtoiles(partie: Partie): number {
  return partie.livrees === 0 ? 0 : partie.etoiles / partie.livrees;
}
