import { describe, expect, it } from 'vitest';
import { CUISSONS, DECORS, GARNITURES, PARFUMS } from './gateau';
import {
  DECOR_TEINTES,
  GARNITURE_TEINTES,
  PARFUM_TEINTES,
  couleurGlacage,
  melanger,
  nuancer,
  teintesCuites,
  versHexa,
  versRvb,
} from './palette';

const HEXA = /^#[0-9a-f]{6}$/i;

describe('les catalogues de couleurs', () => {
  it('donnent trois teintes lisibles à chaque parfum', () => {
    for (const parfum of PARFUMS) {
      const t = PARFUM_TEINTES[parfum];
      expect(t.mie, parfum).toMatch(HEXA);
      expect(t.croute, parfum).toMatch(HEXA);
      expect(t.glacage, parfum).toMatch(HEXA);
    }
  });

  it('font la croûte plus sombre que la mie, sinon la tranche ne se voit pas', () => {
    for (const parfum of PARFUMS) {
      const mie = versRvb(PARFUM_TEINTES[parfum].mie).reduce((a, b) => a + b, 0);
      const croute = versRvb(PARFUM_TEINTES[parfum].croute).reduce((a, b) => a + b, 0);
      expect(croute, parfum).toBeLessThan(mie);
    }
  });

  it('donnent une couleur à chaque décor et à chaque garniture', () => {
    for (const decor of DECORS) expect(DECOR_TEINTES[decor], decor).toMatch(HEXA);
    for (const garniture of GARNITURES) {
      if (garniture === 'aucune') continue;
      expect(GARNITURE_TEINTES[garniture], garniture).toMatch(HEXA);
    }
  });

  it('distinguent les six parfums les uns des autres', () => {
    const mies = new Set(PARFUMS.map((p) => PARFUM_TEINTES[p].mie));
    expect(mies.size).toBe(PARFUMS.length);
  });
});

describe('versRvb / versHexa', () => {
  it('font l’aller-retour', () => {
    expect(versHexa(versRvb('#7a4a2d'))).toBe('#7a4a2d');
  });

  it('acceptent une chaîne sans dièse', () => {
    expect(versRvb('7a4a2d')).toEqual([122, 74, 45]);
  });

  it('rendent du noir plutôt que de lever sur une entrée illisible', () => {
    expect(versRvb('vert pomme')).toEqual([0, 0, 0]);
  });

  it('bornent les composantes hors échelle', () => {
    expect(versHexa([-40, 300, 128])).toBe('#00ff80');
  });
});

describe('melanger', () => {
  it('rend la première couleur à zéro et la seconde à un', () => {
    expect(melanger('#000000', '#ffffff', 0)).toBe('#000000');
    expect(melanger('#000000', '#ffffff', 1)).toBe('#ffffff');
  });

  it('rend le milieu à la moitié', () => {
    expect(melanger('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('borne le facteur au lieu d’extrapoler', () => {
    expect(melanger('#000000', '#ffffff', 5)).toBe('#ffffff');
    expect(melanger('#000000', '#ffffff', -5)).toBe('#000000');
  });
});

describe('nuancer', () => {
  it('éclaircit vers le blanc et assombrit vers le noir', () => {
    const clair = versRvb(nuancer('#808080', 0.5)).reduce((a, b) => a + b, 0);
    const sombre = versRvb(nuancer('#808080', -0.5)).reduce((a, b) => a + b, 0);
    expect(clair).toBeGreaterThan(384);
    expect(sombre).toBeLessThan(384);
  });
});

describe('teintesCuites', () => {
  it('ne touche à rien pour un doré : c’est la couleur de référence', () => {
    for (const parfum of PARFUMS) {
      expect(teintesCuites(parfum, 'dore')).toEqual(PARFUM_TEINTES[parfum]);
    }
  });

  it('assombrit franchement un brûlé', () => {
    const somme = (c: string) => versRvb(c).reduce((a, b) => a + b, 0);
    for (const parfum of PARFUMS) {
      expect(somme(teintesCuites(parfum, 'brule').mie), parfum).toBeLessThan(
        somme(PARFUM_TEINTES[parfum].mie),
      );
    }
  });

  it('rend toujours des couleurs lisibles, quelle que soit la cuisson', () => {
    for (const parfum of PARFUMS) {
      for (const cuisson of CUISSONS) {
        const t = teintesCuites(parfum, cuisson);
        expect(t.mie, `${parfum}/${cuisson}`).toMatch(HEXA);
        expect(t.croute, `${parfum}/${cuisson}`).toMatch(HEXA);
      }
    }
  });

  it('sépare toujours le cru du brûlé, pour qu’on voie lequel des deux on a fait', () => {
    for (const parfum of PARFUMS) {
      expect(teintesCuites(parfum, 'cru').mie).not.toBe(teintesCuites(parfum, 'brule').mie);
    }
  });
});

describe('couleurGlacage', () => {
  it('ne rend rien pour « aucun », plutôt qu’une couleur transparente à peindre', () => {
    expect(couleurGlacage('aucun')).toBeNull();
  });

  it('rend la teinte de glaçage du parfum', () => {
    expect(couleurGlacage('fraise')).toBe(PARFUM_TEINTES.fraise.glacage);
  });
});
