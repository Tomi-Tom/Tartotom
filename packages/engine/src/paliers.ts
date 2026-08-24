/**
 * La montée en difficulté, écrite comme une carrière.
 *
 * Le premier palier n'ouvre que trois postes et trois formes. C'est délibéré :
 * les sept pupitres au complet, servis d'un bloc à quelqu'un qui découvre,
 * donnent un tableau de bord d'avion, pas un jeu. Chaque palier ajoute
 * exactement une chose, et la fait pratiquer avant d'en ajouter une autre.
 *
 * Les trois derniers n'ajoutent plus de poste : ils reprennent tout ce qui
 * existe et enlèvent du temps, puis de la mémoire. C'est là que le jeu cesse
 * d'être une liste de courses et devient un métier.
 */

import type { Decor, Finition, Forme, Garniture, Glacage, Parfum } from './gateau';
import { DECORS, FINITIONS, FORMES, GARNITURES, GLACAGES, PARFUMS } from './gateau';
import type { Poste } from './postes';

export interface Palier {
  numero: number;
  titre: string;
  /** Ce que le palier apporte, en une ligne, montrée à son ouverture. */
  devise: string;
  /** Les pupitres ouverts, dans l'ordre du tapis. */
  postes: Poste[];
  formes: readonly Forme[];
  parfums: readonly Parfum[];
  garnitures: readonly Garniture[];
  glacages: readonly Glacage[];
  finitions: readonly Finition[];
  decors: readonly Decor[];
  etagesMin: number;
  etagesMax: number;
  decorsMin: number;
  decorsMax: number;
  /** Secondes pour traverser le tapis de bout en bout. */
  traversee: number;
  /** Combien de moules peuvent être sur le tapis en même temps. */
  simultanes: number;
  /** Écart minimal entre deux moules, en fraction de tapis. */
  ecart: number;
  /**
   * La carte de commande se retourne quand le moule a dépassé cette fraction
   * du tapis. 1 veut dire qu'elle reste lisible jusqu'au bout.
   */
  memoire: number;
  /** Gâteaux à livrer avant le palier suivant. */
  quota: number;
}

const TROIS_FORMES: readonly Forme[] = ['rond', 'carre', 'coeur'];
const QUATRE_FORMES: readonly Forme[] = ['rond', 'carre', 'coeur', 'etoile'];
const TROIS_PARFUMS: readonly Parfum[] = ['vanille', 'chocolat', 'fraise'];
const QUATRE_PARFUMS: readonly Parfum[] = ['vanille', 'chocolat', 'fraise', 'pistache'];
const GLACAGES_COURTS: readonly Glacage[] = ['aucun', 'vanille', 'chocolat', 'fraise'];
const TROIS_DECORS: readonly Decor[] = ['vermicelles', 'pepites', 'cerise'];
const CINQ_DECORS: readonly Decor[] = ['vermicelles', 'pepites', 'cerise', 'noisettes', 'perles'];

/**
 * Les six moules et les six parfums d'origine.
 *
 * Quand le catalogue est passé à huit de chaque, ouvrir d'un coup les huit au
 * cinquième palier aurait fait un saut de deux nouveautés simultanées, ce qui
 * est exactement ce que la progression s'interdit. Les six d'abord, les deux
 * derniers au septième — le losange et la lune arrivent donc avec le troisième
 * étage, et l'abricot et la framboise avec eux.
 */
const SIX_FORMES: readonly Forme[] = ['rond', 'carre', 'coeur', 'etoile', 'fleur', 'trefle'];
const SIX_PARFUMS: readonly Parfum[] = [
  'vanille',
  'chocolat',
  'fraise',
  'pistache',
  'citron',
  'myrtille',
];

/** Le socle : tout fermé, tout au plus simple. Chaque palier n'écrit que ce qu'il change. */
const SOCLE: Omit<Palier, 'numero' | 'titre' | 'devise'> = {
  postes: ['moule', 'pate', 'four'],
  formes: TROIS_FORMES,
  parfums: TROIS_PARFUMS,
  garnitures: ['aucune'],
  glacages: ['aucun'],
  finitions: ['lisse'],
  decors: [],
  etagesMin: 1,
  etagesMax: 1,
  decorsMin: 0,
  decorsMax: 0,
  traversee: 26,
  simultanes: 1,
  ecart: 0.5,
  memoire: 1,
  quota: 4,
};

export const PALIERS: readonly Palier[] = [
  {
    ...SOCLE,
    numero: 1,
    titre: 'Apprenti',
    devise: 'Trois moules, trois pâtes, un four. On apprend le geste.',
  },
  {
    ...SOCLE,
    numero: 2,
    titre: 'Commis',
    devise: 'Le glaçage ouvre. « Sans glaçage » est une commande, pas un oubli.',
    postes: ['moule', 'pate', 'four', 'glacage'],
    glacages: GLACAGES_COURTS,
    quota: 5,
  },
  {
    ...SOCLE,
    numero: 3,
    titre: 'Tourier',
    devise: 'Le catalogue s’ouvre : quatre moules, quatre pâtes, et ça va plus vite.',
    postes: ['moule', 'pate', 'four', 'glacage'],
    formes: QUATRE_FORMES,
    parfums: QUATRE_PARFUMS,
    glacages: GLACAGES,
    traversee: 24,
    quota: 5,
  },
  {
    ...SOCLE,
    numero: 4,
    titre: 'Pâtissier',
    devise: 'Deux étages, et de quoi les coller. Le bec à pâte se presse deux fois.',
    postes: ['moule', 'pate', 'garniture', 'four', 'glacage'],
    formes: QUATRE_FORMES,
    parfums: QUATRE_PARFUMS,
    garnitures: GARNITURES,
    glacages: GLACAGES,
    etagesMax: 2,
    traversee: 24,
    quota: 5,
  },
  {
    ...SOCLE,
    numero: 5,
    titre: 'Chef de partie',
    devise: 'La finition ouvre : lisse, en vagues ou en gouttes.',
    postes: ['moule', 'pate', 'garniture', 'four', 'glacage', 'finition'],
    formes: SIX_FORMES,
    parfums: SIX_PARFUMS,
    garnitures: GARNITURES,
    glacages: GLACAGES,
    finitions: FINITIONS,
    etagesMax: 2,
    traversee: 23,
    quota: 6,
  },
  {
    ...SOCLE,
    numero: 6,
    titre: 'Second',
    devise: 'Le décor ouvre. Un seul à la fois, pour l’instant.',
    postes: ['moule', 'pate', 'garniture', 'four', 'glacage', 'finition', 'decor'],
    formes: SIX_FORMES,
    parfums: SIX_PARFUMS,
    garnitures: GARNITURES,
    glacages: GLACAGES,
    finitions: FINITIONS,
    decors: TROIS_DECORS,
    etagesMax: 2,
    decorsMax: 1,
    traversee: 23,
    quota: 6,
  },
  {
    ...SOCLE,
    numero: 7,
    titre: 'Chef',
    devise: 'Le losange, la lune, l’abricot et la framboise. Trois étages, et un deuxième moule.',
    postes: ['moule', 'pate', 'garniture', 'four', 'glacage', 'finition', 'decor'],
    formes: FORMES,
    parfums: PARFUMS,
    garnitures: GARNITURES,
    glacages: GLACAGES,
    finitions: FINITIONS,
    decors: CINQ_DECORS,
    etagesMax: 3,
    decorsMax: 2,
    traversee: 22,
    simultanes: 2,
    ecart: 0.42,
    quota: 6,
  },
  {
    ...SOCLE,
    numero: 8,
    titre: 'Chef de cuisine',
    devise: 'Tout le catalogue, trois décors, et le tapis ne ralentit plus.',
    postes: ['moule', 'pate', 'garniture', 'four', 'glacage', 'finition', 'decor'],
    formes: FORMES,
    parfums: PARFUMS,
    garnitures: GARNITURES,
    glacages: GLACAGES,
    finitions: FINITIONS,
    decors: DECORS,
    etagesMax: 3,
    decorsMax: 3,
    traversee: 20,
    simultanes: 2,
    ecart: 0.38,
    quota: 7,
  },
  {
    ...SOCLE,
    numero: 9,
    titre: 'Chef étoilé',
    devise: 'Trois moules en même temps. La molette ne sera jamais au bon endroit.',
    postes: ['moule', 'pate', 'garniture', 'four', 'glacage', 'finition', 'decor'],
    formes: FORMES,
    parfums: PARFUMS,
    garnitures: GARNITURES,
    glacages: GLACAGES,
    finitions: FINITIONS,
    decors: DECORS,
    etagesMin: 1,
    etagesMax: 3,
    decorsMin: 1,
    decorsMax: 3,
    traversee: 19,
    simultanes: 3,
    ecart: 0.3,
    quota: 8,
  },
  {
    ...SOCLE,
    numero: 10,
    titre: 'Mémoire du chef',
    devise: 'La carte se retourne à mi-tapis. À vous de vous souvenir.',
    postes: ['moule', 'pate', 'garniture', 'four', 'glacage', 'finition', 'decor'],
    formes: FORMES,
    parfums: PARFUMS,
    garnitures: GARNITURES,
    glacages: GLACAGES,
    finitions: FINITIONS,
    decors: DECORS,
    etagesMin: 1,
    etagesMax: 3,
    decorsMin: 1,
    decorsMax: 3,
    traversee: 18,
    simultanes: 3,
    ecart: 0.3,
    memoire: 0.45,
    quota: 999,
  },
];

/**
 * Le palier numéro `n`, en s'arrêtant au dernier. Le dixième ne se termine
 * jamais : c'est le régime de croisière, et le score y est la seule mesure.
 */
export function palier(numero: number): Palier {
  const index = Math.min(Math.max(1, Math.floor(numero)), PALIERS.length) - 1;
  return PALIERS[index] as Palier;
}

export const DERNIER_PALIER = PALIERS.length;
