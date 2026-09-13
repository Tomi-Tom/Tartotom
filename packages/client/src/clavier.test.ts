import { describe, expect, it } from 'vitest';
import { palier } from '@tartotom/engine';
import { commandeDuClavier } from './clavier';

const R = { moule: 'rond' as const, glacage: 'aucun' as const };

describe('le clavier', () => {
  it('fait d’Échap une fermeture, jamais une pause', () => {
    expect(commandeDuClavier({ key: 'Escape' }, palier(1), R)).toEqual({ type: 'fermer' });
  });

  it('met en pause sur P, et seulement sur P', () => {
    expect(commandeDuClavier({ key: 'p' }, palier(1), R)).toEqual({ type: 'pause' });
    expect(commandeDuClavier({ key: 'P' }, palier(1), R)).toEqual({ type: 'pause' });
  });

  it('défourne sur espace et jette sur retour arrière', () => {
    expect(commandeDuClavier({ key: ' ' }, palier(1), R)).toEqual({ type: 'defourner' });
    expect(commandeDuClavier({ key: 'Backspace' }, palier(1), R)).toEqual({ type: 'jeter' });
  });

  it('verse le parfum de rang n sur le chiffre n, dans l’ordre du palier', () => {
    const p = palier(1);
    expect(commandeDuClavier({ key: '1' }, p, R)).toEqual({ type: 'verser', parfum: p.parfums[0] });
    expect(commandeDuClavier({ key: '2' }, p, R)).toEqual({ type: 'verser', parfum: p.parfums[1] });
    expect(commandeDuClavier({ key: '3' }, p, R)).toBeNull();
  });

  it('tourne la molette du moule d’un cran sur M, en boucle', () => {
    const p = palier(1);
    expect(commandeDuClavier({ key: 'm' }, p, R)).toEqual({ type: 'moule', forme: p.formes[1] });
    expect(commandeDuClavier({ key: 'm' }, p, { ...R, moule: p.formes[1]! })).toEqual({
      type: 'moule',
      forme: p.formes[0],
    });
  });

  it('ignore le glaçage et le décor quand le palier ne les ouvre pas', () => {
    expect(commandeDuClavier({ key: 'l' }, palier(1), R)).toBeNull();
    expect(commandeDuClavier({ key: 'a' }, palier(1), R)).toBeNull();
    expect(commandeDuClavier({ key: 'a' }, palier(10), R)).toEqual({
      type: 'decorer',
      decor: palier(10).decors[0],
    });
  });

  it('laisse passer les raccourcis du navigateur', () => {
    expect(commandeDuClavier({ key: 'p', ctrlKey: true }, palier(1), R)).toBeNull();
  });
});
