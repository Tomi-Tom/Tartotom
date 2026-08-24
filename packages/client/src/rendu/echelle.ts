/**
 * Faire tenir un canvas dans son élément, à la bonne densité de pixels.
 *
 * Le piège classique : on met `width` et `height` en CSS, le canvas s'étire, et
 * tout devient flou sur un écran à deux ou trois pixels par point. Les
 * dimensions du dessin et les dimensions d'affichage sont deux choses
 * différentes, et il faut les régler séparément à chaque redimensionnement.
 *
 * Le facteur est plafonné à 2 : au-delà, on peint quatre fois plus de pixels
 * pour une différence que personne ne voit, et un téléphone récent y perd la
 * moitié de sa fréquence d'images.
 */

export const DENSITE_MAX = 2;

export interface Dimensions {
  /** En points CSS : c'est le repère dans lequel on dessine. */
  largeur: number;
  hauteur: number;
  densite: number;
}

export function densiteEcran(): number {
  const brute = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  return Math.min(DENSITE_MAX, Math.max(1, brute));
}

/**
 * Ajuste le canvas à la taille de son parent et rend le repère de dessin.
 * Le contexte est remis à l'échelle, donc tout le code de dessin travaille en
 * points CSS et n'a jamais à connaître la densité.
 */
export function ajuster(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  largeur: number,
  hauteur: number,
): Dimensions {
  const densite = densiteEcran();
  const l = Math.max(1, Math.round(largeur));
  const h = Math.max(1, Math.round(hauteur));
  const pl = Math.round(l * densite);
  const ph = Math.round(h * densite);
  if (canvas.width !== pl || canvas.height !== ph) {
    canvas.width = pl;
    canvas.height = ph;
  }
  canvas.style.width = `${l}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(densite, 0, 0, densite, 0, 0);
  return { largeur: l, hauteur: h, densite };
}
