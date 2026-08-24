import { describe, expect, it } from 'vitest';
import { DERNIER_PALIER, PALIERS, palier } from './paliers';
import { criteresDuPalier } from './criteres';
import { POSTES, REPERES, avancementDansLaZone, dansLaZone, repereDe } from './postes';
import { RECETTES } from './recettes';
import { recetteFaisable } from './commande';

describe('PALIERS', () => {
  it('sont numérotés dans l’ordre, sans trou', () => {
    PALIERS.forEach((p, i) => expect(p.numero).toBe(i + 1));
  });

  it('ouvrent toujours au moins le moule, la pâte et le four', () => {
    for (const p of PALIERS) {
      expect(p.postes, `palier ${p.numero}`).toContain('moule');
      expect(p.postes).toContain('pate');
      expect(p.postes).toContain('four');
    }
  });

  it('n’ouvrent que des postes qui existent', () => {
    for (const p of PALIERS) {
      for (const poste of p.postes) expect(POSTES).toContain(poste);
    }
  });

  it('n’enlèvent jamais un poste déjà ouvert', () => {
    let ouverts = new Set<string>();
    for (const p of PALIERS) {
      for (const deja of ouverts) {
        expect(p.postes, `palier ${p.numero} a perdu ${deja}`).toContain(deja);
      }
      ouverts = new Set([...ouverts, ...p.postes]);
    }
  });

  it('ne ralentissent jamais le tapis d’un palier au suivant', () => {
    for (let i = 1; i < PALIERS.length; i += 1) {
      const avant = PALIERS[i - 1];
      const apres = PALIERS[i];
      if (!avant || !apres) continue;
      expect(apres.traversee, `palier ${apres.numero}`).toBeLessThanOrEqual(avant.traversee);
      expect(apres.simultanes).toBeGreaterThanOrEqual(avant.simultanes);
    }
  });

  it('laissent toujours de quoi fabriquer ce qu’ils demandent', () => {
    for (const p of PALIERS) {
      expect(p.formes.length, `palier ${p.numero}`).toBeGreaterThan(0);
      expect(p.parfums.length).toBeGreaterThan(0);
      expect(p.glacages.length).toBeGreaterThan(0);
      expect(p.finitions.length).toBeGreaterThan(0);
      expect(p.etagesMin).toBeGreaterThanOrEqual(1);
      expect(p.etagesMax).toBeGreaterThanOrEqual(p.etagesMin);
      expect(p.decorsMax).toBeGreaterThanOrEqual(p.decorsMin);
      expect(p.decors.length).toBeGreaterThanOrEqual(p.decorsMin);
    }
  });

  it('gardent le tapis assez long pour que deux moules ne se chevauchent pas', () => {
    for (const p of PALIERS) {
      expect(p.ecart * (p.simultanes - 1), `palier ${p.numero}`).toBeLessThan(1);
    }
  });

  it('laissent chaque recette de la maison servable quelque part', () => {
    for (const recette of RECETTES) {
      const quelquePart = PALIERS.some((p) => recetteFaisable(recette, p));
      expect(quelquePart, `${recette.nom} n’est servable à aucun palier`).toBe(true);
    }
  });

  it('donnent au dernier palier un quota qu’on n’atteint pas : c’est la croisière', () => {
    const dernier = PALIERS[PALIERS.length - 1];
    expect(dernier?.quota).toBeGreaterThan(100);
  });
});

describe('palier', () => {
  it('borne en dessous et au-dessus plutôt que de rendre undefined', () => {
    expect(palier(0).numero).toBe(1);
    expect(palier(-5).numero).toBe(1);
    expect(palier(999).numero).toBe(DERNIER_PALIER);
  });

  it('arrondit un numéro fractionnaire vers le bas', () => {
    expect(palier(3.9).numero).toBe(3);
  });
});

describe('criteresDuPalier', () => {
  it('ne juge que sur des postes ouverts', () => {
    for (const p of PALIERS) {
      const criteres = criteresDuPalier(p);
      const ouverts = new Set(p.postes);
      if (criteres.includes('glacage')) expect(ouverts.has('glacage')).toBe(true);
      if (criteres.includes('decor')) expect(ouverts.has('decor')).toBe(true);
      if (criteres.includes('finition')) expect(ouverts.has('finition')).toBe(true);
    }
  });

  it('ne juge pas la garniture tant qu’un seul étage est possible', () => {
    for (const p of PALIERS) {
      if (p.etagesMax < 2) expect(criteresDuPalier(p)).not.toContain('garniture');
    }
  });

  it('en donne toujours au moins un', () => {
    for (const p of PALIERS) expect(criteresDuPalier(p).length).toBeGreaterThan(0);
  });
});

describe('REPERES', () => {
  it('décrivent les sept postes, une fois chacun', () => {
    expect(REPERES).toHaveLength(POSTES.length);
    expect(new Set(REPERES.map((r) => r.poste)).size).toBe(POSTES.length);
  });

  it('sont rangés dans l’ordre du tapis', () => {
    for (let i = 1; i < REPERES.length; i += 1) {
      expect((REPERES[i]?.position ?? 0)).toBeGreaterThan(REPERES[i - 1]?.position ?? 0);
    }
  });

  it('tiennent tous entre l’entrée et la vitrine', () => {
    for (const r of REPERES) {
      expect(r.position - r.rayon, r.poste).toBeGreaterThanOrEqual(-0.07);
      expect(r.position + r.rayon, r.poste).toBeLessThan(1);
    }
  });

  it('ne font pas se chevaucher deux zones d’action', () => {
    const actions = REPERES.filter((r) => r.genre === 'action');
    for (let i = 1; i < actions.length; i += 1) {
      const avant = actions[i - 1];
      const apres = actions[i];
      if (!avant || !apres) continue;
      expect(apres.position - apres.rayon, apres.poste).toBeGreaterThan(avant.position + avant.rayon);
    }
  });

  it('donnent au four la plus large zone : on y vise un instant', () => {
    const four = repereDe('four');
    for (const r of REPERES) {
      if (r.poste !== 'four') expect(four.rayon).toBeGreaterThan(r.rayon);
    }
  });

  it('donnent une aide à chaque poste', () => {
    for (const r of REPERES) {
      expect(r.titre.length, r.poste).toBeGreaterThan(2);
      expect(r.aide.length, r.poste).toBeGreaterThan(20);
    }
  });
});

describe('dansLaZone et avancementDansLaZone', () => {
  it('s’accordent sur les bornes', () => {
    const four = repereDe('four');
    expect(dansLaZone('four', four.position - four.rayon)).toBe(true);
    expect(dansLaZone('four', four.position + four.rayon)).toBe(true);
    expect(dansLaZone('four', four.position - four.rayon - 0.001)).toBe(false);
    expect(dansLaZone('four', four.position + four.rayon + 0.001)).toBe(false);
  });

  it('mesurent l’avancement de zéro à un', () => {
    const four = repereDe('four');
    expect(avancementDansLaZone('four', four.position - four.rayon)).toBeCloseTo(0);
    expect(avancementDansLaZone('four', four.position)).toBeCloseTo(0.5);
    expect(avancementDansLaZone('four', four.position + four.rayon)).toBeCloseTo(1);
  });

  it('bornent au lieu de sortir de l’échelle', () => {
    expect(avancementDansLaZone('four', 0)).toBe(0);
    expect(avancementDansLaZone('four', 1)).toBe(1);
  });

  it('refusent un poste inconnu au lieu de rendre une valeur inventée', () => {
    expect(() => repereDe('gaufrier' as never)).toThrow();
  });
});
