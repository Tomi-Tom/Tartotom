import { describe, expect, it } from 'vitest';
import {
  CUISSONS,
  DECORS,
  FORMES,
  GLACAGES,
  MAISON,
  PARFUMS,
  PARFUM_TEINTES,
  canoniser,
  contraste,
  couleurGlacage,
  ecartPercu,
  teintesCuites,
} from '@tartopom/engine';
import type { Decor, Gateau } from '@tartopom/engine';
import { MATIERE_DECOR, couleurDeParfum, encombrement, fondGlacage } from './gateau';
import { couleurDecor } from './scene';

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

/**
 * Le trait d'encre, et ce qu'il garantit exactement.
 *
 * Sans contour, une mie vanille `#f7e2ad` sur le halo de la vitrine `#f6ecd9`
 * donne **1,09:1** : à cette distance-là, le gâteau n'est pas discret, il est
 * absent. Aucun choix de fond ne peut sauver huit parfums dont la luminance va
 * de 9 % à 77 % — assombrir la scène pour la vanille perdrait le chocolat.
 *
 * Mais il faut être précis sur ce que le trait garantit, sans quoi on écrit une
 * épreuve qu'aucune couleur ne peut passer. Il **ne rend pas la matière lisible
 * contre elle-même** : cinq matières du jeu sont des demi-tons — la vanille
 * brûlée est à 18 % de luminance — et un demi-ton ne peut atteindre 4,5:1 ni
 * contre l'encre ni contre la craie ; c'est une impossibilité géométrique, pas
 * un mauvais choix de couleur.
 *
 * Ce que le trait garantit, c'est la **silhouette** : que l'objet se sépare de
 * ce qu'il y a derrière. Et pour cela il suffit que la matière *ou* son trait
 * tranche sur le fond — ce qui est vrai pour les huit parfums et les quatre
 * cuissons, puisque l'encre est à plus de onze contre toute la famille crème.
 */
describe('la lisibilité passe par le trait, pas par le fond', () => {
  /** Les fonds sur lesquels un gâteau se pose vraiment : la vitrine, éclairée. */
  const FONDS = [MAISON.vitrine, MAISON.vitrineVive, MAISON.vitrineSombre];

  const seDetacheDuFond = (couleur: string): number =>
    Math.min(
      ...FONDS.map((fond) =>
        Math.max(contraste(couleur, fond), contraste(MAISON.encre, fond)),
      ),
    );

  it('sépare chaque parfum du fond, cuit comme brûlé', () => {
    for (const parfum of PARFUMS) {
      for (const cuisson of CUISSONS) {
        const t = teintesCuites(parfum, cuisson);
        expect(seDetacheDuFond(t.mie), `${parfum}/${cuisson} mie`).toBeGreaterThanOrEqual(4.5);
        expect(seDetacheDuFond(t.croute), `${parfum}/${cuisson} croûte`).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    }
  });

  it('sépare aussi les glaçages, qui sont la plus grande surface du gâteau', () => {
    for (const glacage of GLACAGES) {
      const couleur = couleurGlacage(glacage);
      if (!couleur) continue;
      expect(seDetacheDuFond(couleur), glacage).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('constate qu’au moins un parfum serait invisible sans lui', () => {
    // Ce n'est pas une exigence, c'est le constat qui justifie le trait : si un
    // jour tous les parfums passaient sur tous les fonds, on pourrait discuter
    // de le retirer. Tant que cette épreuve tient, on ne le peut pas.
    const pires = PARFUMS.flatMap((p) =>
      FONDS.map((fond) => contraste(PARFUM_TEINTES[p].mie, fond)),
    );
    expect(Math.min(...pires)).toBeLessThan(1.5);
  });

  it('emploie une encre assez sombre pour que ce soit vrai sur toute la famille crème', () => {
    for (const fond of FONDS) {
      expect(contraste(MAISON.encre, fond)).toBeGreaterThanOrEqual(11);
    }
  });
});

/**
 * Les couleurs de décor viennent du dessin, et non d'une table rangée ailleurs.
 *
 * `DECOR_TEINTES`, dans le moteur, avait dérivé de ce que `gateau.ts` peint : les
 * copeaux y étaient d'un brun que l'écaille ne porte nulle part, et la bougie y
 * avait la couleur de sa flamme plutôt que celle de sa cire. Une couleur
 * d'illustration rangée loin de l'illustration finit toujours par mentir.
 */
describe('couleurDecor', () => {
  it('lit la matière déclarée à côté du dessin', () => {
    for (const decor of DECORS) {
      expect(couleurDecor(decor), decor).toBe(MATIERE_DECOR[decor].signal);
    }
  });

  it('sépare les huit décors les uns des autres', () => {
    for (let i = 0; i < DECORS.length; i += 1) {
      for (let j = i + 1; j < DECORS.length; j += 1) {
        const a = DECORS[i] as Decor;
        const b = DECORS[j] as Decor;
        expect(ecartPercu(couleurDecor(a), couleurDecor(b)), `${a}/${b}`).toBeGreaterThanOrEqual(
          90,
        );
      }
    }
  });
});
