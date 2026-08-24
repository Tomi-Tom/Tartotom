import { describe, expect, it } from 'vitest';
import {
  DECORS,
  canoniser,
  gateauNu,
  memeGateau,
  memeRecette,
  rangerDecors,
  richesse,
} from './gateau';
import type { Gateau } from './gateau';

const base: Gateau = {
  forme: 'coeur',
  couches: ['vanille', 'chocolat'],
  garniture: 'ganache',
  cuisson: 'dore',
  glacage: 'fraise',
  finition: 'gouttes',
  decors: ['cerise', 'perles'],
};

describe('gateauNu', () => {
  it('sort du moule sans rien dedans', () => {
    const nu = gateauNu('etoile');
    expect(nu.forme).toBe('etoile');
    expect(nu.couches).toEqual([]);
    expect(nu.cuisson).toBe('cru');
    expect(nu.glacage).toBe('aucun');
    expect(nu.decors).toEqual([]);
  });
});

describe('rangerDecors', () => {
  it('range dans l’ordre du catalogue et non dans celui de la pose', () => {
    expect(rangerDecors(['perles', 'cerise', 'vermicelles'])).toEqual([
      'vermicelles',
      'cerise',
      'perles',
    ]);
  });

  it('retire les doublons', () => {
    expect(rangerDecors(['cerise', 'cerise', 'cerise'])).toEqual(['cerise']);
  });

  it('accepte le catalogue entier sans en perdre', () => {
    expect(rangerDecors([...DECORS])).toEqual([...DECORS]);
  });
});

describe('canoniser', () => {
  it('efface la garniture d’un gâteau à un seul étage, parce qu’elle ne se voit pas', () => {
    const un = canoniser({ ...base, couches: ['vanille'], garniture: 'caramel' });
    expect(un.garniture).toBe('aucune');
  });

  it('garde la garniture dès qu’il y a deux étages', () => {
    expect(canoniser({ ...base, garniture: 'caramel' }).garniture).toBe('caramel');
  });

  it('efface la finition d’un gâteau sans glaçage', () => {
    expect(canoniser({ ...base, glacage: 'aucun', finition: 'gouttes' }).finition).toBe('lisse');
  });

  it('coupe au-delà de trois étages', () => {
    const trop = canoniser({
      ...base,
      couches: ['vanille', 'vanille', 'vanille', 'chocolat', 'fraise'],
    });
    expect(trop.couches).toHaveLength(3);
  });

  it('est idempotente', () => {
    const une = canoniser(base);
    expect(canoniser(une)).toEqual(une);
  });
});

describe('memeGateau', () => {
  it('ignore l’ordre de pose des décors', () => {
    expect(memeGateau(base, { ...base, decors: ['perles', 'cerise'] })).toBe(true);
  });

  it('distingue deux étages du même parfum dans un ordre différent', () => {
    expect(memeGateau(base, { ...base, couches: ['chocolat', 'vanille'] })).toBe(false);
  });

  it('distingue deux cuissons', () => {
    expect(memeGateau(base, { ...base, cuisson: 'brule' })).toBe(false);
  });

  it('ne se laisse pas tromper par une garniture invisible', () => {
    const a: Gateau = { ...base, couches: ['vanille'], garniture: 'aucune' };
    const b: Gateau = { ...base, couches: ['vanille'], garniture: 'ganache' };
    expect(memeGateau(a, b)).toBe(true);
  });
});

describe('memeRecette', () => {
  it('range le même gâteau trop cuit et bien cuit sous une seule entrée', () => {
    expect(memeRecette(base, { ...base, cuisson: 'brule' })).toBe(true);
  });

  it('sépare toujours deux recettes différentes', () => {
    expect(memeRecette(base, { ...base, glacage: 'citron' })).toBe(false);
  });
});

describe('richesse', () => {
  it('compte le moule seul pour un moule vide', () => {
    expect(richesse(gateauNu())).toBe(1);
  });

  it('monte avec les étages, la garniture, le glaçage et les décors', () => {
    // 1 moule + 2 étages + 1 garniture + 2 glaçage + 2 décors
    expect(richesse(base)).toBe(8);
  });

  it('ne compte pas une garniture qu’on ne verrait pas', () => {
    const simple = { ...base, couches: ['vanille'] as Gateau['couches'] };
    expect(richesse(simple)).toBe(richesse({ ...simple, garniture: 'aucune' }));
  });
});
