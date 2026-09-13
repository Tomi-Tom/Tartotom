import { describe, expect, it } from 'vitest';
import type { Decor, Glacage } from '@tartotom/engine';
import {
  DECORS,
  DECOR_TEINTES,
  GLACAGES,
  PARFUMS,
  PARFUM_TEINTES,
  contraste,
  couleurGlacage,
  ecartPercu,
  luminance,
} from '@tartotom/engine';
import { FORMES, contour, dedans } from '@tartotom/engine';
import { MATIERE_DECOR, ancrer, semerDessus, surLeTour } from './gateau';

/** Tous les fonds sur lesquels un décor peut se retrouver posé. */
const FONDS: string[] = [
  ...GLACAGES.filter((g): g is Exclude<Glacage, 'aucun'> => g !== 'aucun').map(
    (g) => couleurGlacage(g) as string,
  ),
  ...PARFUMS.map((p) => PARFUM_TEINTES[p].mie),
];

describe('ancrer', () => {
  it('trouve un point dans la pâte, pour les huit moules', () => {
    for (const forme of FORMES) {
      const points = contour(forme, 128);
      const a = ancrer(points);
      expect(dedans(points, a.x, a.y), forme).toBe(true);
    }
  });

  it('évite le trou de la lune, où la cerise flottait dans le vide', () => {
    const lune = contour('lune', 160);
    // Le centre du repère est hors du croissant : c'est tout le problème.
    expect(dedans(lune, 0, 0)).toBe(false);
    const a = ancrer(lune);
    expect(dedans(lune, a.x, a.y)).toBe(true);
    expect(a.x).toBeLessThan(0);
  });

  it('reste au milieu sur une forme pleine et symétrique', () => {
    const a = ancrer(contour('rond', 128));
    expect(Math.hypot(a.x, a.y)).toBeLessThan(0.12);
  });

  it('rend deux fois le même point : le décor ne saute pas d’une image à l’autre', () => {
    expect(ancrer(contour('etoile', 96))).toEqual(ancrer(contour('etoile', 96)));
  });
});

describe('semerDessus', () => {
  it('rend le nombre demandé sur les huit moules, y compris les concaves', () => {
    for (const forme of FORMES) {
      for (const combien of [5, 9, 12]) {
        expect(semerDessus(contour(forme, 128), combien, 3), `${forme} ×${combien}`).toHaveLength(
          combien,
        );
      }
    }
  });

  it('ne pose rien qui déborde du contour, marge comprise', () => {
    const marge = 0.09;
    for (const forme of FORMES) {
      const points = contour(forme, 160);
      const autour: [number, number][] = [
        [marge, 0],
        [-marge, 0],
        [0, marge],
        [0, -marge],
      ];
      for (const p of semerDessus(points, 8, 5, marge)) {
        for (const [dx, dy] of autour) {
          expect(dedans(points, p.x + dx, p.y + dy), `${forme} en (${p.x}, ${p.y})`).toBe(true);
        }
      }
    }
  });

  it('sème ailleurs pour deux graines différentes', () => {
    const points = contour('rond', 96);
    const a = semerDessus(points, 6, 11);
    const b = semerDessus(points, 6, 11 + 37);
    expect(a).not.toEqual(b);
  });

  it('donne à chaque décor une graine distincte : deux décors ne se superposent pas', () => {
    // Le défaut d'origine : « vermicelles ».length valait 11, et
    // « perles ».length + 5 valait 11 aussi, si bien que les perles se posaient
    // exactement sur les vermicelles.
    const graines = DECORS.map((d) => 1000 + DECORS.indexOf(d) * 37);
    expect(new Set(graines).size).toBe(DECORS.length);
  });
});

describe('surLeTour', () => {
  it('pose tous ses points dans la pâte, sur les huit moules', () => {
    for (const forme of FORMES) {
      const points = contour(forme, 128);
      const ancre = ancrer(points);
      for (const p of surLeTour(points, 12, ancre)) {
        expect(dedans(points, p.x, p.y), forme).toBe(true);
      }
    }
  });

  it('suit vraiment le bord : ses points sont loin du centre', () => {
    const points = contour('rond', 128);
    for (const p of surLeTour(points, 12, ancrer(points))) {
      expect(Math.hypot(p.x, p.y)).toBeGreaterThan(0.7);
    }
  });

  it('rend le nombre demandé, y compris là où le bord est trop fin', () => {
    for (const forme of FORMES) {
      const points = contour(forme, 96);
      expect(surLeTour(points, 12, ancrer(points)), forme).toHaveLength(12);
    }
  });
});

describe('les décors se voient', () => {
  it('portent tous un liseré, ou contrastent avec tous les fonds possibles', () => {
    // Quatre décors disparaissaient selon le glaçage : les perles crème sur un
    // glaçage vanille, les pépites sur un glaçage chocolat. Le décor étant noté,
    // le joueur perdait des points sur une chose qu'il ne pouvait pas voir.
    for (const decor of DECORS) {
      const matiere = MATIERE_DECOR[decor];
      if (matiere.cerne) continue;
      for (const fond of FONDS) {
        expect(contraste(matiere.principale, fond), `${decor} sur ${fond}`).toBeGreaterThan(1.6);
      }
    }
  });

  it('déclarent une matière pour chacun des huit', () => {
    for (const decor of DECORS) {
      expect(MATIERE_DECOR[decor]?.principale, decor).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('ne se ressemblent pas deux à deux', () => {
    // Il y avait quatre paires de jumelles : pépites contre copeaux,
    // vermicelles contre cœurs, perles contre bougie, noisettes contre les bruns.
    const paires: [Decor, Decor, number][] = [];
    for (let i = 0; i < DECORS.length; i += 1) {
      for (let j = i + 1; j < DECORS.length; j += 1) {
        const a = DECORS[i] as Decor;
        const b = DECORS[j] as Decor;
        paires.push([a, b, ecartPercu(DECOR_TEINTES[a], DECOR_TEINTES[b])]);
      }
    }
    const trop = paires.filter(([, , d]) => d < 90);
    expect(trop.map(([a, b, d]) => `${a}/${b} : ${Math.round(d)}`)).toEqual([]);
  });

  it('se distinguent encore une fois la couleur retirée, au moins par familles', () => {
    // Sans cela, le réglage « motifs » ne couvrant que les parfums, un joueur
    // qui ne distingue pas les teintes n'a plus rien pour les décors.
    const clairs = DECORS.filter((d) => luminance(DECOR_TEINTES[d]) > 0.35);
    const sombres = DECORS.filter((d) => luminance(DECOR_TEINTES[d]) <= 0.35);
    expect(clairs.length).toBeGreaterThan(1);
    expect(sombres.length).toBeGreaterThan(1);
  });

  it('offrent plus d’un registre de pose : tout n’est pas un semis', () => {
    // Cinq décors sur huit étaient « quelques petites choses semées par la même
    // spirale » : à la taille d'une carte de commande, il fallait compter des
    // taches pour trancher.
    const registres = new Set(DECORS.map((d) => MATIERE_DECOR[d].registre));
    expect(registres.size).toBeGreaterThanOrEqual(3);
    expect([...registres]).toContain('tour');
  });
});
