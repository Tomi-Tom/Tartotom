import { describe, expect, it } from 'vitest';
import { DERNIER_SERVICE, canoniser, coder } from '@tartotom/engine';
import type { Gateau } from '@tartotom/engine';
import type { Ecran } from './ecrans';
import { depuisAdresse, estUnJeu, versAdresse } from './ecrans';

const gateau: Gateau = canoniser({
  forme: 'lune',
  couches: ['abricot', 'framboise'],
  cuisson: 'dore',
  glacage: 'pistache',
  decors: ['perles', 'bougie'],
});

describe('versAdresse', () => {
  it('écrit chaque écran', () => {
    expect(versAdresse({ nom: 'accueil' })).toBe('#/');
    expect(versAdresse({ nom: 'services' })).toBe('#/services');
    expect(versAdresse({ nom: 'service', numero: 4 })).toBe('#/service/4');
    expect(versAdresse({ nom: 'nuit' })).toBe('#/nuit');
    expect(versAdresse({ nom: 'carnet' })).toBe('#/carnet');
    expect(versAdresse({ nom: 'reglages' })).toBe('#/reglages');
    expect(versAdresse({ nom: 'repetition' })).toBe('#/repetition');
    expect(versAdresse({ nom: 'atelier' })).toBe('#/atelier');
  });

  it('porte le gâteau dans l’adresse d’un défi', () => {
    expect(versAdresse({ nom: 'defi', cible: gateau })).toBe(`#/defi/${coder(gateau)}`);
  });
});

describe('depuisAdresse', () => {
  const simples: readonly Ecran[] = [
    { nom: 'accueil' },
    { nom: 'services' },
    { nom: 'nuit' },
    { nom: 'carnet' },
    { nom: 'reglages' },
    { nom: 'repetition' },
    { nom: 'atelier' },
    { nom: 'service', numero: 1 },
    { nom: 'service', numero: DERNIER_SERVICE },
  ];

  it('fait l’aller-retour sur tous les écrans simples', () => {
    for (const ecran of simples) {
      expect(depuisAdresse(versAdresse(ecran)), ecran.nom).toEqual(ecran);
    }
  });

  it('fait l’aller-retour sur un défi, gâteau compris', () => {
    expect(depuisAdresse(versAdresse({ nom: 'defi', cible: gateau }))).toEqual({
      nom: 'defi',
      cible: gateau,
    });
  });

  it('fait l’aller-retour sur un atelier chargé', () => {
    expect(depuisAdresse(versAdresse({ nom: 'atelier', gateau }))).toEqual({ nom: 'atelier', gateau });
  });

  it('accepte l’adresse vide, la barre seule et le dièse seul', () => {
    for (const adresse of ['', '#', '#/', '/']) {
      expect(depuisAdresse(adresse), adresse).toEqual({ nom: 'accueil' });
    }
  });

  it('ramène à l’accueil ce qu’elle ne comprend pas, sans lever', () => {
    for (const adresse of ['#/gaufres', '#/jeu/xyz', '#/1234']) {
      expect(depuisAdresse(adresse).nom, adresse).toBe('accueil');
    }
  });

  it('ne connaît plus les règles : la répétition les remplace', () => {
    // `#/regles` a été partagée, mise en favori, écrite dans un message. Elle
    // ne doit pas mener à un écran blanc : elle retombe à l'accueil, sans bruit
    // et sans redirection visible.
    expect(depuisAdresse('#/regles')).toEqual({ nom: 'accueil' });
  });

  it('renvoie à la carte quand le numéro de service n’existe pas', () => {
    // Plutôt qu'à l'accueil : le joueur voulait jouer, on lui montre où.
    for (const adresse of ['#/service/0', '#/service/99', '#/service/pomme', '#/service']) {
      expect(depuisAdresse(adresse), adresse).toEqual({ nom: 'services' });
    }
  });

  it('refuse un code de défi illisible plutôt que d’ouvrir un défi vide', () => {
    expect(depuisAdresse('#/defi/PASUNCODE')).toEqual({ nom: 'accueil' });
    expect(depuisAdresse('#/defi')).toEqual({ nom: 'accueil' });
  });

  it('ouvre un atelier vierge quand le code de l’atelier est illisible', () => {
    // Contrairement au défi, l'atelier a un sens sans gâteau de départ : on
    // ouvre l'établi plutôt que de renvoyer le joueur à l'accueil.
    expect(depuisAdresse('#/atelier/NIMPORTE')).toEqual({ nom: 'atelier' });
  });

  it('ignore ce qui traîne derrière une adresse valide plutôt que de tout jeter', () => {
    expect(depuisAdresse('#/carnet/trop/de/morceaux').nom).toBe('carnet');
  });
});

describe('estUnJeu', () => {
  it('reconnaît les trois écrans où le tapis tourne', () => {
    expect(estUnJeu({ nom: 'service', numero: 1 })).toBe(true);
    expect(estUnJeu({ nom: 'nuit' })).toBe(true);
    expect(estUnJeu({ nom: 'defi', cible: gateau })).toBe(true);
  });

  it('écarte tous les autres', () => {
    for (const ecran of [
      { nom: 'accueil' },
      { nom: 'services' },
      { nom: 'carnet' },
      { nom: 'atelier' },
      { nom: 'reglages' },
      { nom: 'repetition' },
    ] as const) {
      expect(estUnJeu(ecran), ecran.nom).toBe(false);
    }
  });
});
