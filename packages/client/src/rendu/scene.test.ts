import { describe, expect, it } from 'vitest';
import { partieAu, vueDe } from '../test/fixtures';
import { contexteFactice } from '../test/canvas';
import { Nuee, Secousse } from './particules';
import type { Scene } from './scene';
import { dessinerScene } from './scene';

function sceneDe(numero: number): Scene {
  const partie = partieAu(numero, 7, 30);
  return {
    chaine: partie.chaine,
    vue: vueDe(partie),
    effets: [{ x: 0.5, texte: 'cœur', couleur: '#000', age: 0.2, duree: 1, gros: false }],
    vitrine: [partie.chaine.pieces[0]?.gateau ?? partie.chaine.file[0]!.gateau],
    temps: 4.2,
    calme: false,
    motifs: false,
    nuee: new Nuee(),
    secousse: new Secousse(),
  };
}

describe('la scène', () => {
  it('dessine dans l’ordre : décor, tapis, four, moules, vitrine, particules, effets', () => {
    const ctx = contexteFactice();
    dessinerScene(ctx.ctx, sceneDe(10), 1280, 800);
    expect(ctx.couches).toEqual(['decor', 'tapis', 'four', 'moules', 'vitrine', 'particules', 'effets']);
  });

  it('ne dessine rien en dehors du cadre', () => {
    const ctx = contexteFactice();
    dessinerScene(ctx.ctx, sceneDe(10), 390, 640);
    for (const r of ctx.rectangles) {
      expect(r.x, r.nom).toBeGreaterThanOrEqual(-1);
      expect(r.x + r.largeur, r.nom).toBeLessThanOrEqual(391);
    }
  });

  it('rend une image complète sans lever, à toutes les largeurs et à tous les services', () => {
    for (const L of [320, 390, 820, 1280, 1920]) {
      for (let s = 1; s <= 10; s += 1) {
        expect(() => dessinerScene(contexteFactice().ctx, sceneDe(s), L, 700)).not.toThrow();
      }
    }
  });

  it('rend une image sur un canvas replié, sans lever — c’est là que la boucle mourait', () => {
    /*
     * Entre deux écrans, le rideau replie la bande du tapis : `clientWidth`
     * tombe à 0 le temps d'une ou deux images, `ajuster` rend 1×1 comme il
     * doit, et la boucle dessine quand même. Les longueurs deviennent
     * négatives, les rayons avec elles, et `arcTo` comme `ellipse` **lèvent** —
     * depuis une callback de `requestAnimationFrame`, donc la boucle d'images
     * meurt sans un mot.
     *
     * Le contexte factice était permissif : il n'aurait jamais montré cela, et
     * c'est pour cette raison qu'il refuse désormais un rayon négatif, comme le
     * vrai. Ce test-ci est le seul qui l'exerce aux tailles dégénérées ; celui
     * du dessus commence à 320 px et à 700 de haut, où rien ne se replie.
     */
    for (const [L, H] of [
      [1, 1],
      [2, 2],
      [40, 30],
      [120, 90],
      [320, 120],
    ] as ReadonlyArray<readonly [number, number]>) {
      for (const s of [1, 5, 10]) {
        expect(
          () => dessinerScene(contexteFactice().ctx, sceneDe(s), L, H),
          `${L}×${H}, service ${s}`,
        ).not.toThrow();
      }
    }
  });
});
