import { describe, expect, it } from 'vitest';
import { POSTES, zoneDuPoste } from '@tartotom/engine';
import { planifier, xDe, zonePeinte } from './plan';

describe('le plan de la scène', () => {
  it('donne au tapis la bande du milieu, et rien de plus', () => {
    const p = planifier(1280, 800);
    expect(p.bandeY).toBeCloseTo(0, 0); // le canvas ne porte QUE le tapis
    expect(p.H).toBe(800);
  });

  it('place chaque zone de poste à sa vraie largeur, à l’aplomb de son poste', () => {
    // P1 de l’audit : 426 px d’écart sur 1 280 entre la plaque FOUR et le four.
    const p = planifier(1280, 800);
    for (const poste of POSTES) {
      const z = zoneDuPoste(poste);
      const peinte = zonePeinte(p, poste);
      expect(peinte.x).toBeCloseTo(xDe(p, z.debut), 3);
      expect(peinte.largeur).toBeCloseTo(xDe(p, z.fin) - xDe(p, z.debut), 3);
    }
  });

  it('garde la plaque du moule entièrement dans l’écran, même à 320 px', () => {
    const p = planifier(320, 480);
    const z = zonePeinte(p, 'moule');
    expect(z.x).toBeGreaterThanOrEqual(0);
    expect(z.x + z.largeur).toBeLessThanOrEqual(320);
  });

  it('réserve à droite la place de la vitrine, à toutes les largeurs', () => {
    for (const L of [320, 390, 820, 1280, 1920]) {
      const p = planifier(L, 700);
      expect(p.vitrine.largeur, `${L}px`).toBeGreaterThanOrEqual(48);
      expect(p.vitrine.x + p.vitrine.largeur).toBeLessThanOrEqual(L);
      // Et le tapis s’arrête avant elle.
      expect(xDe(p, 1)).toBeLessThanOrEqual(p.vitrine.x);
    }
  });
});
