/**
 * La vitrine : l'étagère de droite, qui se remplit et qui reste.
 *
 * Geste signature 6 : chaque gâteau parfait vient se poser sur l'étagère, et y
 * reste **tout le service**. À la fin, on regarde ce qu'on a fait — c'est la
 * raison de revenir, et c'est gratuit. En v1, la « vitrine » était un bandeau
 * de deux secondes et demie qui couvrait deux cartes de commande.
 *
 * Une rangée jusqu'à six gâteaux, deux au-delà ; sur un écran étroit, autant
 * de rangées qu'il faut. Chaque gâteau est dessiné à 70 % de la taille d'un
 * moule, et l'étagère est un trait de laiton sous chaque rangée.
 */

import type { Gateau } from '@tartotom/engine';
import { MAISON } from '@tartotom/engine';
import { dessinerGateau } from './gateau';
import { marquerGateau, nommer } from './marques';
import type { Boite, Plan } from './plan';
import { pointDeSortie } from './plan';

/** Le temps qu'un gâteau met à venir se poser, en secondes. */
export const DUREE_POSE = 0.42;

/** Une case de l'étagère : où le gâteau numéro `i` se pose. */
export function placeEnVitrine(plan: Plan, combien: number, i: number): Boite {
  const v = plan.vitrine;
  const marge = 4;
  const caseMin = 22;
  const colonnesMax = Math.max(1, Math.floor((v.largeur - marge * 2) / caseMin));
  const voulues = combien <= 6 ? Math.max(1, combien) : Math.ceil(combien / 2);
  const colonnes = Math.max(1, Math.min(voulues, colonnesMax));
  const caseL = Math.min((v.largeur - marge * 2) / colonnes, plan.gateauH * 0.7 * 1.1);
  const caseH = Math.min(plan.gateauH * 0.7 + 8, (v.hauteur - marge * 2) / Math.max(2, Math.ceil(combien / colonnes)));
  const col = i % colonnes;
  const rang = Math.floor(i / colonnes);
  return { x: v.x + marge + col * caseL, y: v.y + marge + rang * caseH, largeur: caseL, hauteur: caseH };
}

/**
 * Geste signature 6 : le gâteau **vient** se poser. Un arc de 420 ms depuis
 * le comptoir jusqu'à sa case, puis il n'en bouge plus jusqu'à la fin du
 * service. Passé la durée, c'est la place définitive, exactement.
 */
export function placeAnimee(plan: Plan, combien: number, i: number, age: number): Boite {
  const place = placeEnVitrine(plan, combien, i);
  if (age >= DUREE_POSE) return place;
  const t = Math.max(0, age) / DUREE_POSE;
  const doux = 1 - (1 - t) * (1 - t);
  const depart = pointDeSortie(plan);
  const x0 = depart.x - place.largeur / 2;
  const y0 = depart.y - place.hauteur / 2;
  const levee = Math.sin(t * Math.PI) * plan.gateauH * 0.5;
  return {
    x: x0 + (place.x - x0) * doux,
    y: y0 + (place.y - y0) * doux - levee,
    largeur: place.largeur,
    hauteur: place.hauteur,
  };
}

export function dessinerVitrine(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  gateaux: readonly Gateau[],
  temps: number,
  motifs = false,
  /** L'instant d'entrée de chaque gâteau, pour l'arc qui le pose. Sans lui, tout est posé. */
  entrees?: readonly number[],
): void {
  const v = plan.vitrine;
  nommer(ctx, 'vitrine');
  ctx.fillStyle = 'rgba(46, 36, 32, 0.08)';
  ctx.fillRect(v.x, v.y, v.largeur, v.hauteur);

  const rangees = new Set<number>();
  gateaux.forEach((g, i) => {
    const entree = entrees?.[i];
    const age = entree === undefined ? DUREE_POSE : temps - entree;
    const definitive = placeEnVitrine(plan, gateaux.length, i);
    const place = placeAnimee(plan, gateaux.length, i, age);
    rangees.add(definitive.y + definitive.hauteur);
    nommer(ctx, `parfait:${i}`);
    marquerGateau(ctx, place.x, place.y);
    dessinerGateau(
      ctx,
      g,
      { x: place.x, y: place.y, largeur: place.largeur, hauteur: place.hauteur - 4 },
      { assiette: true, points: 40, motifs },
    );
  });

  // L'étagère : un trait de laiton sous chaque rangée, et deux au moins pour
  // qu'une vitrine vide soit déjà une vitrine.
  if (rangees.size === 0) {
    const vide = placeEnVitrine(plan, 0, 0);
    rangees.add(vide.y + vide.hauteur);
    rangees.add(vide.y + vide.hauteur * 2);
  }
  nommer(ctx, 'etagere');
  ctx.fillStyle = MAISON.laitonSombre;
  for (const y of rangees) ctx.fillRect(v.x + 2, y - 3, v.largeur - 4, 2);
}
