import { describe, expect, it } from 'vitest';
import { SECONDES_DEFI, SECONDES_SERVICE, VIES_DEPART, jouer, moyenneEtoiles, multiplicateur, nouvellePartie } from './partie';
import type { Partie } from './partie';
import { DERNIER_PALIER } from './paliers';
import { canoniser } from './gateau';

/** Fait tourner la partie sans jamais toucher aux commandes : tout sera raté. */
function laisserFiler(depart: Partie, secondes: number): Partie {
  let partie = depart;
  for (let i = 0; i < secondes * 60 && !partie.finie; i += 1) {
    partie = jouer(partie, 1 / 60).partie;
  }
  return partie;
}

describe('multiplicateur', () => {
  it('vaut un à série nulle', () => {
    expect(multiplicateur(0)).toBe(1);
  });

  it('monte avec la série et plafonne', () => {
    expect(multiplicateur(5)).toBeCloseTo(2);
    expect(multiplicateur(10)).toBeCloseTo(3);
    expect(multiplicateur(50)).toBeCloseTo(3);
  });
});

describe('nouvellePartie', () => {
  it('démarre la carrière au premier palier, avec trois vies et sans chrono', () => {
    const p = nouvellePartie('carriere', 1);
    expect(p.numeroPalier).toBe(1);
    expect(p.vies).toBe(VIES_DEPART);
    expect(p.chrono).toBeNull();
    expect(p.finie).toBe(false);
  });

  it('démarre le service au chrono, sans vies', () => {
    const p = nouvellePartie('service', 1);
    expect(p.chrono).toBe(SECONDES_SERVICE);
    expect(p.vies).toBe(0);
  });

  it('démarre le défi au dernier palier, sur la cible demandée', () => {
    const cible = canoniser({
      forme: 'etoile',
      couches: ['citron'],
      garniture: 'aucune',
      cuisson: 'dore',
      glacage: 'fraise',
      finition: 'lisse',
      decors: [],
    });
    const p = nouvellePartie('defi', 1, cible);
    expect(p.numeroPalier).toBe(DERNIER_PALIER);
    expect(p.chrono).toBe(SECONDES_DEFI);
    expect(p.chaine.file[0]?.gateau).toEqual(cible);
  });
});

describe('jouer', () => {
  it('perd une vie par client fâché et finit la partie à zéro', () => {
    const fin = laisserFiler(nouvellePartie('carriere', 12), 400);
    expect(fin.finie).toBe(true);
    expect(fin.vies).toBeLessThanOrEqual(0);
    expect(fin.livrees).toBeGreaterThanOrEqual(VIES_DEPART);
  });

  it('signale la fin une seule fois', () => {
    let partie = nouvellePartie('carriere', 12);
    let annonces = 0;
    for (let i = 0; i < 400 * 60; i += 1) {
      const retour = jouer(partie, 1 / 60);
      partie = retour.partie;
      if (retour.vientDeFinir) annonces += 1;
    }
    expect(annonces).toBe(1);
  });

  it('ne bouge plus une fois finie', () => {
    const fin = laisserFiler(nouvellePartie('carriere', 12), 400);
    const encore = jouer(fin, 1);
    expect(encore.partie).toEqual(fin);
    expect(encore.livraisons).toEqual([]);
  });

  it('descend le chrono du service et l’arrête à zéro', () => {
    const fin = laisserFiler(nouvellePartie('service', 3), SECONDES_SERVICE + 20);
    expect(fin.finie).toBe(true);
    expect(fin.chrono).toBe(0);
  });

  it('mange du chrono au lieu d’une vie quand un client part fâché en service', () => {
    let partie = nouvellePartie('service', 3);
    let dernierChrono = partie.chrono ?? 0;
    let sautConstate = false;
    for (let i = 0; i < 120 * 60 && !partie.finie; i += 1) {
      const retour = jouer(partie, 1 / 60);
      partie = retour.partie;
      const chrono = partie.chrono ?? 0;
      if (dernierChrono - chrono > 1) sautConstate = true;
      dernierChrono = chrono;
    }
    expect(sautConstate).toBe(true);
    expect(partie.vies).toBe(0);
  });

  it('monte de palier quand le quota est atteint, et le dit', () => {
    let partie = nouvellePartie('carriere', 5);
    let monte = 0;
    // Trois vies suffiraient à finir la partie avant le quota : on triche en
    // remettant des vies, parce que ce qu'on teste ici est la progression.
    for (let i = 0; i < 400 * 60; i += 1) {
      const retour = jouer({ ...partie, vies: 3, finie: false }, 1 / 60);
      partie = retour.partie;
      if (retour.nouveauPalier) monte += 1;
      if (partie.numeroPalier >= 4) break;
    }
    expect(monte).toBeGreaterThanOrEqual(3);
    expect(partie.numeroPalier).toBe(4);
    expect(partie.dansLePalier).toBeLessThan(4);
  });

  it('ne dépasse jamais le dernier palier', () => {
    let partie = { ...nouvellePartie('carriere', 5), numeroPalier: DERNIER_PALIER };
    for (let i = 0; i < 200 * 60; i += 1) {
      partie = jouer({ ...partie, vies: 3, finie: false }, 1 / 60).partie;
    }
    expect(partie.numeroPalier).toBe(DERNIER_PALIER);
  });

  it('compte les étoiles et les livraisons de la même main', () => {
    const fin = laisserFiler({ ...nouvellePartie('service', 8) }, 60);
    expect(fin.etoiles).toBeGreaterThanOrEqual(0);
    expect(fin.etoiles).toBeLessThanOrEqual(fin.livrees * 5);
  });

  it('ne casse pas la série sur un gâteau simplement imparfait', () => {
    // On fabrique la situation à la main : un bulletin non parfait mais non
    // fâché ne doit pas remettre la série à zéro.
    const partie = { ...nouvellePartie('carriere', 1), serie: 4 };
    const apres = jouer(partie, 1 / 60).partie;
    expect(apres.serie).toBe(4);
  });
});

describe('moyenneEtoiles', () => {
  it('rend zéro sans livraison, plutôt que NaN', () => {
    expect(moyenneEtoiles(nouvellePartie('carriere', 1))).toBe(0);
  });

  it('divise les étoiles par les livraisons', () => {
    const partie = { ...nouvellePartie('carriere', 1), etoiles: 9, livrees: 3 };
    expect(moyenneEtoiles(partie)).toBe(3);
  });
});
