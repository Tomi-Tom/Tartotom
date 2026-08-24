import { describe, expect, it } from 'vitest';
import {
  badges,
  carnetVide,
  cloturer,
  deposer,
  etoilesParService,
  noterJete,
  nuitJouable,
  relireCarnet,
  retenirLecon,
  scoreBadges,
  serviceJouable,
  serviceMax,
} from './carnet';
import { coder } from './code';
import type { Gateau } from './gateau';
import { RECETTES } from './recettes';
import { SERVICES } from './services';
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

describe('noterJete et retenirLecon', () => {
  it('comptent les gâteaux jetés', () => {
    expect(noterJete(noterJete(carnetVide())).jetes).toBe(2);
  });

  it('ne retiennent une leçon qu’une fois', () => {
    const carnet = retenirLecon(retenirLecon(carnetVide(), 'molette'), 'molette');
    expect(carnet.appris).toEqual(['molette']);
  });
});

describe('cloturer', () => {
  it('garde le meilleur résultat de chaque service', () => {
    let carnet = cloturer(carnetVide(), {
      mode: 'service',
      score: 900,
      meilleureSerie: 3,
      service: { numero: 2, etoiles: 2 },
    });
    carnet = cloturer(carnet, {
      mode: 'service',
      score: 400,
      meilleureSerie: 1,
      service: { numero: 2, etoiles: 1 },
    });
    expect(carnet.services[2]).toEqual({ etoiles: 2, score: 900 });
  });

  it('préfère les étoiles au score : rejouer pour mieux faire n’est jamais un recul', () => {
    let carnet = cloturer(carnetVide(), {
      mode: 'service',
      score: 5000,
      meilleureSerie: 9,
      service: { numero: 3, etoiles: 1 },
    });
    carnet = cloturer(carnet, {
      mode: 'service',
      score: 900,
      meilleureSerie: 2,
      service: { numero: 3, etoiles: 3 },
    });
    expect(carnet.services[3]?.etoiles).toBe(3);
    expect(carnet.services[3]?.score).toBe(900);
  });

  it('garde le meilleur score à étoiles égales', () => {
    let carnet = cloturer(carnetVide(), {
      mode: 'service',
      score: 900,
      meilleureSerie: 1,
      service: { numero: 1, etoiles: 2 },
    });
    carnet = cloturer(carnet, {
      mode: 'service',
      score: 1500,
      meilleureSerie: 1,
      service: { numero: 1, etoiles: 2 },
    });
    expect(carnet.services[1]).toEqual({ etoiles: 2, score: 1500 });
  });

  it('garde le meilleur score de la nuit blanche à part', () => {
    let carnet = cloturer(carnetVide(), { mode: 'nuit', score: 5000, meilleureSerie: 7 });
    carnet = cloturer(carnet, { mode: 'nuit', score: 3000, meilleureSerie: 2 });
    expect(carnet.meilleureNuit).toBe(5000);
    expect(carnet.meilleureSerie).toBe(7);
  });

  it('garde le meilleur défi par cible', () => {
    let carnet = cloturer(carnetVide(), {
      mode: 'defi',
      score: 0,
      meilleureSerie: 0,
      defi: { code: 'ABCD-EFGH', copies: 3 },
    });
    carnet = cloturer(carnet, {
      mode: 'defi',
      score: 0,
      meilleureSerie: 0,
      defi: { code: 'ABCD-EFGH', copies: 1 },
    });
    expect(carnet.defis['ABCD-EFGH']).toBe(3);
  });
});

describe('la progression', () => {
  it('n’ouvre que le premier service sur un carnet neuf', () => {
    const carnet = carnetVide();
    expect(serviceJouable(carnet, 1)).toBe(true);
    expect(serviceJouable(carnet, 2)).toBe(false);
  });

  it('ouvre le suivant dès la première étoile, pas les trois', () => {
    const carnet = cloturer(carnetVide(), {
      mode: 'service',
      score: 100,
      meilleureSerie: 0,
      service: { numero: 1, etoiles: 1 },
    });
    expect(serviceJouable(carnet, 2)).toBe(true);
    expect(serviceJouable(carnet, 3)).toBe(false);
  });

  it('n’ouvre la nuit blanche qu’à douze étoiles', () => {
    let carnet = carnetVide();
    expect(nuitJouable(carnet)).toBe(false);
    for (let n = 1; n <= 4; n += 1) {
      carnet = cloturer(carnet, {
        mode: 'service',
        score: 100,
        meilleureSerie: 0,
        service: { numero: n, etoiles: 3 },
      });
    }
    expect(nuitJouable(carnet)).toBe(true);
  });

  it('rend les étoiles service par service', () => {
    const carnet = cloturer(carnetVide(), {
      mode: 'service',
      score: 100,
      meilleureSerie: 0,
      service: { numero: 5, etoiles: 2 },
    });
    expect(etoilesParService(carnet)).toEqual({ 5: 2 });
    expect(serviceMax(carnet)).toBe(5);
  });

  it('dit « premier service » quand rien n’a été joué', () => {
    expect(serviceMax(carnetVide())).toBe(1);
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
    const relu = relireCarnet({ codes: ['ABCD-EFGH', 7, null], meilleureNuit: 'beaucoup' });
    expect(relu.codes).toEqual(['ABCD-EFGH']);
    expect(relu.meilleureNuit).toBe(0);
  });

  it('jette une signature qui ne correspond à aucune recette connue', () => {
    expect(relireCarnet({ signatures: ['tartopom', 'gateau-fantome'] }).signatures).toEqual(['tartopom']);
  });

  it('jette un service au numéro impossible plutôt que d’ouvrir un niveau qui n’existe pas', () => {
    const relu = relireCarnet({ services: { '0': { etoiles: 3 }, '99': { etoiles: 3 }, '2': { etoiles: 2, score: 10 } } });
    expect(Object.keys(relu.services)).toEqual(['2']);
  });

  it('borne les étoiles d’un service à trois', () => {
    expect(relireCarnet({ services: { '1': { etoiles: 42, score: 5 } } }).services[1]?.etoiles).toBe(3);
  });

  it('reprend le meilleur score de l’ancien format, qui l’appelait autrement', () => {
    expect(relireCarnet({ version: 1, meilleurService: 3200 }).meilleureNuit).toBe(3200);
  });

  it('fait l’aller-retour par JSON sans rien perdre', () => {
    let carnet = deposer(carnetVide(), { gateau, bulletin: parfait, recette: 'tartopom' });
    carnet = retenirLecon(carnet, 'molette');
    carnet = cloturer(carnet, {
      mode: 'service',
      score: 1234,
      meilleureSerie: 6,
      service: { numero: 3, etoiles: 2 },
    });
    expect(relireCarnet(JSON.parse(JSON.stringify(carnet)))).toEqual(carnet);
  });
});

describe('badges', () => {
  it('n’en donne aucun sur un carnet neuf', () => {
    expect(badges(carnetVide()).filter((b) => b.obtenu)).toHaveLength(0);
  });

  it('montre l’avancement même quand le badge n’est pas acquis', () => {
    const douzaine = badges({ ...carnetVide(), livrees: 6 }).find((b) => b.cle === 'douzaine');
    expect(douzaine?.obtenu).toBe(false);
    expect(douzaine?.avancement).toBeCloseTo(0.5);
  });

  it('range du plus accessible au plus lointain', () => {
    const liste = badges({ ...carnetVide(), livrees: 12, parfaits: 1 });
    const premierNonObtenu = liste.findIndex((b) => !b.obtenu);
    expect(liste.slice(0, premierNonObtenu).every((b) => b.obtenu)).toBe(true);
  });

  it('donne le badge des signatures quand les douze recettes sont faites', () => {
    const carnet = { ...carnetVide(), signatures: RECETTES.map((r) => r.cle) };
    expect(badges(carnet).find((b) => b.cle === 'signatures')?.obtenu).toBe(true);
  });

  it('donne les trois étoiles partout quand tous les services sont au maximum', () => {
    const services = Object.fromEntries(SERVICES.map((s) => [s.numero, { etoiles: 3, score: 1 }]));
    expect(badges({ ...carnetVide(), services }).find((b) => b.cle === 'parfait-partout')?.obtenu).toBe(true);
  });

  it('récompense le tri : dix gâteaux jetés plutôt que servis', () => {
    expect(badges({ ...carnetVide(), jetes: 10 }).find((b) => b.cle === 'propre')?.obtenu).toBe(true);
  });

  it('compte les badges acquis sur le total', () => {
    const vide = scoreBadges(carnetVide());
    expect(vide.obtenus).toBe(0);
    expect(vide.total).toBeGreaterThan(6);
  });

  it('plafonne l’avancement à un', () => {
    for (const b of badges({ ...carnetVide(), livrees: 5000, jetes: 900 })) {
      expect(b.avancement).toBeLessThanOrEqual(1);
    }
  });
});
