import { describe, expect, it } from 'vitest';
import { partieAu, vueDe } from '../test/fixtures';
import { contexteFactice } from '../test/canvas';
import { dessinerMoules } from './moules';
import { planifier } from './plan';

describe('les moules', () => {
  it('trace un fil par moule, à la couleur de sa carte', () => {
    const ctx = contexteFactice();
    const v = vueDe(partieAu(6, 9, 40));
    expect(v.file.length).toBeGreaterThan(0);
    dessinerMoules(ctx.ctx, planifier(1280, 800), v);
    const fils = ctx.traits.filter((t) => t.nom.startsWith('fil:'));
    expect(fils).toHaveLength(v.file.length);
    for (const carte of v.file) {
      const fil = fils.find((f) => f.nom === `fil:${carte.pieceId}`);
      expect(fil?.couleur).toBe(carte.couleur);
      expect(fil?.y2).toBeLessThanOrEqual(2); // il monte jusqu’au bord haut
    }
  });

  it('remonte le fil jusqu’à l’abscisse de la carte, quand on la lui donne', () => {
    const ctx = contexteFactice();
    const v = vueDe(partieAu(6, 9, 40));
    const ancres = Object.fromEntries(v.file.map((c, i) => [c.pieceId, 100 + i * 200]));
    dessinerMoules(ctx.ctx, planifier(1280, 800), v, { ancres });
    for (const carte of v.file) {
      const fil = ctx.traits.find((f) => f.nom === `fil:${carte.pieceId}`);
      expect(fil?.x2).toBe(ancres[carte.pieceId]);
    }
  });

  it('dessine du fond vers l’avant : le moule le plus avancé passe devant', () => {
    const ctx = contexteFactice();
    const v = vueDe(partieAu(6, 9, 40));
    dessinerMoules(ctx.ctx, planifier(1280, 800), v);
    const ordre = ctx.gateaux.map((g) => g.x);
    expect(ordre.length).toBe(v.file.length);
    expect([...ordre].sort((a, b) => a - b)).toEqual(ordre);
  });

  it('entoure d’un anneau d’alerte le seul moule vraiment compromis', () => {
    // v1 allumait l’anneau sur le moule le plus avancé passé le milieu,
    // c’est-à-dire en permanence à trois moules : un signal permanent n’est
    // pas un signal, il apprend à ignorer le rouge.
    const ctx = contexteFactice();
    const v = vueDe(partieAu(6, 9, 40));
    dessinerMoules(ctx.ctx, planifier(1280, 800), v);
    expect(ctx.anneaux.length).toBe(v.file.filter((c) => c.compromis).length);

    const compromis = { ...v, file: v.file.map((c, i) => ({ ...c, compromis: i === 0 })) };
    const ctx2 = contexteFactice();
    dessinerMoules(ctx2.ctx, planifier(1280, 800), compromis);
    expect(ctx2.anneaux.length).toBe(1);
  });
});
