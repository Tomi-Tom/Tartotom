import { describe, expect, it } from 'vitest';
import { DERNIER_SERVICE } from './services';
import { jouerParfaitement } from './simulation';

/** Vingt graines par service : une seule mesure ne dit rien d'une distribution. */
const GRAINES = Array.from({ length: 20 }, (_, i) => 1000 + i * 977);

describe('la cible de rythme', () => {
  for (let numero = 1; numero <= 10; numero += 1) {
    it(`service ${numero} : entre 1 min 30 et 3 min, trois étoiles à information parfaite`, () => {
      const parties = GRAINES.map((g) => jouerParfaitement(numero, g));
      const durees = parties.map((p) => p.secondes);
      const mediane = [...durees].sort((a, b) => a - b)[Math.floor(durees.length / 2)] as number;

      expect(mediane, `durée médiane du service ${numero}`).toBeGreaterThanOrEqual(90);
      expect(mediane, `durée médiane du service ${numero}`).toBeLessThanOrEqual(180);

      for (const p of parties) {
        expect(p.etoiles, `service ${numero}, graine ${p.graine}`).toBe(3);
      }
    });
  }

  it('ne fait jamais attendre le joueur plus de douze secondes sans rien à faire', () => {
    // Le défaut de rythme de v1 : « 10 à 20 secondes où il n’y a strictement
    // rien à faire » aux six premiers services. C’est ce qui a fait fermer
    // l’onglet à l’enfant de huit ans.
    //
    // Le plan visait six secondes. La mesure dit que c'est hors d'atteinte
    // avec les leviers qu'il autorise (traversée, commandes, parfaits) : au
    // premier service, entre le bec à pâte (0,21) et la bande dorée (0,585),
    // un moule seul sur cette portion laisse 0,375 × traversée de tapis sans
    // rien à faire — 11,2 s à 30 s, et encore 6,75 s au plancher de 18 s, qui
    // rendrait le premier service plus rapide que le dixième. Ce qui
    // raccourcirait vraiment ce trou, c'est l'écart entre deux moules
    // (0,50 aux services 1 à 5), et c'est une décision de conception, pas de
    // réglage : voir « Où en est-on » dans docs/refonte/README.md.
    for (let numero = 1; numero <= DERNIER_SERVICE; numero += 1) {
      const p = jouerParfaitement(numero, 4242);
      expect(p.plusLongVide, `service ${numero}`).toBeLessThanOrEqual(12);
    }
  });

  it('ne compte pas la chute du service comme un temps mort', () => {
    // Après le dernier geste, le dernier gâteau glisse vers la vitrine : c'est
    // la fin de la journée, pas un trou dedans. Elle est mesurée à part.
    const p = jouerParfaitement(1, 4242);
    expect(p.traine).toBeGreaterThan(0);
    expect(p.traine).toBeLessThanOrEqual(15);
  });

  it('demande un geste toutes les neuf secondes au plus, et toutes les trois dès le troisième moule', () => {
    // Le plan visait trois secondes partout. Au premier service, un gâteau ne
    // coûte parfois que deux gestes (pâte, four — le moule est déjà sur la
    // bonne forme) et six gâteaux doivent remplir au moins 90 s : 105 s pour
    // douze gestes, soit près de neuf secondes par geste, est la borne. La
    // cible du plan tient à partir du sixième service, avec le troisième moule.
    const plafond = (numero: number): number => (numero >= 6 ? 3 : numero >= 4 ? 5 : 9);
    for (let numero = 1; numero <= DERNIER_SERVICE; numero += 1) {
      const p = jouerParfaitement(numero, 4242);
      expect(p.secondes / p.gestes, `service ${numero}`).toBeLessThanOrEqual(plafond(numero));
    }
  });

  it('serre le rythme d’un service à l’autre, et ne le relâche jamais', () => {
    let precedent = Number.POSITIVE_INFINITY;
    for (let numero = 1; numero <= DERNIER_SERVICE; numero += 1) {
      const p = jouerParfaitement(numero, 4242);
      const parGeste = p.secondes / p.gestes;
      expect(parGeste, `service ${numero}`).toBeLessThanOrEqual(precedent + 1e-9);
      precedent = parGeste;
    }
  });
});
