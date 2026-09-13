import { describe, expect, it } from 'vitest';
import { POSTES, nouvellePartie, repereDe, zoneDuPoste } from '@tartotom/engine';
import type { Chaine } from '@tartotom/engine';
import { contexteFactice } from '../test/canvas';
import { planifier, xDe, zonePeinte } from './plan';
import { dessinerTapis } from './tapis';

function chaineDe(numero: number): Chaine {
  return nouvellePartie('service', 1, { numeroService: numero }).chaine;
}

describe('le tapis', () => {
  it('peint une zone par poste ouvert, à sa vraie largeur', () => {
    const ctx = contexteFactice();
    const plan = planifier(1280, 800);
    dessinerTapis(ctx.ctx, plan, chaineDe(10), 0, false);
    for (const poste of POSTES) {
      const peinte = ctx.rectangles.find((r) => r.nom === `zone:${poste}`);
      const z = zoneDuPoste(poste);
      expect(peinte, poste).toBeDefined();
      expect(peinte?.x).toBeCloseTo(xDe(plan, z.debut), 2);
      expect(peinte?.largeur).toBeCloseTo(xDe(plan, z.fin) - xDe(plan, z.debut), 2);
    }
  });

  it('ne peint aucune zone d’un poste que le palier n’ouvre pas', () => {
    const ctx = contexteFactice();
    dessinerTapis(ctx.ctx, planifier(1280, 800), chaineDe(1), 0, false);
    expect(ctx.rectangles.find((r) => r.nom === 'zone:glacage')).toBeUndefined();
  });

  it('écrit chaque nom de poste dans sa zone, jamais à côté', () => {
    // P1 de l’audit : 426 px d’écart sur 1 280 entre la plaque FOUR et le four.
    const ctx = contexteFactice();
    const plan = planifier(1280, 800);
    dessinerTapis(ctx.ctx, plan, chaineDe(10), 0, false);
    for (const poste of POSTES) {
      const z = zonePeinte(plan, poste);
      const texte = ctx.textes.find((t) => t.texte === repereDe(poste).court);
      expect(texte, poste).toBeDefined();
      expect(texte!.x).toBeGreaterThanOrEqual(z.x - 2);
      expect(texte!.x).toBeLessThanOrEqual(z.x + z.largeur + 2);
    }
  });

  it('n’anime pas les galets en mode calme', () => {
    const a = contexteFactice();
    const b = contexteFactice();
    dessinerTapis(a.ctx, planifier(800, 600), chaineDe(1), 0, true);
    dessinerTapis(b.ctx, planifier(800, 600), chaineDe(1), 3.7, true);
    expect(a.rectangles).toEqual(b.rectangles);
  });
});
