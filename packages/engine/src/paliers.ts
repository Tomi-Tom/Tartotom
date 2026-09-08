/**
 * La montée en difficulté, écrite comme une carrière.
 *
 * Trois leviers, et **un seul à la fois** : le catalogue (combien de choix par
 * poste), la densité (combien de moules sur le tapis), la vitesse. C'est ce que
 * Comfy Cakes fait mal — tout à la fois, par palier — et ce que Tartopom v1
 * faisait à l'envers : le contenu d'abord, la densité au septième service.
 *
 * La correction la plus importante de v2 tient dans une ligne : `simultanes: 2`
 * **dès le premier service**. La règle du jeu — un réglage appartient à la
 * machine — n'existe que si deux moules se disputent la même molette. Avec un
 * seul moule sur le tapis, on règle tout d'avance et il ne se passe rien ;
 * l'audit de v1 a mesuré dix-huit minutes de ce rien avant que le jeu commence.
 *
 * Les nombres de `traversee` ont été réglés par simulation (`simulation.ts`),
 * avec une cible : un service dure entre 1 min 30 et 3 min.
 */

import type { Decor, Forme, Glacage, Parfum } from './gateau';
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
  glacages: readonly Glacage[];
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
  /** Gâteaux à livrer avant le palier suivant, en nuit blanche. */
  quota: number;
}

/** La traversée de référence. `vitesse` de la conception vaut `BASE / traversee`. */
const BASE = 30;

/**
 * **Rond et cœur d'abord, jamais rond et carré.**
 *
 * L'audit (P3) a mesuré que rond et carré ne se distinguent que par 16 % de
 * rayon aux flancs, aplatis à 0,42 en perspective : c'est la paire la plus
 * coûteuse du catalogue, et la donner en premier serait choisir le pire départ
 * possible. Le carré arrive au service 4, l'étoile au 8.
 */
const F2: readonly Forme[] = ['rond', 'coeur'];
const F3: readonly Forme[] = ['rond', 'coeur', 'carre'];
const F4: readonly Forme[] = ['rond', 'coeur', 'carre', 'etoile'];

/** Vanille (77 % de luminance) et chocolat (9 %) d'abord : les deux extrêmes. */
const P2: readonly Parfum[] = ['vanille', 'chocolat'];
const P3: readonly Parfum[] = ['vanille', 'chocolat', 'fraise'];
const P4: readonly Parfum[] = ['vanille', 'chocolat', 'fraise', 'pistache'];

/**
 * `aucun` compte comme un choix, parce que c'en est un : « Sans glaçage est une
 * commande, pas un oubli ». Au service 3 il n'y a donc que deux boutons, et
 * `fraise` n'est pas encore un parfum de pâte — ce qui rend le glaçage lisible
 * sans ambiguïté le jour où il ouvre.
 */
const G1: readonly Glacage[] = ['aucun'];
const G2: readonly Glacage[] = ['aucun', 'fraise'];
const G3: readonly Glacage[] = ['aucun', 'fraise', 'chocolat'];
const G4: readonly Glacage[] = ['aucun', 'fraise', 'chocolat', 'vanille'];

const D2: readonly Decor[] = ['cerise', 'vermicelles'];
const D3: readonly Decor[] = ['cerise', 'vermicelles', 'pepites'];
const D4: readonly Decor[] = ['cerise', 'vermicelles', 'pepites', 'perles'];

/** Le socle : tout fermé, tout au plus simple. Chaque palier n'écrit que ce qu'il change. */
const SOCLE: Omit<Palier, 'numero' | 'titre' | 'devise'> = {
  postes: ['moule', 'pate', 'four'],
  formes: F2,
  parfums: P2,
  glacages: G1,
  decors: [],
  etagesMin: 1,
  etagesMax: 1,
  decorsMin: 0,
  decorsMax: 0,
  traversee: BASE,
  simultanes: 2,
  ecart: 0.5,
  quota: 5,
};

const AVEC_GLACAGE: Poste[] = ['moule', 'pate', 'four', 'glacage'];
const TOUT: Poste[] = ['moule', 'pate', 'four', 'glacage', 'decor'];

export const PALIERS: readonly Palier[] = [
  {
    ...SOCLE,
    numero: 1,
    titre: 'Apprenti',
    devise: 'Deux moules sur le tapis, deux pâtes, un four. Tout Tartopom est là.',
  },
  {
    ...SOCLE,
    numero: 2,
    titre: 'Commis',
    devise: 'Les étages : le bec à pâte se presse une fois, ou deux.',
    etagesMax: 2,
  },
  {
    ...SOCLE,
    numero: 3,
    titre: 'Tourier',
    devise: 'Le glaçage ouvre. « Sans glaçage » est une commande, pas un oubli.',
    postes: AVEC_GLACAGE,
    etagesMax: 2,
    glacages: G2,
  },
  {
    ...SOCLE,
    numero: 4,
    titre: 'Pâtissier',
    devise: 'Un moule et un parfum de plus : le carré, et la fraise.',
    postes: AVEC_GLACAGE,
    formes: F3,
    parfums: P3,
    etagesMax: 2,
    glacages: G2,
    traversee: 27,
  },
  {
    ...SOCLE,
    numero: 5,
    titre: 'Chef de partie',
    devise: 'Le décor ouvre. Un seul à la fois, pour l’instant.',
    postes: TOUT,
    formes: F3,
    parfums: P3,
    etagesMax: 2,
    glacages: G2,
    decors: D2,
    decorsMax: 1,
    traversee: 27,
    quota: 6,
  },
  {
    ...SOCLE,
    numero: 6,
    titre: 'Second',
    devise: 'Trois moules en même temps, et un troisième étage.',
    postes: TOUT,
    formes: F3,
    parfums: P3,
    etagesMax: 3,
    glacages: G3,
    decors: D2,
    decorsMax: 1,
    simultanes: 3,
    ecart: 0.33,
    traversee: 27,
    quota: 6,
  },
  {
    ...SOCLE,
    numero: 7,
    titre: 'Chef',
    devise: 'La pistache, et un décor de plus. Le tapis prend de la vitesse.',
    postes: TOUT,
    formes: F3,
    parfums: P4,
    etagesMax: 3,
    glacages: G3,
    decors: D3,
    decorsMax: 2,
    simultanes: 3,
    ecart: 0.33,
    traversee: 25,
    quota: 6,
  },
  {
    ...SOCLE,
    numero: 8,
    titre: 'Chef de cuisine',
    devise: 'L’étoile, et le glaçage vanille. Le catalogue est complet.',
    postes: TOUT,
    formes: F4,
    parfums: P4,
    etagesMax: 3,
    glacages: G4,
    decors: D3,
    decorsMax: 2,
    simultanes: 3,
    ecart: 0.33,
    traversee: 23,
    quota: 7,
  },
  {
    ...SOCLE,
    numero: 9,
    titre: 'Chef étoilé',
    devise: 'Un quatrième décor, et le tapis ne ralentit plus.',
    postes: TOUT,
    formes: F4,
    parfums: P4,
    etagesMax: 3,
    glacages: G4,
    decors: D4,
    decorsMin: 1,
    decorsMax: 2,
    simultanes: 3,
    ecart: 0.33,
    traversee: 21.5,
    quota: 8,
  },
  {
    ...SOCLE,
    numero: 10,
    titre: 'Le coup de feu',
    devise: 'Rien de neuf : tout, plus vite, et plus longtemps.',
    postes: TOUT,
    formes: F4,
    parfums: P4,
    etagesMax: 3,
    glacages: G4,
    decors: D4,
    decorsMin: 1,
    decorsMax: 2,
    simultanes: 3,
    ecart: 0.33,
    traversee: 20,
    quota: 999,
  },
];

/**
 * Le palier numéro `n`, en s'arrêtant au dernier. Le dixième ne se termine
 * jamais en nuit blanche : c'est le régime de croisière.
 */
export function palier(numero: number): Palier {
  const index = Math.min(Math.max(1, Math.floor(numero)), PALIERS.length) - 1;
  return PALIERS[index] as Palier;
}

export const DERNIER_PALIER = PALIERS.length;
