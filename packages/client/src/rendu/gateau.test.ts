import { describe, expect, it } from 'vitest';
import { FORMES, canoniser } from '@tartopom/engine';
import type { Gateau } from '@tartopom/engine';
import { couleurDeParfum, encombrement, fondGlacage } from './gateau';

const cadre = { x: 0, y: 0, largeur: 200, hauteur: 200 };

function gateau(part: Partial<Gateau> = {}): Gateau {
  return canoniser({
    forme: 'rond',
    couches: ['vanille'],
    garniture: 'aucune',
    cuisson: 'dore',
    glacage: 'fraise',
    finition: 'lisse',
    decors: [],
    ...part,
  });
}

describe('encombrement', () => {
  it('centre le gâteau dans son cadre', () => {
    expect(encombrement(gateau(), cadre).centreX).toBe(100);
  });

  it('ne déborde jamais du cadre, quelle que soit la recette', () => {
    const recettes: Partial<Gateau>[] = [
      {},
      { couches: ['vanille', 'chocolat', 'fraise'], garniture: 'ganache' },
      { decors: ['bougie'] },
      { decors: ['cerise'] },
      { glacage: 'aucun' },
      { couches: ['vanille', 'vanille', 'vanille'], garniture: 'caramel', decors: ['bougie', 'cerise'] },
    ];
    for (const forme of FORMES) {
      for (const part of recettes) {
        const g = gateau({ forme, ...part });
        const e = encombrement(g, cadre);
        expect(e.hautY, `${forme} ${JSON.stringify(part)}`).toBeGreaterThanOrEqual(-0.5);
        expect(e.basY, `${forme} ${JSON.stringify(part)}`).toBeLessThanOrEqual(cadre.hauteur + 0.5);
      }
    }
  });

  it('rend un gâteau plus haut quand il a plus d’étages', () => {
    const un = encombrement(gateau({ couches: ['vanille'] }), cadre);
    const trois = encombrement(gateau({ couches: ['vanille', 'vanille', 'vanille'] }), cadre);
    expect(trois.basY - trois.hautY).toBeGreaterThan(un.basY - un.hautY);
  });

  it('compte la bougie dans son encombrement, au lieu de mesurer la pâte seule', () => {
    const sans = encombrement(gateau(), cadre);
    const avec = encombrement(gateau({ decors: ['bougie'] }), cadre);
    expect(avec.basY - avec.hautY).toBeGreaterThan(sans.basY - sans.hautY);
    expect(avec.hautY).toBeGreaterThanOrEqual(-0.5);
  });

  it('suit son cadre quand on le déplace', () => {
    const decale = encombrement(gateau(), { x: 40, y: 15, largeur: 200, hauteur: 200 });
    const origine = encombrement(gateau(), cadre);
    expect(decale.centreX - origine.centreX).toBeCloseTo(40);
    expect(decale.hautY - origine.hautY).toBeCloseTo(15);
  });

  it('accepte un cadre minuscule sans rendre de valeurs absurdes', () => {
    const e = encombrement(gateau(), { x: 0, y: 0, largeur: 12, hauteur: 12 });
    expect(Number.isFinite(e.centreX)).toBe(true);
    expect(Number.isFinite(e.hautY)).toBe(true);
    expect(e.basY).toBeGreaterThan(e.hautY);
  });

  it('accepte un moule vide, qui n’a aucun étage', () => {
    const e = encombrement(gateau({ couches: [] }), cadre);
    expect(e.basY).toBeGreaterThan(e.hautY);
  });
});

describe('les couleurs des boutons', () => {
  it('donnent une teinte lisible à chaque parfum', () => {
    expect(couleurDeParfum('chocolat')).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('assombrissent la mie d’un parfum brûlé', () => {
    expect(couleurDeParfum('vanille', 'brule')).not.toBe(couleurDeParfum('vanille', 'dore'));
  });

  it('éclaircissent un fond de bouton pour que le texte y reste lisible', () => {
    const somme = (c: string) =>
      Number.parseInt(c.slice(1, 3), 16) + Number.parseInt(c.slice(3, 5), 16) + Number.parseInt(c.slice(5, 7), 16);
    expect(somme(fondGlacage('#7a4a2d'))).toBeGreaterThan(somme('#7a4a2d'));
  });
});
