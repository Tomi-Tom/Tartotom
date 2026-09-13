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
});
