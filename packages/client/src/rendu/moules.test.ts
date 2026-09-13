import { describe, expect, it } from 'vitest';
import { partieAu, vueDe } from '../test/fixtures';
import { contexteFactice } from '../test/canvas';
import { CHUTE, chuteDe, dessinerMoules } from './moules';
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

  it('fait tomber un moule qui vient d’entrer, et le pose au bout de sa chute', () => {
    // Aujourd’hui il **apparaît**. Une pièce dont x < 0,02 est dessinée
    // au-dessus de sa position finale, et l’écart décroît jusqu’à zéro.
    expect(chuteDe(0)).toBeGreaterThan(10);
    expect(chuteDe(0.004)).toBeLessThan(chuteDe(0));
    expect(chuteDe(CHUTE * 0.5)).toBeLessThan(chuteDe(0.004));
    expect(chuteDe(CHUTE)).toBe(0);
    expect(chuteDe(0.3)).toBe(0);
    for (let x = 0; x <= CHUTE; x += CHUTE / 20) expect(chuteDe(x)).toBeGreaterThanOrEqual(0);

    const ctx = contexteFactice();
    const v = vueDe(partieAu(6, 9, 40));
    const entrant = { ...v, file: v.file.map((c, i) => ({ ...c, avancement: i === 0 ? 0.002 : c.avancement })) };
    const plan = planifier(1280, 800);
    dessinerMoules(ctx.ctx, plan, entrant);
    const dessine = ctx.gateaux.find((g) => g.nom === `moule:${v.file[0]!.pieceId}`);
    expect(dessine!.y).toBeLessThan(plan.tapisY);
  });

  it('pose le moule dès la première image en mode calme', () => {
    expect(chuteDe(0, true)).toBe(0);
    expect(chuteDe(0.01, true)).toBe(0);
  });
});
