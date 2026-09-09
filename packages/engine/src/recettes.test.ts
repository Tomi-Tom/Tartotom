import { describe, expect, it } from 'vitest';
import { RECETTES, recetteDe } from './recettes';
import { memeRecette } from './gateau';
import { PALIERS } from './paliers';
import { recetteFaisable } from './commande';

describe('les douze recettes', () => {
  it('sont douze, avec des clés distinctes', () => {
    expect(RECETTES).toHaveLength(12);
    expect(new Set(RECETTES.map((r) => r.cle)).size).toBe(12);
  });

  it('sont toutes servables au dernier service : aucune recette morte', () => {
    const dernier = PALIERS[PALIERS.length - 1];
    for (const r of RECETTES) {
      expect(recetteFaisable(r, dernier as (typeof PALIERS)[number]), r.nom).toBe(true);
    }
  });

  it('ne se confondent deux à deux sur aucun couple', () => {
    for (let i = 0; i < RECETTES.length; i += 1) {
      for (let j = i + 1; j < RECETTES.length; j += 1) {
        const a = RECETTES[i];
        const b = RECETTES[j];
        if (!a || !b) continue;
        expect(memeRecette(a.gateau, b.gateau), `${a.nom} et ${b.nom}`).toBe(false);
      }
    }
  });

  it('portent toutes une histoire, et se retrouvent par leur clé', () => {
    for (const r of RECETTES) {
      expect(r.histoire.length, r.nom).toBeGreaterThan(20);
      expect(recetteDe(r.cle)).toBe(r);
    }
  });
});
