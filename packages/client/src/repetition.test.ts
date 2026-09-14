/**
 * La répétition.
 *
 * Elle remplace 1 122 mots d'aide, et c'est pour cela qu'elle se teste comme
 * un moteur : un scénario écrit dans un composant React ne se vérifie qu'à
 * l'œil, et l'on ne regarde pas cinq états de tapis à l'œil deux fois de
 * suite. Ici, c'est une donnée.
 */
import { describe, expect, it } from 'vitest';
import { defourner, verser } from '@tartotom/engine';
import {
  ETAPES,
  avancerRepetition,
  demarrer,
  finie,
} from './repetition';
import { vue } from './vue';

/** L'état de l'étape 2, après avoir versé le parfum donné. */
function apresAvoirVerse(parfum: 'vanille' | 'chocolat') {
  const p = ETAPES[1]!.etat();
  return { ...p, chaine: verser(p.chaine, parfum) };
}

describe('la répétition', () => {
  it('tient en cinq étapes et une trentaine de secondes', () => {
    expect(ETAPES).toHaveLength(5);
    expect(ETAPES.reduce((s, e) => s + e.secondes, 0)).toBeLessThanOrEqual(35);
  });

  it('enseigne dans l’ordre du tapis : le moule, la pâte, le four, puis la règle', () => {
    expect(ETAPES.map((e) => e.poste)).toEqual(['moule', 'pate', 'four', 'moule', null]);
  });

  it('désigne un bouton qui existe vraiment dans la vue de son état', () => {
    // Une flèche qui pointe un bouton absent est pire qu’aucune flèche.
    for (const etape of ETAPES) {
      const v = vue({ partie: etape.etat(), vitrine: [], verdict: null, etroit: false });
      if (!etape.cle) continue;
      const toutes = v.pupitre.flatMap((g) => g.boutons.map((b) => b.cle));
      expect(toutes, etape.titre).toContain(etape.cle);
    }
  });

  it('ne désigne jamais un bouton mort : on doit pouvoir appuyer dessus', () => {
    for (const etape of ETAPES) {
      if (!etape.cle) continue;
      const v = vue({ partie: etape.etat(), vitrine: [], verdict: null, etroit: false });
      const bouton = v.pupitre.flatMap((g) => g.boutons).find((b) => b.cle === etape.cle);
      expect(bouton?.vivant, etape.titre).toBe(true);
    }
  });

  it('accepte le geste juste et refuse tous les autres', () => {
    const etape = ETAPES[1]!;
    expect(etape.reussi(apresAvoirVerse('chocolat'))).toBe(true);
    expect(etape.reussi(apresAvoirVerse('vanille'))).toBe(false);
  });

  it('recommence l’étape ratée au lieu de passer à la suivante', () => {
    let e = demarrer();
    e = avancerRepetition(e, apresAvoirVerse('vanille'));
    expect(e.etape).toBe(0);
    expect(e.essais).toBe(2);
  });

  it('passe à la suivante quand le geste est juste, et remet le compteur', () => {
    let e = demarrer();
    e = avancerRepetition(e, ETAPES[0]!.etat());
    expect(e.etape).toBe(0);
    e = avancerRepetition(e, reussiteDe(0));
    expect(e.etape).toBe(1);
    expect(e.essais).toBe(1);
    expect(finie(e)).toBe(false);
  });

  it('pose le moule de la troisième étape au milieu du doré, et non au pâle', () => {
    // `ZONE_DOREE` est une fraction de la traversée de la **zone du four**, et
    // non une abscisse du tapis : un moule posé à 0,65 du tapis sort pâle, et
    // la consigne se répète sans que rien ne dise au joueur ce qu'il a raté.
    // Le geste désigné doit réussir l'étape du premier coup.
    const p = ETAPES[2]!.etat();
    const apres = { ...p, chaine: defourner(p.chaine) };
    expect(apres.chaine.pieces[0]!.gateau.cuisson).toBe('dore');
    expect(ETAPES[2]!.reussi(apres)).toBe(true);
  });

  it('enseigne la règle du jeu à la quatrième étape, avec deux moules', () => {
    // « Vous n’avez pas glacé ce gâteau-là : vous avez réglé le poste. »
    // C’est la seule chose que la répétition doive vraiment transmettre, et
    // elle ne se transmet qu’avec deux moules sur le tapis.
    expect(ETAPES[3]!.etat().chaine.pieces.length).toBe(2);
    const [premier, second] = ETAPES[3]!.etat().chaine.pieces;
    expect(premier!.commande.gateau.forme).not.toBe(second!.commande.gateau.forme);
  });

  it('se termine sur la cinquième, qui n’a ni poste ni consigne à suivre', () => {
    const derniere = ETAPES[4]!;
    expect(derniere.poste).toBeNull();
    expect(derniere.cle).toBeNull();
    // Et c'est la seule où le tapis avance vraiment.
    expect(derniere.tapisAvance).toBe(true);
    expect(ETAPES.slice(0, 4).every((e) => !e.tapisAvance)).toBe(true);
  });

  it('dit à chaque étape ce qu’il faut faire, en une phrase', () => {
    for (const etape of ETAPES) {
      expect(etape.consigne.length, etape.titre).toBeGreaterThan(10);
      expect(etape.consigne.length, etape.titre).toBeLessThan(160);
    }
  });
});

/** L'état où l'étape `i` est réussie. Le scénario sait le fabriquer lui-même. */
function reussiteDe(i: number) {
  return ETAPES[i]!.exemple();
}
