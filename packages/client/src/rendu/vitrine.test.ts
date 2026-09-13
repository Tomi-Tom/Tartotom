import { describe, expect, it } from 'vitest';
import { RECETTES } from '@tartotom/engine';
import type { Gateau } from '@tartotom/engine';
import { contexteFactice } from '../test/canvas';
import { planifier } from './plan';
import { dessinerVitrine } from './vitrine';

const g1 = (): Gateau => RECETTES[0]!.gateau;
const g2 = (): Gateau => RECETTES[1]!.gateau;
const g3 = (): Gateau => RECETTES[2]!.gateau;

describe('la vitrine', () => {
  it('donne une place distincte à chaque gâteau parfait', () => {
    const ctx = contexteFactice();
    dessinerVitrine(ctx.ctx, planifier(1280, 800), [g1(), g2(), g3()], 0);
    const places = ctx.gateaux.map((g) => `${Math.round(g.x)}:${Math.round(g.y)}`);
    expect(new Set(places).size).toBe(3);
  });

  it('se replie en deux rangées au-delà de six', () => {
    const ctx = contexteFactice();
    dessinerVitrine(ctx.ctx, planifier(1280, 800), Array.from({ length: 9 }, g1), 0);
    expect(new Set(ctx.gateaux.map((g) => Math.round(g.y))).size).toBe(2);
  });

  it('reste dans le rectangle que le plan lui réserve, à toutes les largeurs', () => {
    for (const L of [320, 390, 820, 1280]) {
      const ctx = contexteFactice();
      const plan = planifier(L, 700);
      dessinerVitrine(ctx.ctx, plan, Array.from({ length: 9 }, g1), 0);
      expect(ctx.gateaux.length).toBe(9);
      for (const g of ctx.gateaux) {
        expect(g.x, `${L}px`).toBeGreaterThanOrEqual(plan.vitrine.x - 1);
        expect(g.x).toBeLessThanOrEqual(plan.vitrine.x + plan.vitrine.largeur + 1);
        expect(g.y).toBeLessThanOrEqual(plan.vitrine.y + plan.vitrine.hauteur + 1);
      }
    }
  });
});
