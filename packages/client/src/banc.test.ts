import { afterEach, describe, expect, it } from 'vitest';
import { DERNIER_SERVICE, serviceJouable } from '@tartotom/engine';
import { auBanc, brancherLeBanc, carnetSeme, semerDemande } from './banc';

/** jsdom refuse `location.hostname = …` : on remplace l'objet entier. */
function adresse(hote: string, recherche: string, hachage: string) {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { hostname: hote, search: recherche, hash: hachage },
  });
}

afterEach(() => {
  delete window.__tartotom;
});

describe('le banc d’essai', () => {
  it('reste fermé en ligne, même si l’adresse le demande', () => {
    adresse('tartotom.tombp.fr', '?banc=1&semer=1', '#/service/10');
    expect(auBanc()).toBe(false);
    expect(semerDemande()).toBe(false);
  });

  it('reste fermé sur cette machine tant que personne ne le demande', () => {
    adresse('localhost', '', '#/service/1');
    expect(auBanc()).toBe(false);
  });

  it('s’ouvre sur cette machine quand l’adresse le demande', () => {
    adresse('localhost', '?banc=1', '#/service/1');
    expect(auBanc()).toBe(true);
    expect(semerDemande()).toBe(false);
  });

  it('lit le paramètre derrière le dièse aussi bien que devant', () => {
    // `vite preview` sert la même page dans les deux cas, et l'automate écrit
    // l'une ou l'autre forme selon qu'il ajoute un écran ou une option.
    adresse('127.0.0.1', '', '#/service/10?banc=1&semer=1');
    expect(auBanc()).toBe(true);
    expect(semerDemande()).toBe(true);
  });

  it('ne sème que si le banc est ouvert', () => {
    adresse('tartotom.tombp.fr', '?semer=1', '#/service/10');
    expect(semerDemande()).toBe(false);
  });

  it('sème un carnet qui ouvre le dernier service, et la nuit avec', () => {
    // La leçon de `GAMES.md` : un service tardif verrouillé redirige vers la
    // carte, et l'audit mesure alors douze boutons de menu en croyant en
    // mesurer vingt-trois.
    const c = carnetSeme();
    expect(serviceJouable(c, DERNIER_SERVICE)).toBe(true);
    expect(c.appris).toContain('repetition');
  });

  it('publie le banc, et le retire quand on le débranche', () => {
    adresse('localhost', '?banc=1', '#/');
    const faux = { partie: () => null, vue: () => null, geste: () => null, pause: () => false };
    const debrancher = brancherLeBanc(faux as never);
    expect(window.__tartotom).toBe(faux);
    debrancher();
    expect(window.__tartotom).toBeUndefined();
  });
});
