/**
 * La feuille de style, tenue par des assertions.
 *
 * Une feuille ne se teste pas au pixel, mais elle se teste sur ce qui a
 * réellement coûté : les sous-ensembles de police qu'on charge sans les lire,
 * les accents posés sur le mauvais fond, et les trois ou quatre règles
 * d'accessibilité qu'on croit écrites et qui ne le sont pas.
 */
import { describe, expect, it } from 'vitest';
import { contraste } from '@tartotom/engine';
// Le plan lisait la feuille avec `node:fs` ; le dépôt la lit avec `?raw`
// depuis trois autres tests, et n'a pas `@types/node`. Même texte, une
// dépendance de moins.
import CSS from './app.css?raw';

describe('la feuille de style', () => {
  it('n’importe que des sous-ensembles latin : latin-ext ne sert à rien en français', () => {
    expect(CSS).not.toMatch(/latin-ext/);
  });

  it('n’emploie jamais le laiton du meuble sur un fond de crème', () => {
    // P1 de l’audit : `.etoile--acquise` et `.etoiles-petites` peignaient les
    // étoiles — seul signal de progression — à 2,06:1, alors que
    // palette.test.ts affirme en test que ce couple est sous 3:1.
    const surCreme = [...CSS.matchAll(/\.(etoile--acquise|etoiles-petites|carte-ligne)[^}]*\}/g)];
    expect(surCreme.length).toBeGreaterThan(0);
    for (const bloc of surCreme) expect(bloc[0]).not.toMatch(/var\(--laiton\)/);
  });

  it('tient les contrastes qu’elle déclare', () => {
    expect(contraste('#7A5F12', '#F7EEDC')).toBeGreaterThanOrEqual(4.5);
    expect(contraste('#C9A227', '#241C18')).toBeGreaterThanOrEqual(4.5);
    expect(contraste('#3C6E8F', '#F7EEDC')).toBeGreaterThanOrEqual(4.5);
  });

  it('déclare les quatre couleurs du service du dimanche matin', () => {
    for (const valeur of ['#241c18', '#f7eedc', '#c9a227', '#7a5f12', '#3c6e8f', '#f04a2a']) {
      expect(CSS.toLowerCase()).toContain(valeur);
    }
  });

  it('déclare un anneau de focus maison, et pas celui du navigateur', () => {
    expect(CSS).toMatch(/:focus-visible/);
    expect(CSS).toMatch(/outline:\s*2px solid var\(--laiton/);
  });

  it('pose touch-action: manipulation sur la racine, pas sur un seul élément', () => {
    expect(CSS).toMatch(/body,\s*#racine\s*\{[^}]*touch-action:\s*manipulation/);
  });

  it('donne aux plaques une police de plaque, et au corps une grotesque', () => {
    // Les libellés de poste sont des plaques émaillées : une boutique n'écrit
    // pas ses enseignes en grotesque.
    expect(CSS).toMatch(/--plaque:\s*'Fraunces Variable'/);
    expect(CSS).not.toMatch(/work-sans|Work Sans/);
  });
});
