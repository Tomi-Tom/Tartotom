import { describe, expect, it } from 'vitest';
import { cheminArrondi } from './apercu';

/**
 * Un contexte qui ne retient que les rayons passés à `arcTo`.
 *
 * `arcTo` d'un vrai canvas **lève** sur un rayon négatif, et l'exception part
 * d'une callback de `requestAnimationFrame` : elle emporte la boucle d'images
 * avec elle. Un faux contexte permissif ne l'aurait jamais montré — c'est donc
 * le rayon qu'on mesure, pas le dessin.
 */
function contexteQuiCompteLesRayons() {
  const rayons: number[] = [];
  const ctx = {
    beginPath() {},
    closePath() {},
    moveTo() {},
    arcTo(_x1: number, _y1: number, _x2: number, _y2: number, rayon: number) {
      rayons.push(rayon);
    },
  } as unknown as CanvasRenderingContext2D;
  return { ctx, rayons };
}

describe('le rectangle à coins ronds', () => {
  it('cale le rayon sur le plus court des deux côtés', () => {
    const { ctx, rayons } = contexteQuiCompteLesRayons();
    cheminArrondi(ctx, 0, 0, 200, 30, 16);
    expect(rayons).toHaveLength(4);
    expect(new Set(rayons)).toEqual(new Set([15])); // 30 / 2, et non 16
  });

  it('ne passe jamais de rayon négatif, quelle que soit la boîte', () => {
    // Entre deux écrans, le rideau replie la bande du tapis : le canvas tombe à
    // 1×1, la longueur du tapis devient négative, et le rayon avec elle.
    const boites: ReadonlyArray<readonly [number, number]> = [
      [-59, 26],
      [26, -59],
      [0, 0],
      [-1, -1],
    ];
    for (const [l, h] of boites) {
      const { ctx, rayons } = contexteQuiCompteLesRayons();
      cheminArrondi(ctx, 0, 0, l, h, 13);
      for (const r of rayons) expect(r, `boîte ${l}×${h}`).toBeGreaterThanOrEqual(0);
    }
  });
});
