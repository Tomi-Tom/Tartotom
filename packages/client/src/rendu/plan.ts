/**
 * La composition de la scène : où tombe chaque chose.
 *
 * Le canvas ne porte **que** la bande du milieu — la file et le pupitre sont du
 * DOM. Sa composition tient donc en peu de nombres : la marge, le tapis (sa
 * hauteur, sa ligne), la hauteur d'un gâteau, et le rectangle de la vitrine à
 * droite. Tout le reste s'en déduit, et se teste.
 *
 * Chaque zone de poste est peinte **à sa vraie largeur**, à l'aplomb de sa
 * zone d'action (P1 de l'audit : 426 px d'écart sur 1 280 entre la plaque FOUR
 * et le four). `zonePeinte` est la seule fonction qui traduit une zone du
 * moteur en pixels ; le tapis, le four et le pupitre s'en servent tous.
 */

import type { Poste } from '@tartotom/engine';
import { zoneDuPoste } from '@tartotom/engine';

export interface Boite {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

export interface Plan {
  L: number;
  H: number;
  /** Le haut de la bande du tapis dans le canvas : toujours 0, le canvas n'est que lui. */
  bandeY: number;
  marge: number;
  /** L'abscisse de l'entrée du tapis (avancement 0) et sa longueur en points. */
  tapisX: number;
  tapisL: number;
  tapisY: number;
  tapisH: number;
  gateauH: number;
  /** Le haut et la hauteur des zones peintes, au-dessus du tapis. */
  zoneY: number;
  zoneH: number;
  /** L'étagère de droite, où les gâteaux parfaits se posent et restent. */
  vitrine: Boite;
}

/** La marge autour du tapis, en points. */
export const MARGE_MIN = 8;

export function planifier(L: number, H: number): Plan {
  const marge = Math.max(MARGE_MIN, L * 0.02);
  const vitrineL = Math.max(48, Math.min(L * 0.16, 170));
  const tapisH = Math.max(12, Math.min(26, H * 0.08));
  const tapisY = H * 0.66;
  const gateauH = Math.max(44, Math.min(H * 0.42, 128, (L - marge * 2 - vitrineL) / 4.2));
  const zoneH = Math.min(tapisY, gateauH + 28);
  const tapisX = marge;
  // Un tapis n'a pas de longueur négative. Sous la largeur d'une vitrine et de
  // trois marges — c'est-à-dire entre deux écrans, quand le rideau replie la
  // bande et qu'`ajuster` rend 1×1 — il n'en reste rien, et c'est zéro qu'il
  // faut rendre : une longueur négative se propageait jusqu'au rayon d'`arcTo`,
  // qui lève, et l'exception coupait la boucle d'images.
  const tapisL = Math.max(0, L - marge * 2 - vitrineL - marge);

  return {
    L,
    H,
    bandeY: 0,
    marge,
    tapisX,
    tapisL,
    tapisY,
    tapisH,
    gateauH,
    zoneY: tapisY - zoneH,
    zoneH: zoneH + tapisH,
    vitrine: { x: L - marge - vitrineL, y: marge, largeur: vitrineL, hauteur: Math.max(0, H - marge * 2) },
  };
}

/** L'abscisse d'un avancement de tapis (0 à 1), en points. */
export function xDe(plan: Plan, t: number): number {
  return plan.tapisX + t * plan.tapisL;
}

/** La même position, ramenée dans l'écran pour qu'un élément large ne soit pas rogné. */
export function xBorne(plan: Plan, t: number, largeur: number): number {
  return Math.max(largeur / 2 + 2, Math.min(plan.L - largeur / 2 - 2, xDe(plan, t)));
}

/** Le rectangle qu'une zone de poste occupe sur le tapis, à sa vraie largeur. */
export function zonePeinte(plan: Plan, poste: Poste): Boite {
  const z = zoneDuPoste(poste);
  const x = xDe(plan, z.debut);
  return { x, y: plan.zoneY, largeur: xDe(plan, z.fin) - x, hauteur: plan.zoneH };
}

/** Le point où un poste vit sur le tapis : les particules y naissent. */
export function pointDuPoste(plan: Plan, position: number): { x: number; y: number } {
  return { x: xDe(plan, position), y: plan.tapisY - plan.gateauH * 0.4 };
}

/** Le comptoir, au bout du tapis : là où le client reçoit son gâteau. */
export function pointDeSortie(plan: Plan): { x: number; y: number } {
  return { x: xDe(plan, 1), y: plan.tapisY - plan.gateauH * 0.4 };
}
