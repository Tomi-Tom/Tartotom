import { describe, expect, it } from 'vitest';
import { RECETTES } from '@tartotom/engine';
import type { Gateau } from '@tartotom/engine';
import { contexteFactice } from '../test/canvas';
import { planifier } from './plan';
import { DUREE_POSE, dessinerVitrine, placeAnimee, placeEnVitrine } from './vitrine';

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

  it('fait venir un gâteau nouvellement entré par un arc, puis le laisse à sa place', () => {
    const plan = planifier(1280, 800);
    const place = placeEnVitrine(plan, 3, 2);
    const enRoute = placeAnimee(plan, 3, 2, 0.2);
    expect(enRoute.x === place.x && enRoute.y === place.y).toBe(false);
    expect(enRoute.y).toBeLessThan(Math.max(place.y, plan.tapisY)); // il passe par le haut
    expect(placeAnimee(plan, 3, 2, DUREE_POSE)).toEqual(place);
    expect(placeAnimee(plan, 3, 2, 3)).toEqual(place);

    const ctx = contexteFactice();
    dessinerVitrine(ctx.ctx, plan, [g1(), g2(), g3()], 10, false, [0, 0, 9.9]);
    const dernier = ctx.gateaux[2]!;
    expect(dernier.x).not.toBe(place.x);
    const ctx2 = contexteFactice();
    dessinerVitrine(ctx2.ctx, plan, [g1(), g2(), g3()], 20, false, [0, 0, 9.9]);
    expect(ctx2.gateaux[2]!.x).toBe(place.x);
  });
});
