import { describe, expect, it } from 'vitest';
import {
  DECORS,
  ETAGES_MAX,
  FORMES,
  PARFUMS,
  canoniser,
  gateauNu,
  memeGateau,
  memeRecette,
  rangerDecors,
  richesse,
} from './gateau';
import type { Gateau } from './gateau';

const NU: Gateau = gateauNu('rond');

describe('le gâteau v2', () => {
  it('n’a que cinq champs : ce qui ne se voit pas n’existe pas', () => {
    expect(Object.keys(NU).sort()).toEqual(
      ['couches', 'cuisson', 'decors', 'forme', 'glacage'].sort(),
    );
  });

  it('sort du moule vide, cru, sans glaçage ni décor', () => {
    expect(NU.couches).toEqual([]);
    expect(NU.cuisson).toBe('cru');
    expect(NU.glacage).toBe('aucun');
    expect(NU.decors).toEqual([]);
  });

  it('garde huit formes, huit parfums et huit décors au catalogue', () => {
    expect(FORMES).toHaveLength(8);
    expect(PARFUMS).toHaveLength(8);
    expect(DECORS).toHaveLength(8);
  });
});

describe('canoniser', () => {
  it('coupe au-delà de trois étages', () => {
    const trop = canoniser({ ...NU, couches: ['vanille', 'vanille', 'vanille', 'vanille'] });
    expect(trop.couches).toHaveLength(ETAGES_MAX);
  });

  it('range les décors dans l’ordre du catalogue et les dédoublonne', () => {
    const melange = canoniser({ ...NU, decors: ['cerise', 'vermicelles', 'cerise'] });
    expect(melange.decors).toEqual(['vermicelles', 'cerise']);
  });

  it('n’efface plus rien d’autre : il n’y a plus de champ invisible à effacer', () => {
    const g: Gateau = {
      forme: 'coeur',
      couches: ['fraise'],
      cuisson: 'dore',
      glacage: 'chocolat',
      decors: ['perles'],
    };
    expect(canoniser(g)).toEqual(g);
  });
});

describe('rangerDecors', () => {
  it('suit l’ordre du catalogue quel que soit l’ordre de pose', () => {
    expect(rangerDecors(['bougie', 'cerise', 'pepites'])).toEqual([
      'pepites',
      'cerise',
      'bougie',
    ]);
  });
});

describe('memeGateau et memeRecette', () => {
  it('distinguent deux gâteaux qui ne diffèrent que par un décor', () => {
    const a = { ...NU, couches: ['vanille' as const], decors: ['cerise' as const] };
    const b = { ...NU, couches: ['vanille' as const], decors: [] };
    expect(memeGateau(a, b)).toBe(false);
  });

  it('confondent deux cuissons quand on parle de recette', () => {
    const cru = { ...NU, couches: ['vanille' as const], cuisson: 'cru' as const };
    const dore = { ...NU, couches: ['vanille' as const], cuisson: 'dore' as const };
    expect(memeGateau(cru, dore)).toBe(false);
    expect(memeRecette(cru, dore)).toBe(true);
  });
});

describe('richesse', () => {
  it('compte le moule, les étages, le glaçage et les décors', () => {
    // 1 (moule) + 2 (étages) + 2 (glaçage) + 1 (décor) = 6
    expect(
      richesse({
        forme: 'rond',
        couches: ['vanille', 'chocolat'],
        cuisson: 'dore',
        glacage: 'fraise',
        decors: ['cerise'],
      }),
    ).toBe(6);
  });

  it('ne donne qu’un point à un moule nu', () => {
    expect(richesse(NU)).toBe(1);
  });
});
