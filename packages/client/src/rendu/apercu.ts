/**
 * L'aperçu d'un gâteau seul, pour l'atelier et le carnet : même dessin que sur
 * le tapis, cadre différent.
 *
 * Ce fichier est ce qui reste de `scene.ts` (1 326 lignes) une fois la scène
 * démontée par la tâche 1.12 : les cinq modules de la partie 4 (plan, tapis,
 * moules, four, vitrine) la rebâtissent. `cheminArrondi` et `couleurDecor`
 * attendent ici que ces modules les réclament.
 */

import type { Decor, Gateau } from '@tartotom/engine';
import { MAISON } from '@tartotom/engine';
import { MATIERE_DECOR, dessinerGateau } from './gateau';

/** Un rectangle à coins ronds, tracé sans être rempli : à l'appelant de remplir ou de découper. */
export function cheminArrondi(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  l: number,
  h: number,
  r: number,
): void {
  // Le plancher à zéro n'est pas une précaution de style : `arcTo` **lève** sur
  // un rayon négatif, et ce chemin est tracé depuis une callback de
  // `requestAnimationFrame`. Une boîte de largeur négative — le tapis, le temps
  // d'une image, quand le rideau replie la bande et que le canvas tombe à 1×1 —
  // emportait donc toute la boucle d'images avec elle.
  const rayon = Math.max(0, Math.min(r, l / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rayon, y);
  ctx.arcTo(x + l, y, x + l, y + h, rayon);
  ctx.arcTo(x + l, y + h, x, y + h, rayon);
  ctx.arcTo(x, y + h, x, y, rayon);
  ctx.arcTo(x, y, x + l, y, rayon);
  ctx.closePath();
}

/**
 * La couleur d'un décor réduit à un pixel : sa particule.
 *
 * Elle vient de `MATIERE_DECOR`, écrit dans le même fichier que le dessin, et
 * non plus d'une table rangée dans le moteur — celle-ci avait dérivé sans que
 * rien ne s'en aperçoive, jusqu'à donner aux copeaux un brun que l'écaille ne
 * porte nulle part. Une couleur d'illustration rangée loin de l'illustration
 * finit toujours par mentir.
 */
export function couleurDecor(decor: Decor): string {
  return MATIERE_DECOR[decor].signal;
}

/**
 * Tout est découpé dans le rectangle arrondi. Sans cela, le plan de travail
 * ressort en carré sous un cadre arrondi, et l'aperçu a l'air de deux images
 * superposées par erreur.
 */
export function dessinerApercu(
  ctx: CanvasRenderingContext2D,
  gateau: Gateau,
  largeur: number,
  hauteur: number,
  motifs = false,
): void {
  ctx.clearRect(0, 0, largeur, hauteur);

  ctx.save();
  cheminArrondi(ctx, 0, 0, largeur, hauteur, 16);
  ctx.clip();

  const fond = ctx.createLinearGradient(0, 0, 0, hauteur);
  fond.addColorStop(0, MAISON.vitrineVive);
  fond.addColorStop(1, MAISON.vitrineSombre);
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, largeur, hauteur);

  const comptoir = hauteur * 0.8;
  ctx.fillStyle = MAISON.meubleClair;
  ctx.fillRect(0, comptoir, largeur, hauteur - comptoir);
  ctx.fillStyle = MAISON.laitonSombre;
  ctx.fillRect(0, comptoir, largeur, 3);

  // Le gâteau se pose *sur* le comptoir : le cadre de dessin s'arrête juste
  // en dessous de la ligne, et l'assiette vient à cheval.
  dessinerGateau(ctx, gateau, { x: 0, y: 0, largeur, hauteur: comptoir + hauteur * 0.08 }, {
    assiette: true,
    ombre: true,
    points: 110,
    motifs,
  });
  ctx.restore();
}
