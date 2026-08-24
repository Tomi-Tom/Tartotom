import { describe, expect, it } from 'vitest';
import { canoniser, coder } from '@tartopom/engine';
import type { Gateau } from '@tartopom/engine';
import { depuisAdresse, versAdresse } from './ecrans';

const gateau: Gateau = canoniser({
  forme: 'fleur',
  couches: ['citron', 'myrtille'],
  garniture: 'creme',
  cuisson: 'dore',
  glacage: 'pistache',
  finition: 'ondule',
  decors: ['perles', 'bougie'],
});

describe('versAdresse', () => {
  it('écrit chaque écran', () => {
    expect(versAdresse({ nom: 'accueil' })).toBe('#/');
    expect(versAdresse({ nom: 'carnet' })).toBe('#/carnet');
    expect(versAdresse({ nom: 'regles' })).toBe('#/regles');
    expect(versAdresse({ nom: 'atelier' })).toBe('#/atelier');
    expect(versAdresse({ nom: 'jeu', mode: 'carriere' })).toBe('#/carriere');
    expect(versAdresse({ nom: 'jeu', mode: 'service' })).toBe('#/service');
  });

  it('porte le gâteau dans l’adresse d’un défi', () => {
    expect(versAdresse({ nom: 'jeu', mode: 'defi', cible: gateau })).toBe(`#/defi/${coder(gateau)}`);
  });

  it('ramène un défi sans cible à quelque chose de lisible plutôt qu’à une adresse cassée', () => {
    expect(versAdresse({ nom: 'jeu', mode: 'defi' })).toBe('#/defi');
  });
});

describe('depuisAdresse', () => {
  it('fait l’aller-retour sur tous les écrans simples', () => {
    for (const ecran of [
      { nom: 'accueil' },
      { nom: 'carnet' },
      { nom: 'regles' },
      { nom: 'atelier' },
      { nom: 'jeu', mode: 'carriere' },
      { nom: 'jeu', mode: 'service' },
    ] as const) {
      expect(depuisAdresse(versAdresse(ecran))).toEqual(ecran);
    }
  });

  it('fait l’aller-retour sur un défi, gâteau compris', () => {
    const relu = depuisAdresse(versAdresse({ nom: 'jeu', mode: 'defi', cible: gateau }));
    expect(relu).toEqual({ nom: 'jeu', mode: 'defi', cible: gateau });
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

  it('ignore ce qui traîne derrière une adresse valide plutôt que de tout jeter', () => {
    // Un lien recopié à la main gagne parfois une queue ; renvoyer le joueur à
    // l'accueil pour cela serait sévère, et il a demandé la carrière.
    expect(depuisAdresse('#/carriere/trop/de/morceaux').nom).toBe('jeu');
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
});
