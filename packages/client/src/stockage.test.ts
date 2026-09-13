import { beforeEach, describe, expect, it } from 'vitest';
import { carnetVide } from '@tartotom/engine';
import { chargerCarnet, sauverCarnet } from './stockage';

describe('le stockage du carnet', () => {
  beforeEach(() => window.localStorage.clear());

  it('ignore un carnet de v1 au lieu d’en relire des codes devenus faux', () => {
    window.localStorage.setItem(
      'tartotom.carnet.v1',
      JSON.stringify({ codes: ['ABCD-EFGH'], signatures: ['tartotom'], appris: [] }),
    );
    expect(chargerCarnet().codes).toEqual([]);
  });

  it('relit ce qu’il a écrit', () => {
    const c = carnetVide();
    sauverCarnet(c);
    expect(chargerCarnet()).toEqual(c);
  });
});
