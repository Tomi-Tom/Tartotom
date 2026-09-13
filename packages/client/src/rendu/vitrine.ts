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

export function dessinerVitrine(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  gateaux: readonly Gateau[],
  temps: number,
  motifs = false,
): void {
  const v = plan.vitrine;
  nommer(ctx, 'vitrine');
  ctx.fillStyle = 'rgba(46, 36, 32, 0.08)';
  ctx.fillRect(v.x, v.y, v.largeur, v.hauteur);
  void temps;

  const rangees = new Set<number>();
  gateaux.forEach((g, i) => {
    const place = placeEnVitrine(plan, gateaux.length, i);
    rangees.add(place.y + place.hauteur);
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
