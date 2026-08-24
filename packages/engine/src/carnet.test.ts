import { describe, expect, it } from 'vitest';
import { badges, carnetVide, cloturer, deposer, relireCarnet, scoreBadges } from './carnet';
import { coder } from './code';
import type { Gateau } from './gateau';
import { RECETTES } from './recettes';
import type { Bulletin } from './note';

const gateau: Gateau = {
  forme: 'rond',
  couches: ['vanille'],
  garniture: 'aucune',
  cuisson: 'dore',
  glacage: 'fraise',
  finition: 'lisse',
  decors: ['cerise'],
};

const parfait: Bulletin = {
  ecarts: [],
  justes: 3,
  total: 3,
  cuisson: 'dore',
  etoiles: 5,
  parfait: true,
  points: 400,
  fache: false,
};

const rate: Bulletin = { ...parfait, etoiles: 1, parfait: false, points: 20, fache: true };

describe('deposer', () => {
  it('compte toute livraison, réussie ou non', () => {
    const carnet = deposer(deposer(carnetVide(), { gateau, bulletin: rate }), {
      gateau,
      bulletin: rate,
    });
    expect(carnet.livrees).toBe(2);
    expect(carnet.parfaits).toBe(0);
    expect(carnet.codes).toEqual([]);
  });

  it('range un gâteau parfait au carnet, sous son code', () => {
    const carnet = deposer(carnetVide(), { gateau, bulletin: parfait });
    expect(carnet.codes).toEqual([coder(gateau)]);
    expect(carnet.parfaits).toBe(1);
  });

  it('ne range pas deux fois le même gâteau', () => {
    let carnet = carnetVide();
    for (let i = 0; i < 5; i += 1) carnet = deposer(carnet, { gateau, bulletin: parfait });
    expect(carnet.codes).toHaveLength(1);
    expect(carnet.parfaits).toBe(5);
  });

  it('coche la recette de la maison quand c’en était une', () => {
    const carnet = deposer(carnetVide(), { gateau, bulletin: parfait, recette: 'tartopom' });
    expect(carnet.signatures).toEqual(['tartopom']);
  });

  it('ne coche pas une recette ratée', () => {
    const carnet = deposer(carnetVide(), { gateau, bulletin: rate, recette: 'tartopom' });
    expect(carnet.signatures).toEqual([]);
  });
});

describe('cloturer', () => {
  it('ne garde que le meilleur score, mode par mode', () => {
    let carnet = cloturer(carnetVide(), { mode: 'carriere', score: 900, meilleureSerie: 3, palier: 4 });
    carnet = cloturer(carnet, { mode: 'carriere', score: 400, meilleureSerie: 1, palier: 2 });
    carnet = cloturer(carnet, { mode: 'service', score: 5000, meilleureSerie: 7, palier: 7 });
    expect(carnet.meilleurScore).toBe(900);
    expect(carnet.meilleurService).toBe(5000);
    expect(carnet.meilleureSerie).toBe(7);
    expect(carnet.palierMax).toBe(7);
  });

  it('garde le meilleur défi par cible', () => {
    let carnet = cloturer(carnetVide(), {
      mode: 'defi',
      score: 0,
      meilleureSerie: 0,
      palier: 10,
      defi: { code: 'ABCD-EFGH', copies: 3 },
    });
    carnet = cloturer(carnet, {
      mode: 'defi',
      score: 0,
      meilleureSerie: 0,
      palier: 10,
      defi: { code: 'ABCD-EFGH', copies: 1 },
    });
    expect(carnet.defis['ABCD-EFGH']).toBe(3);
  });
});

describe('relireCarnet', () => {
  it('rend un carnet neuf pour n’importe quelle bêtise', () => {
    expect(relireCarnet(null)).toEqual(carnetVide());
    expect(relireCarnet('un texte')).toEqual(carnetVide());
    expect(relireCarnet(42)).toEqual(carnetVide());
    expect(relireCarnet([])).toEqual(carnetVide());
  });

  it('sauve ce qui est lisible et remplace ce qui ne l’est pas', () => {
    const relu = relireCarnet({ codes: ['ABCD-EFGH', 7, null], meilleurScore: 'beaucoup', palierMax: 6 });
    expect(relu.codes).toEqual(['ABCD-EFGH']);
    expect(relu.meilleurScore).toBe(0);
    expect(relu.palierMax).toBe(6);
  });

  it('jette une signature qui ne correspond à aucune recette connue', () => {
    const relu = relireCarnet({ signatures: ['tartopom', 'gateau-fantome'] });
    expect(relu.signatures).toEqual(['tartopom']);
  });

  it('fait l’aller-retour par JSON sans rien perdre', () => {
    let carnet = deposer(carnetVide(), { gateau, bulletin: parfait, recette: 'tartopom' });
    carnet = cloturer(carnet, { mode: 'carriere', score: 1234, meilleureSerie: 6, palier: 8 });
    expect(relireCarnet(JSON.parse(JSON.stringify(carnet)))).toEqual(carnet);
  });
});

describe('badges', () => {
  it('n’en donne aucun sur un carnet neuf', () => {
    expect(badges(carnetVide()).filter((b) => b.obtenu)).toHaveLength(0);
  });

  it('montre l’avancement même quand le badge n’est pas acquis', () => {
    const carnet = { ...carnetVide(), livrees: 6 };
    const douzaine = badges(carnet).find((b) => b.cle === 'douzaine');
    expect(douzaine?.obtenu).toBe(false);
    expect(douzaine?.avancement).toBeCloseTo(0.5);
  });

  it('range du plus accessible au plus lointain', () => {
    const carnet = { ...carnetVide(), livrees: 12, parfaits: 1 };
    const liste = badges(carnet);
    const premierNonObtenu = liste.findIndex((b) => !b.obtenu);
    expect(liste.slice(0, premierNonObtenu).every((b) => b.obtenu)).toBe(true);
  });

  it('donne le badge des signatures quand les douze recettes sont faites', () => {
    const carnet = { ...carnetVide(), signatures: RECETTES.map((r) => r.cle) };
    expect(badges(carnet).find((b) => b.cle === 'signatures')?.obtenu).toBe(true);
  });

  it('compte les badges acquis sur le total', () => {
    const vide = scoreBadges(carnetVide());
    expect(vide.obtenus).toBe(0);
    expect(vide.total).toBeGreaterThan(6);
  });

  it('plafonne l’avancement à un', () => {
    const carnet = { ...carnetVide(), livrees: 5000 };
    for (const b of badges(carnet)) expect(b.avancement).toBeLessThanOrEqual(1);
  });
});
