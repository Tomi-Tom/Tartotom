import { describe, expect, it } from 'vitest';
import { enumerer, nomEtages, nommer, petitNom } from './nom';
import type { Gateau } from './gateau';
import { FORMES, PARFUMS } from './gateau';
import { RECETTES } from './recettes';

const socle: Gateau = {
  forme: 'rond',
  couches: ['vanille'],
  garniture: 'aucune',
  cuisson: 'dore',
  glacage: 'aucun',
  finition: 'lisse',
  decors: [],
};

describe('enumerer', () => {
  it('rend le vide pour une liste vide', () => {
    expect(enumerer([])).toBe('');
  });

  it('ne met pas de « et » pour un seul élément', () => {
    expect(enumerer(['une cerise'])).toBe('une cerise');
  });

  it('sépare par des virgules et finit par « et »', () => {
    expect(enumerer(['a', 'b', 'c'])).toBe('a, b et c');
  });
});

describe('nomEtages', () => {
  it('écrit les nombres en toutes lettres', () => {
    expect(nomEtages(1)).toBe('un étage');
    expect(nomEtages(2)).toBe('deux étages');
    expect(nomEtages(3)).toBe('trois étages');
  });

  it('nomme le moule vide plutôt que « zéro étage »', () => {
    expect(nomEtages(0)).toBe('moule vide');
  });
});

describe('nommer', () => {
  it('élide l’article devant une voyelle', () => {
    expect(nommer({ ...socle, forme: 'etoile' })).toBe('L’étoile vanille');
  });

  it('accorde le participe au féminin', () => {
    const texte = nommer({ ...socle, forme: 'fleur', glacage: 'citron' });
    expect(texte).toContain('glacée citron');
  });

  it('accorde au masculin sans e parasite', () => {
    const texte = nommer({ ...socle, forme: 'coeur', glacage: 'citron' });
    expect(texte).toContain('glacé citron');
    expect(texte).not.toContain('glacée');
  });

  it('ne parle pas de garniture sur un gâteau à un seul étage', () => {
    expect(nommer({ ...socle, garniture: 'ganache' })).not.toContain('ganache');
  });

  it('parle de garniture dès qu’il y a deux étages', () => {
    expect(nommer({ ...socle, couches: ['vanille', 'chocolat'], garniture: 'ganache' })).toContain(
      'à la ganache',
    );
  });

  it('contracte « au caramel » plutôt que « à le caramel »', () => {
    expect(nommer({ ...socle, couches: ['vanille', 'vanille'], garniture: 'caramel' })).toContain(
      'au caramel',
    );
  });

  it('énumère les décors avec leurs articles', () => {
    const texte = nommer({ ...socle, decors: ['cerise', 'perles', 'bougie'] });
    expect(texte).toContain('avec une cerise, des perles et une bougie');
  });

  it('signale une cuisson ratée et se tait sur un doré', () => {
    expect(nommer({ ...socle, cuisson: 'brule' })).toContain('trop cuit');
    expect(nommer({ ...socle, cuisson: 'dore' })).not.toContain('cuit');
  });

  it('accorde la cuisson au féminin', () => {
    expect(nommer({ ...socle, forme: 'fleur', cuisson: 'brule' })).toContain('trop cuite');
  });

  it('nomme un moule vide sans mentir', () => {
    expect(nommer({ ...socle, couches: [] })).toContain('vide');
  });

  it('ne rend jamais de phrase vide, ni de virgule orpheline', () => {
    for (const forme of FORMES) {
      for (const parfum of PARFUMS) {
        const texte = nommer({ ...socle, forme, couches: [parfum] });
        expect(texte.length).toBeGreaterThan(3);
        expect(texte).not.toMatch(/,\s*$/);
        expect(texte).not.toMatch(/,\s*,/);
      }
    }
  });

  it('donne un nom distinct aux douze recettes de la maison', () => {
    const noms = new Set(RECETTES.map((r) => nommer(r.gateau)));
    expect(noms.size).toBe(RECETTES.length);
  });
});

describe('petitNom', () => {
  it('prend le parfum du glaçage quand il y en a un, parce que c’est ce qu’on voit', () => {
    expect(petitNom({ ...socle, couches: ['chocolat'], glacage: 'fraise' })).toBe('Rond fraise');
  });

  it('retombe sur l’étage du dessus sans glaçage', () => {
    expect(petitNom({ ...socle, couches: ['chocolat', 'pistache'] })).toBe('Rond pistache');
  });

  it('dit « nature » pour un moule vide', () => {
    expect(petitNom({ ...socle, couches: [] })).toBe('Rond nature');
  });

  it('commence toujours par une majuscule', () => {
    for (const forme of FORMES) {
      expect(petitNom({ ...socle, forme })[0]).toMatch(/[A-ZÉÈÊ]/);
    }
  });
});
