import { describe, expect, it } from 'vitest';
import { FORMES } from './gateau';
import { aretesDuBas, cadre, contour, dedans } from './formes';

describe('contour', () => {
  it('rend le nombre de points demandé, sans répéter le premier à la fin', () => {
    for (const forme of FORMES) {
      const points = contour(forme, 48);
      expect(points, forme).toHaveLength(48);
      expect(points[0], forme).not.toEqual(points[47]);
    }
  });

  it('ne sort jamais du disque unité', () => {
    for (const forme of FORMES) {
      for (const p of contour(forme, 512)) {
        expect(Math.hypot(p.x, p.y), `${forme} en (${p.x}, ${p.y})`).toBeLessThanOrEqual(1.0001);
      }
    }
  });

  it('remplit son cadre : aucune forme n’est un timbre-poste au milieu du moule', () => {
    for (const forme of FORMES) {
      const { minX, maxX, minY, maxY } = cadre(contour(forme, 256));
      expect(maxX - minX, `${forme} en largeur`).toBeGreaterThan(1.1);
      expect(maxY - minY, `${forme} en hauteur`).toBeGreaterThan(1.1);
    }
  });

  it('refuse de descendre sous huit points, faute de quoi un rond serait un triangle', () => {
    expect(contour('rond', 3)).toHaveLength(8);
  });

  it('rend deux fois la même chose : le dessin ne bouge pas d’une image à l’autre', () => {
    expect(contour('etoile', 64)).toEqual(contour('etoile', 64));
  });

  it('donne cinq pointes à l’étoile et six pétales à la fleur', () => {
    const pointes = (forme: 'etoile' | 'fleur') => {
      const points = contour(forme, 720);
      const rayons = points.map((p) => Math.hypot(p.x, p.y));
      let sommets = 0;
      for (let i = 0; i < rayons.length; i += 1) {
        const avant = rayons[(i - 1 + rayons.length) % rayons.length] as number;
        const ici = rayons[i] as number;
        const apres = rayons[(i + 1) % rayons.length] as number;
        if (ici > avant && ici >= apres) sommets += 1;
      }
      return sommets;
    };
    expect(pointes('etoile')).toBe(5);
    expect(pointes('fleur')).toBe(6);
  });

  it('met la pointe du cœur en bas', () => {
    const points = contour('coeur', 256);
    const basse = points.reduce((a, b) => (b.y > a.y ? b : a));
    expect(Math.abs(basse.x)).toBeLessThan(0.05);
    expect(basse.y).toBeGreaterThan(0.9);
  });
});

describe('aretesDuBas', () => {
  it('trouve une silhouette basse sur chaque forme', () => {
    for (const forme of FORMES) {
      expect(aretesDuBas(contour(forme, 96)).length, forme).toBeGreaterThan(4);
    }
  });

  it('n’en garde jamais plus que la moitié sur un rond', () => {
    const points = contour('rond', 200);
    const basses = aretesDuBas(points);
    expect(basses.length).toBeLessThanOrEqual(points.length / 2 + 1);
  });

  it('ne retient que des arêtes du bas de l’écran sur un rond', () => {
    // Sur un cercle, la silhouette basse est exactement la moitié inférieure ;
    // toute arête retenue doit donc avoir au moins une extrémité sous l'axe.
    for (const [a, b] of aretesDuBas(contour('rond', 200))) {
      expect(Math.max(a.y, b.y)).toBeGreaterThan(-0.02);
    }
  });
});

describe('dedans', () => {
  it('place le centre à l’intérieur de toutes les formes pleines', () => {
    // La lune est écartée à dessein : le centre d'un croissant est dans son
    // creux, pas dans sa pâte. C'est ce qui en fait le bon cas d'épreuve, et
    // ce serait une erreur de « corriger » le contour pour faire passer un
    // test écrit pour les formes pleines.
    for (const forme of FORMES) {
      if (forme === 'lune') continue;
      expect(dedans(contour(forme, 128), 0, 0), forme).toBe(true);
    }
  });

  it('sait que le creux de la lune n’est pas dans la lune, mais que sa panse l’est', () => {
    const lune = contour('lune', 256);
    expect(dedans(lune, 0, 0)).toBe(false);
    expect(dedans(lune, -0.6, 0)).toBe(true);
  });

  it('place un point lointain à l’extérieur', () => {
    for (const forme of FORMES) {
      expect(dedans(contour(forme, 128), 3, 3), forme).toBe(false);
    }
  });

  it('sait qu’un creux d’étoile n’est pas dans l’étoile', () => {
    const etoile = contour('etoile', 256);
    // Entre deux branches, à 0,8 du centre, on est dehors ; sur une branche, dedans.
    const creux = -Math.PI / 2 + Math.PI / 5;
    expect(dedans(etoile, Math.cos(creux) * 0.85, Math.sin(creux) * 0.85)).toBe(false);
    expect(dedans(etoile, Math.cos(-Math.PI / 2) * 0.85, Math.sin(-Math.PI / 2) * 0.85)).toBe(true);
  });
});

describe('cadre', () => {
  it('encadre un rond au disque unité', () => {
    const c = cadre(contour('rond', 512));
    expect(c.minX).toBeCloseTo(-1, 2);
    expect(c.maxX).toBeCloseTo(1, 2);
    expect(c.minY).toBeCloseTo(-1, 2);
    expect(c.maxY).toBeCloseTo(1, 2);
  });
});
