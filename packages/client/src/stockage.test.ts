import { beforeEach, describe, expect, it } from 'vitest';
import { carnetVide } from '@tartopom/engine';
import { chargerCarnet, sauverCarnet } from './stockage';

describe('le stockage du carnet', () => {
  beforeEach(() => window.localStorage.clear());

  it('ignore un carnet de v1 au lieu d’en relire des codes devenus faux', () => {
    window.localStorage.setItem(
      'tartopom.carnet.v1',
      JSON.stringify({ codes: ['ABCD-EFGH'], signatures: ['tartopom'], appris: [] }),
    );
    expect(chargerCarnet().codes).toEqual([]);
  });

  it('relit ce qu’il a écrit', () => {
    const c = carnetVide();
    sauverCarnet(c);
    expect(chargerCarnet()).toEqual(c);
  });
});
