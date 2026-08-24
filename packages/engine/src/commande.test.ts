import { describe, expect, it } from 'vitest';
import { semer } from './alea';
import { recetteFaisable, tirerCommande, tirerGateau } from './commande';
import { criteresDuPalier } from './criteres';
import { canoniser, memeRecette } from './gateau';
import { PALIERS, palier } from './paliers';
import { RECETTES } from './recettes';

describe('tirerGateau', () => {
  it('ne sort jamais du catalogue de son palier', () => {
    for (const p of PALIERS) {
      const alea = semer(p.numero * 977);
      for (let i = 0; i < 400; i += 1) {
        const g = tirerGateau(alea, p);
        expect(p.formes, `palier ${p.numero} · forme`).toContain(g.forme);
        expect(g.couches.length).toBeGreaterThanOrEqual(p.etagesMin);
        expect(g.couches.length).toBeLessThanOrEqual(p.etagesMax);
        for (const parfum of g.couches) expect(p.parfums).toContain(parfum);
        expect(p.glacages, `palier ${p.numero} · glaçage`).toContain(g.glacage);
        if (g.couches.length >= 2) expect(p.garnitures).toContain(g.garniture);
        if (g.glacage !== 'aucun') expect(p.finitions).toContain(g.finition);
        expect(g.decors.length).toBeLessThanOrEqual(p.decorsMax);
        expect(g.decors.length).toBeGreaterThanOrEqual(p.decorsMin);
        for (const decor of g.decors) expect(p.decors).toContain(decor);
      }
    }
  });

  it('ne demande jamais quelque chose qu’un poste fermé devrait fabriquer', () => {
    for (const p of PALIERS) {
      const ouverts = new Set(p.postes);
      const alea = semer(p.numero * 31);
      for (let i = 0; i < 200; i += 1) {
        const g = tirerGateau(alea, p);
        if (!ouverts.has('glacage')) expect(g.glacage, `palier ${p.numero}`).toBe('aucun');
        if (!ouverts.has('garniture')) expect(g.garniture, `palier ${p.numero}`).toBe('aucune');
        if (!ouverts.has('finition')) expect(g.finition, `palier ${p.numero}`).toBe('lisse');
        if (!ouverts.has('decor')) expect(g.decors, `palier ${p.numero}`).toEqual([]);
      }
    }
  });

  it('demande toujours un gâteau doré : personne ne commande un raté', () => {
    const alea = semer(5);
    for (let i = 0; i < 100; i += 1) {
      expect(tirerGateau(alea, palier(9)).cuisson).toBe('dore');
    }
  });

  it('couvre tout le catalogue d’un palier ouvert, à force de tirer', () => {
    const p = palier(9);
    const alea = semer(1);
    const formes = new Set<string>();
    const glacages = new Set<string>();
    for (let i = 0; i < 3000; i += 1) {
      const g = tirerGateau(alea, p);
      formes.add(g.forme);
      glacages.add(g.glacage);
    }
    expect(formes.size).toBe(p.formes.length);
    expect(glacages.size).toBe(p.glacages.length);
  });
});

describe('recetteFaisable', () => {
  it('écarte toutes les recettes du premier palier, qui n’a ni glaçage ni étages', () => {
    const p = palier(1);
    expect(RECETTES.filter((r) => recetteFaisable(r, p))).toHaveLength(0);
  });

  it('ouvre les douze recettes au dernier palier', () => {
    const p = palier(PALIERS.length);
    const faisables = RECETTES.filter((r) => recetteFaisable(r, p));
    expect(faisables).toHaveLength(RECETTES.length);
  });

  it('n’accepte une recette que si son gâteau est dans le catalogue du palier', () => {
    for (const p of PALIERS) {
      for (const r of RECETTES) {
        if (!recetteFaisable(r, p)) continue;
        expect(p.formes, `${r.nom} au palier ${p.numero}`).toContain(r.gateau.forme);
        for (const parfum of r.gateau.couches) expect(p.parfums).toContain(parfum);
        for (const decor of r.gateau.decors) expect(p.decors).toContain(decor);
      }
    }
  });
});

describe('tirerCommande', () => {
  it('porte les critères de son palier', () => {
    for (const p of PALIERS) {
      const c = tirerCommande(semer(p.numero), p, 1);
      expect(c.criteres).toEqual(criteresDuPalier(p));
    }
  });

  it('donne un client à chaque commande', () => {
    const c = tirerCommande(semer(3), palier(6), 42);
    expect(c.client.nom.length).toBeGreaterThan(1);
    expect(c.id).toBe(42);
  });

  it('évite de redemander exactement le gâteau précédent', () => {
    const p = palier(9);
    let repetitions = 0;
    let precedente = tirerCommande(semer(1), p, 1).gateau;
    for (let i = 2; i < 500; i += 1) {
      const c = tirerCommande(semer(i), p, i, precedente);
      if (memeRecette(c.gateau, precedente)) repetitions += 1;
      precedente = c.gateau;
    }
    expect(repetitions).toBe(0);
  });

  it('sert parfois une recette de la maison, et la nomme', () => {
    const p = palier(PALIERS.length);
    let signatures = 0;
    for (let i = 0; i < 400; i += 1) {
      const c = tirerCommande(semer(i * 7919), p, i);
      if (c.recette) {
        signatures += 1;
        expect(canoniser(c.recette.gateau)).toEqual(c.gateau);
      }
    }
    expect(signatures).toBeGreaterThan(20);
    expect(signatures).toBeLessThan(200);
  });

  it('rejoue la même commande pour la même graine', () => {
    const p = palier(7);
    expect(tirerCommande(semer(4242), p, 1)).toEqual(tirerCommande(semer(4242), p, 1));
  });
});
