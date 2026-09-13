import { describe, expect, it } from 'vitest';
import { DERNIER_PALIER, PALIERS, palier } from './paliers';
import { criteresDuPalier } from './criteres';
import { POSTES, REPERES, avancementDansLaZone, dansLaZone, repereDe, zoneDuPoste } from './postes';
import type { Poste } from './postes';
import { RECETTES } from './recettes';
import { recetteFaisable } from './commande';

describe('PALIERS', () => {
  it('sont dix, numérotés dans l’ordre, sans trou', () => {
    expect(PALIERS).toHaveLength(10);
    PALIERS.forEach((p, i) => expect(p.numero).toBe(i + 1));
  });

  it('ouvrent toujours le moule, la pâte et le four', () => {
    for (const p of PALIERS) {
      expect(p.postes, `palier ${p.numero}`).toContain('moule');
      expect(p.postes).toContain('pate');
      expect(p.postes).toContain('four');
    }
  });

  it('n’ouvrent que des postes qui existent, et n’en retirent jamais', () => {
    let ouverts = new Set<string>();
    for (const p of PALIERS) {
      for (const poste of p.postes) expect(POSTES).toContain(poste);
      for (const deja of ouverts) {
        expect(p.postes, `palier ${p.numero} a perdu ${deja}`).toContain(deja);
      }
      ouverts = new Set([...ouverts, ...p.postes]);
    }
  });

  it('mettent deux moules sur le tapis dès le premier service', () => {
    // Le P0 de l’audit : `simultanes: 1` rendait la règle du jeu inerte
    // pendant six services, soit dix-huit minutes avant que Tartotom
    // commence. Deux moules dès la première minute, ou ce n’est pas Tartotom.
    expect((PALIERS[0] as { simultanes: number }).simultanes).toBe(2);
  });

  it('ne ralentissent jamais le tapis et ne le désencombrent jamais', () => {
    for (let i = 1; i < PALIERS.length; i += 1) {
      const avant = PALIERS[i - 1];
      const apres = PALIERS[i];
      if (!avant || !apres) continue;
      expect(apres.traversee, `palier ${apres.numero}`).toBeLessThanOrEqual(avant.traversee);
      expect(apres.simultanes).toBeGreaterThanOrEqual(avant.simultanes);
    }
  });

  it('ne bougent jamais plus de deux des trois leviers d’un palier au suivant', () => {
    // La difficulté monte sur trois leviers — **catalogue**, **densité**,
    // **vitesse** — et la conception demande « un seul à la fois ». Elle y
    // déroge elle-même à cinq services, où le catalogue et la vitesse montent
    // ensemble (4, 7, 8, 9) ou le catalogue et la densité (6). Deux leviers,
    // jamais trois : ce test tient la borne que la table respecte vraiment.
    //
    // On compte les leviers et non les champs : élargir les formes et les
    // parfums au même service, c'est ouvrir le catalogue une fois, pas deux.
    const leviers = (p: (typeof PALIERS)[number]) => ({
      catalogue: [
        p.formes.length,
        p.parfums.length,
        p.etagesMax,
        p.glacages.length,
        p.decors.length,
        p.decorsMin,
        p.decorsMax,
      ].join('·'),
      densite: `${p.simultanes}·${p.ecart}`,
      vitesse: p.traversee,
    });
    for (let i = 1; i < PALIERS.length; i += 1) {
      const a = leviers(PALIERS[i - 1] as (typeof PALIERS)[number]);
      const b = leviers(PALIERS[i] as (typeof PALIERS)[number]);
      const bouges = (['catalogue', 'densite', 'vitesse'] as const).filter(
        (cle) => a[cle] !== b[cle],
      ).length;
      expect(bouges, `du palier ${i} au ${i + 1}`).toBeLessThanOrEqual(2);
    }
  });

  it('donnent deux à quatre choix par poste, jamais plus', () => {
    // Loi 3 de la conception : la richesse vient de la combinaison et de la
    // densité, pas du catalogue.
    for (const p of PALIERS) {
      expect(p.formes.length, `formes, palier ${p.numero}`).toBeLessThanOrEqual(4);
      expect(p.parfums.length, `parfums, palier ${p.numero}`).toBeLessThanOrEqual(4);
      expect(p.glacages.length, `glaçages, palier ${p.numero}`).toBeLessThanOrEqual(4);
      expect(p.decors.length, `décors, palier ${p.numero}`).toBeLessThanOrEqual(4);
    }
  });

  it('commencent par les deux formes et les deux parfums les plus distincts', () => {
    // rond/carré ne diffèrent que de 16 % de rayon aux flancs : la pire paire
    // du catalogue ne peut pas être la première qu’on montre.
    expect((PALIERS[0] as { formes: readonly string[] }).formes).toEqual(['rond', 'coeur']);
    expect((PALIERS[0] as { parfums: readonly string[] }).parfums).toEqual([
      'vanille',
      'chocolat',
    ]);
  });

  it('laissent toujours de quoi fabriquer ce qu’ils demandent', () => {
    for (const p of PALIERS) {
      expect(p.formes.length, `palier ${p.numero}`).toBeGreaterThan(0);
      expect(p.parfums.length).toBeGreaterThan(0);
      expect(p.glacages.length).toBeGreaterThan(0);
      expect(p.etagesMin).toBeGreaterThanOrEqual(1);
      expect(p.etagesMax).toBeGreaterThanOrEqual(p.etagesMin);
      expect(p.decorsMax).toBeGreaterThanOrEqual(p.decorsMin);
      expect(p.decors.length).toBeGreaterThanOrEqual(p.decorsMax);
    }
  });

  it('gardent le tapis assez long pour que les moules ne se chevauchent pas', () => {
    for (const p of PALIERS) {
      expect(p.ecart * (p.simultanes - 1), `palier ${p.numero}`).toBeLessThan(1);
    }
  });

  it('laissent chaque recette de la maison servable quelque part', () => {
    for (const recette of RECETTES) {
      const quelquePart = PALIERS.some((p) => recetteFaisable(recette, p));
      expect(quelquePart, `${recette.nom} n’est servable à aucun palier`).toBe(true);
    }
  });

  it('donnent au dernier palier un quota qu’on n’atteint pas : c’est la croisière', () => {
    expect((PALIERS[PALIERS.length - 1] as { quota: number }).quota).toBeGreaterThan(100);
  });
});

describe('palier', () => {
  it('borne en dessous et au-dessus plutôt que de rendre undefined', () => {
    expect(palier(0).numero).toBe(1);
    expect(palier(-5).numero).toBe(1);
    expect(palier(999).numero).toBe(DERNIER_PALIER);
  });

  it('arrondit un numéro fractionnaire vers le bas', () => {
    expect(palier(3.9).numero).toBe(3);
  });
});

describe('criteresDuPalier', () => {
  it('ne juge que sur des postes ouverts', () => {
    for (const p of PALIERS) {
      for (const critere of criteresDuPalier(p)) {
        const poste = { forme: 'moule', etages: 'pate', glacage: 'glacage', decor: 'decor' }[
          critere
        ];
        expect(p.postes, `palier ${p.numero}`).toContain(poste);
      }
    }
  });

  it('en donne deux au premier service et quatre au dernier', () => {
    expect(criteresDuPalier(palier(1))).toEqual(['forme', 'etages']);
    expect(criteresDuPalier(palier(10))).toEqual(['forme', 'etages', 'glacage', 'decor']);
  });
});

describe('REPERES', () => {
  it('décrivent les cinq postes, une fois chacun', () => {
    expect(REPERES).toHaveLength(5);
    expect(REPERES.map((r) => r.poste)).toEqual([...POSTES]);
  });

  it('sont rangés dans l’ordre du tapis', () => {
    const positions = REPERES.map((r) => r.position);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('tiennent tous entre l’entrée et la vitrine', () => {
    for (const r of REPERES) {
      const z = zoneDuPoste(r.poste);
      expect(z.debut, r.poste).toBeGreaterThanOrEqual(0);
      expect(z.fin, r.poste).toBeLessThanOrEqual(1);
    }
  });

  it('ne font se chevaucher aucune zone, réglages compris', () => {
    for (let i = 1; i < REPERES.length; i += 1) {
      const avant = zoneDuPoste((REPERES[i - 1] as { poste: Poste }).poste);
      const apres = zoneDuPoste((REPERES[i] as { poste: Poste }).poste);
      expect(avant.fin, `${i}`).toBeLessThanOrEqual(apres.debut);
    }
  });

  it('ouvrent la zone du moule dès l’entrée du tapis : il y a une fenêtre', () => {
    const z = zoneDuPoste('moule');
    expect(z.debut).toBe(0);
    expect(z.fin).toBeGreaterThan(0.05);
  });

  it('donnent au four la plus large zone : on y vise un instant', () => {
    const four = repereDe('four');
    for (const r of REPERES) {
      if (r.poste !== 'four') expect(four.rayon).toBeGreaterThanOrEqual(r.rayon);
    }
  });

  it('donnent une aide à chaque poste', () => {
    for (const r of REPERES) {
      expect(r.aide.length, r.poste).toBeGreaterThan(20);
      expect(r.court.length, r.poste).toBeLessThanOrEqual(8);
    }
  });
});

describe('zoneDuPoste', () => {
  it('rend l’approche pour un réglage : la zone se ferme là où il prélève', () => {
    expect(zoneDuPoste('glacage')).toEqual({ debut: 0.7, fin: 0.8 });
  });

  it('rend une zone symétrique pour une action', () => {
    const z = zoneDuPoste('pate');
    expect(z.debut).toBeCloseTo(0.21, 6);
    expect(z.fin).toBeCloseTo(0.39, 6);
  });

  it('s’accorde avec dansLaZone sur toute la longueur du tapis', () => {
    for (const r of REPERES) {
      const z = zoneDuPoste(r.poste);
      for (let x = 0; x <= 1; x += 0.005) {
        expect(dansLaZone(r.poste, x), `${r.poste} @ ${x.toFixed(3)}`).toBe(
          x >= z.debut - 1e-9 && x <= z.fin + 1e-9,
        );
      }
    }
  });
});

describe('avancementDansLaZone', () => {
  it('mesure l’avancement de zéro à un', () => {
    const z = zoneDuPoste('four');
    expect(avancementDansLaZone('four', z.debut)).toBeCloseTo(0, 6);
    expect(avancementDansLaZone('four', z.fin)).toBeCloseTo(1, 6);
  });

  it('borne au lieu de sortir de l’échelle', () => {
    expect(avancementDansLaZone('four', 0)).toBe(0);
    expect(avancementDansLaZone('four', 1)).toBe(1);
  });

  it('refuse un poste inconnu au lieu de rendre une valeur inventée', () => {
    expect(() => repereDe('garniture' as never)).toThrow();
  });
});
