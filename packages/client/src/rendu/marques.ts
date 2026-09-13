/**
 * Les marques que le code de dessin laisse sur le contexte.
 *
 * Elles ne dessinent rien : ce sont des propriétés posées sur le contexte juste
 * avant de peindre, que le contexte factice des tests (`test/canvas.ts`) lit
 * pour ranger chaque rectangle, texte ou arc sous le nom que le code lui donne.
 * Sur un vrai contexte, elles sont inertes.
 */

interface Marquable {
  __nom?: string;
  __part?: number;
  __gateau?: { x: number; y: number };
  __anneau?: { x: number; y: number };
  __couche?: string;
}

function marquable(ctx: CanvasRenderingContext2D): Marquable {
  return ctx as unknown as Marquable;
}

/** Ce que les prochains appels de dessin peignent : `zone:four`, `fil:3`… */
export function nommer(ctx: CanvasRenderingContext2D, nom: string): void {
  marquable(ctx).__nom = nom;
}

/** La fraction que le prochain arc ferme. */
export function marquerPart(ctx: CanvasRenderingContext2D, part: number): void {
  marquable(ctx).__part = part;
}

/** Un gâteau va être dessiné là. */
export function marquerGateau(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  marquable(ctx).__gateau = { x, y };
}

/** Un anneau d'alerte va être dessiné là. */
export function marquerAnneau(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  marquable(ctx).__anneau = { x, y };
}

/** Une couche de la scène commence. */
export function marquerCouche(ctx: CanvasRenderingContext2D, couche: string): void {
  marquable(ctx).__couche = couche;
}
