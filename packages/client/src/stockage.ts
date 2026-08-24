/**
 * Ce qui survit à la fermeture de l'onglet.
 *
 * Tout passe par ici, et tout est enveloppé : un navigateur en navigation
 * privée, un quota plein ou un réglage refusé lèvent une exception depuis
 * `localStorage`, et une exception au premier rendu donne une page blanche.
 * Perdre son carnet est ennuyeux ; ne pas pouvoir jouer du tout ne l'est pas du
 * même ordre.
 */

import type { Carnet } from '@tartopom/engine';
import { carnetVide, relireCarnet } from '@tartopom/engine';

const CLE_CARNET = 'tartopom.carnet.v1';
const CLE_REGLAGES = 'tartopom.reglages.v1';

export interface ReglagesJoueur {
  son: boolean;
  volume: number;
  /** Montrer le nom des postes en toutes lettres sous chaque pupitre. */
  libelles: boolean;
  /** Réduire les animations, pour ceux que le mouvement gêne. */
  calme: boolean;
}

export const REGLAGES_PAR_DEFAUT: ReglagesJoueur = {
  son: true,
  volume: 0.7,
  libelles: true,
  calme: false,
};

function lire(cle: string): unknown {
  try {
    const brut = window.localStorage.getItem(cle);
    return brut === null ? null : JSON.parse(brut);
  } catch {
    return null;
  }
}

function ecrire(cle: string, valeur: unknown): void {
  try {
    window.localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    // Un quota plein ne doit pas interrompre une partie en cours.
  }
}

export function chargerCarnet(): Carnet {
  const brut = lire(CLE_CARNET);
  return brut === null ? carnetVide() : relireCarnet(brut);
}

export function sauverCarnet(carnet: Carnet): void {
  ecrire(CLE_CARNET, carnet);
}

export function chargerReglages(): ReglagesJoueur {
  const brut = lire(CLE_REGLAGES);
  if (typeof brut !== 'object' || brut === null) return REGLAGES_PAR_DEFAUT;
  const o = brut as Record<string, unknown>;
  return {
    son: typeof o.son === 'boolean' ? o.son : REGLAGES_PAR_DEFAUT.son,
    volume:
      typeof o.volume === 'number' && o.volume >= 0 && o.volume <= 1
        ? o.volume
        : REGLAGES_PAR_DEFAUT.volume,
    libelles: typeof o.libelles === 'boolean' ? o.libelles : REGLAGES_PAR_DEFAUT.libelles,
    calme: typeof o.calme === 'boolean' ? o.calme : REGLAGES_PAR_DEFAUT.calme,
  };
}

export function sauverReglages(reglages: ReglagesJoueur): void {
  ecrire(CLE_REGLAGES, reglages);
}

/**
 * Le système dit-il que l'utilisateur préfère qu'on bouge moins ? On le
 * respecte au premier lancement plutôt que d'attendre qu'il le redemande ici.
 */
export function mouvementReduitDemande(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
