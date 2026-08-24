import { describe, expect, it } from 'vitest';
import type { Commande } from './commande';
import type { Gateau } from './gateau';
import { ETOILES_MAX, libelleCritere, noter, resume } from './note';

const demande: Gateau = {
  forme: 'coeur',
  couches: ['fraise', 'chocolat'],
  garniture: 'ganache',
  cuisson: 'dore',
  glacage: 'fraise',
  finition: 'lisse',
  decors: ['cerise'],
};

const commande: Commande = {
  id: 1,
  gateau: demande,
  client: { nom: 'Alix', graine: 1, humeur: 0 },
  criteres: ['forme', 'etages', 'garniture', 'glacage', 'finition', 'decor'],
};

describe('noter', () => {
  it('donne cinq étoiles à un gâteau exact et doré', () => {
    const b = noter(commande, demande);
    expect(b.parfait).toBe(true);
    expect(b.etoiles).toBe(ETOILES_MAX);
    expect(b.justes).toBe(b.total);
    expect(b.fache).toBe(false);
  });

  it('refuse la cinquième étoile à un gâteau exact mais mal cuit', () => {
    const b = noter(commande, { ...demande, cuisson: 'pale' });
    expect(b.parfait).toBe(false);
    expect(b.etoiles).toBeLessThanOrEqual(4);
    expect(b.justes).toBe(b.total);
  });

  it('ne donne aucun demi-point de proximité : une couleur voisine est fausse', () => {
    const voisin = noter(commande, { ...demande, glacage: 'myrtille' });
    const lointain = noter(commande, { ...demande, glacage: 'chocolat' });
    expect(voisin.points).toBe(lointain.points);
  });

  it('fâche le client quand presque tout est faux', () => {
    const rate: Gateau = {
      forme: 'carre',
      couches: ['vanille'],
      garniture: 'aucune',
      cuisson: 'brule',
      glacage: 'aucun',
      finition: 'lisse',
      decors: [],
    };
    const b = noter(commande, rate);
    expect(b.fache).toBe(true);
    expect(b.etoiles).toBeLessThanOrEqual(1);
  });

  it('ne juge que les critères que la commande porte', () => {
    const courte: Commande = { ...commande, criteres: ['forme'] };
    const b = noter(courte, { ...demande, glacage: 'citron', decors: [] });
    expect(b.total).toBe(1);
    expect(b.justes).toBe(1);
    expect(b.parfait).toBe(true);
  });

  it('rapporte plus pour un gâteau riche que pour un gâteau simple, à conformité égale', () => {
    const simple: Gateau = {
      forme: 'rond',
      couches: ['vanille'],
      garniture: 'aucune',
      cuisson: 'dore',
      glacage: 'aucun',
      finition: 'lisse',
      decors: [],
    };
    const commandeSimple: Commande = { ...commande, gateau: simple, criteres: ['forme', 'etages'] };
    expect(noter(commande, demande).points).toBeGreaterThan(
      noter(commandeSimple, simple).points,
    );
  });

  it('donne zéro point à un moule vide sur tous les critères', () => {
    const vide: Gateau = {
      forme: 'rond',
      couches: [],
      garniture: 'aucune',
      cuisson: 'cru',
      glacage: 'aucun',
      finition: 'lisse',
      decors: [],
    };
    const b = noter({ ...commande, criteres: ['etages', 'glacage', 'decor'] }, vide);
    expect(b.justes).toBe(0);
    expect(b.points).toBe(0);
    expect(b.etoiles).toBe(0);
  });

  it('signale l’écart avec les deux valeurs, pas seulement « faux »', () => {
    const b = noter(commande, { ...demande, forme: 'etoile' });
    const ecart = b.ecarts.find((e) => e.critere === 'forme');
    expect(ecart?.juste).toBe(false);
    expect(ecart?.attendu).toBe('cœur');
    expect(ecart?.obtenu).toBe('étoile');
  });

  it('ne reproche pas une finition sur un gâteau commandé sans glaçage', () => {
    const sansGlacage: Gateau = { ...demande, glacage: 'aucun', finition: 'gouttes' };
    const c: Commande = { ...commande, gateau: sansGlacage };
    const b = noter(c, { ...sansGlacage, finition: 'ondule' });
    expect(b.parfait).toBe(true);
  });
});

describe('libelleCritere', () => {
  it('détaille les étages avec leurs parfums', () => {
    expect(libelleCritere('etages', demande)).toContain('deux étages');
    expect(libelleCritere('etages', demande)).toContain('fraise');
  });

  it('dit « sans objet » pour une finition sans glaçage', () => {
    expect(libelleCritere('finition', { ...demande, glacage: 'aucun' })).toBe('sans objet');
  });

  it('dit « aucun » plutôt que de rendre une liste vide', () => {
    expect(libelleCritere('decor', { ...demande, decors: [] })).toBe('aucun');
  });
});

describe('resume', () => {
  it('se félicite d’un parfait en une phrase', () => {
    expect(resume(noter(commande, demande))).toContain('Parfait');
  });

  it('nomme ce qui cloche, et rien d’autre', () => {
    const texte = resume(noter(commande, { ...demande, glacage: 'citron' })).toLowerCase();
    expect(texte).toContain('glaçage');
    expect(texte).toContain('citron');
    expect(texte).not.toContain('forme');
  });

  it('mentionne la cuisson quand elle est le seul défaut', () => {
    const texte = resume(noter(commande, { ...demande, cuisson: 'brule' })).toLowerCase();
    expect(texte).toContain('cuisson : trop cuit');
  });

  it('commence par une majuscule', () => {
    expect(resume(noter(commande, { ...demande, forme: 'rond' }))[0]).toMatch(/[A-ZÉ]/);
  });
});
