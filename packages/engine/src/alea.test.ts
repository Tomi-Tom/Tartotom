import { describe, expect, it } from 'vitest';
import { chance, entier, graineDe, parmi, quelquesUns, semer } from './alea';

describe('semer', () => {
  it('rend deux fois la même suite pour la même graine', () => {
    const a = semer(1234);
    const b = semer(1234);
    const suiteA = Array.from({ length: 20 }, () => a());
    const suiteB = Array.from({ length: 20 }, () => b());
    expect(suiteA).toEqual(suiteB);
  });

  it('rend des suites différentes pour des graines voisines', () => {
    const a = semer(1);
    const b = semer(2);
    expect(a()).not.toBe(b());
  });

  it('reste dans [0, 1[', () => {
    const alea = semer(99);
    for (let i = 0; i < 5000; i += 1) {
      const x = alea();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('entier', () => {
  it('atteint les deux bornes et ne les dépasse pas', () => {
    const alea = semer(7);
    const vus = new Set<number>();
    for (let i = 0; i < 3000; i += 1) {
      const n = entier(alea, 3, 6);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(6);
      vus.add(n);
    }
    expect([...vus].sort()).toEqual([3, 4, 5, 6]);
  });

  it('rend la valeur unique quand les bornes se touchent', () => {
    const alea = semer(7);
    expect(entier(alea, 5, 5)).toBe(5);
  });
});

describe('parmi', () => {
  it('rend un élément du catalogue', () => {
    const alea = semer(42);
    const catalogue = ['a', 'b', 'c'] as const;
    for (let i = 0; i < 200; i += 1) {
      expect(catalogue).toContain(parmi(alea, catalogue));
    }
  });

  it('refuse un catalogue vide plutôt que de rendre undefined', () => {
    expect(() => parmi(semer(1), [])).toThrow();
  });
});

describe('quelquesUns', () => {
  it('rend des éléments distincts', () => {
    const alea = semer(3);
    for (let i = 0; i < 200; i += 1) {
      const tire = quelquesUns(alea, ['a', 'b', 'c', 'd', 'e'], 3);
      expect(tire).toHaveLength(3);
      expect(new Set(tire).size).toBe(3);
    }
  });

  it('rend les éléments dans l’ordre du catalogue, pas dans celui du tirage', () => {
    const catalogue = ['a', 'b', 'c', 'd', 'e'];
    const alea = semer(11);
    for (let i = 0; i < 200; i += 1) {
      const tire = quelquesUns(alea, catalogue, 3);
      const rangs = tire.map((t) => catalogue.indexOf(t));
      expect(rangs).toEqual([...rangs].sort((x, y) => x - y));
    }
  });

  it('ne rend jamais plus que le catalogue', () => {
    expect(quelquesUns(semer(1), ['a', 'b'], 9)).toHaveLength(2);
  });

  it('rend un tableau vide pour zéro', () => {
    expect(quelquesUns(semer(1), ['a', 'b'], 0)).toEqual([]);
  });
});

describe('chance', () => {
  it('est toujours vrai à 1 et toujours faux à 0', () => {
    const alea = semer(5);
    for (let i = 0; i < 100; i += 1) {
      expect(chance(alea, 1)).toBe(true);
      expect(chance(alea, 0)).toBe(false);
    }
  });

  it('tombe autour de la probabilité demandée', () => {
    const alea = semer(5);
    let vrais = 0;
    for (let i = 0; i < 10000; i += 1) if (chance(alea, 0.3)) vrais += 1;
    expect(vrais / 10000).toBeGreaterThan(0.28);
    expect(vrais / 10000).toBeLessThan(0.32);
  });
});

describe('graineDe', () => {
  it('est stable et distingue deux textes proches', () => {
    expect(graineDe('tartopom')).toBe(graineDe('tartopom'));
    expect(graineDe('tartopom')).not.toBe(graineDe('tartopon'));
  });

  it('rend un entier non signé sur 32 bits', () => {
    const g = graineDe('un texte quelconque, avec des accents éèà');
    expect(Number.isInteger(g)).toBe(true);
    expect(g).toBeGreaterThanOrEqual(0);
    expect(g).toBeLessThan(2 ** 32);
  });
});
