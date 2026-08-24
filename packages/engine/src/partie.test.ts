import { describe, expect, it } from 'vitest';
import {
  SECONDES_DEFI,
  SECONDES_NUIT,
  VIES_DEPART,
  bilanDe,
  jeter,
  jouer,
  moyenneEtoiles,
  multiplicateur,
  nouvellePartie,
  objectifsDe,
  resteAServir,
} from './partie';
import type { Partie } from './partie';
import { DERNIER_PALIER } from './paliers';
import { DERNIER_SERVICE, service } from './services';
import { canoniser } from './gateau';
import { SEUIL_POUBELLE } from './chaine';

/** Fait tourner la partie sans jamais toucher aux commandes : tout sera raté. */
function laisserFiler(depart: Partie, secondes: number): Partie {
  let partie = depart;
  for (let i = 0; i < secondes * 60 && !partie.finie; i += 1) {
    partie = jouer(partie, 1 / 60).partie;
  }
  return partie;
}

/** Fait tourner en remettant des vies : sert à observer une journée entière. */
function tenirLaJournee(depart: Partie, secondes = 900): Partie {
  let partie = depart;
  for (let i = 0; i < secondes * 60 && !partie.finie; i += 1) {
    partie = jouer({ ...partie, vies: VIES_DEPART }, 1 / 60).partie;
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
  it('ouvre le service demandé, avec son nombre de clients et sans chrono', () => {
    const p = nouvellePartie('service', 1, { numeroService: 4 });
    expect(p.numeroPalier).toBe(4);
    expect(p.service?.commandes).toBe(service(4).commandes);
    expect(p.chaine.aServir).toBe(service(4).commandes);
    expect(p.chrono).toBeNull();
    expect(p.vies).toBe(VIES_DEPART);
  });

  it('borne le numéro de service au catalogue', () => {
    expect(nouvellePartie('service', 1, { numeroService: 99 }).numeroPalier).toBe(DERNIER_SERVICE);
    expect(nouvellePartie('service', 1, { numeroService: 0 }).numeroPalier).toBe(1);
  });

  it('ouvre la nuit blanche au chrono, au premier palier, sans limite de commandes', () => {
    const p = nouvellePartie('nuit', 1);
    expect(p.chrono).toBe(SECONDES_NUIT);
    expect(p.numeroPalier).toBe(1);
    expect(p.chaine.aServir).toBeNull();
  });

  it('ouvre le défi au dernier palier, sur la cible demandée', () => {
    const cible = canoniser({
      forme: 'etoile',
      couches: ['citron'],
      garniture: 'aucune',
      cuisson: 'dore',
      glacage: 'fraise',
      finition: 'lisse',
      decors: [],
    });
    const p = nouvellePartie('defi', 1, { cible });
    expect(p.numeroPalier).toBe(DERNIER_PALIER);
    expect(p.chrono).toBe(SECONDES_DEFI);
    expect(p.chaine.file[0]?.gateau).toEqual(cible);
  });
});

describe('le service', () => {
  it('se termine tout seul quand la journée est servie', () => {
    const fin = tenirLaJournee(nouvellePartie('service', 3, { numeroService: 1 }));
    expect(fin.finie).toBe(true);
    expect(fin.reussie).toBe(true);
    expect(fin.livrees).toBe(service(1).commandes);
  });

  it('s’arrête aussi quand on perd trois clients, et ne compte pas comme réussi', () => {
    const fin = laisserFiler(nouvellePartie('service', 3, { numeroService: 1 }), 900);
    expect(fin.finie).toBe(true);
    expect(fin.reussie).toBe(false);
    expect(fin.vies).toBeLessThanOrEqual(0);
  });

  it('ne fait pas entrer un moule de plus que la journée n’en compte', () => {
    let partie = nouvellePartie('service', 5, { numeroService: 2 });
    let maxEmises = 0;
    for (let i = 0; i < 900 * 60 && !partie.finie; i += 1) {
      partie = jouer({ ...partie, vies: VIES_DEPART }, 1 / 60).partie;
      maxEmises = Math.max(maxEmises, partie.chaine.emises);
    }
    expect(maxEmises).toBe(service(2).commandes);
  });

  it('décompte les clients restants', () => {
    const p = nouvellePartie('service', 1, { numeroService: 1 });
    expect(resteAServir(p)).toBe(service(1).commandes);
    expect(resteAServir({ ...p, livrees: 3 })).toBe(service(1).commandes - 3);
    expect(resteAServir({ ...p, livrees: 999 })).toBe(0);
  });

  it('ne dit plus rien à décompter hors du mode Service', () => {
    expect(resteAServir(nouvellePartie('nuit', 1))).toBe(0);
  });

  it('signale la fin une seule fois', () => {
    let partie = nouvellePartie('service', 3, { numeroService: 1 });
    let annonces = 0;
    for (let i = 0; i < 900 * 60; i += 1) {
      const retour = jouer({ ...partie, vies: VIES_DEPART }, 1 / 60);
      partie = retour.partie;
      if (retour.vientDeFinir) annonces += 1;
      if (partie.finie) break;
    }
    // Un tour de plus une fois finie : il ne doit rien réannoncer.
    expect(jouer(partie, 1 / 60).vientDeFinir).toBe(false);
    expect(annonces).toBe(1);
  });

  it('ne bouge plus une fois finie', () => {
    const fin = tenirLaJournee(nouvellePartie('service', 3, { numeroService: 1 }));
    const encore = jouer(fin, 1);
    expect(encore.partie).toEqual(fin);
    expect(encore.livraisons).toEqual([]);
  });

  it('ne change jamais de palier : un service reste à sa difficulté', () => {
    let partie = nouvellePartie('service', 3, { numeroService: 2 });
    for (let i = 0; i < 900 * 60 && !partie.finie; i += 1) {
      const retour = jouer({ ...partie, vies: VIES_DEPART }, 1 / 60);
      partie = retour.partie;
      expect(retour.nouveauPalier).toBeUndefined();
    }
    expect(partie.numeroPalier).toBe(2);
  });
});

describe('les objectifs', () => {
  it('n’accordent aucune étoile à une journée abandonnée en beauté', () => {
    const partie: Partie = {
      ...nouvellePartie('service', 1, { numeroService: 1 }),
      livrees: 3,
      parfaits: 3,
      faches: 0,
      finie: true,
      reussie: false,
    };
    expect(objectifsDe(partie).etoiles).toBe(0);
  });

  it('accordent une étoile pour avoir terminé, quoi qu’il arrive ensuite', () => {
    const s = service(1);
    const partie: Partie = {
      ...nouvellePartie('service', 1, { numeroService: 1 }),
      livrees: s.commandes,
      parfaits: 0,
      faches: 2,
      finie: true,
      reussie: true,
    };
    expect(objectifsDe(partie).etoiles).toBe(1);
  });

  it('en accordent trois quand tout y est', () => {
    const s = service(1);
    const partie: Partie = {
      ...nouvellePartie('service', 1, { numeroService: 1 }),
      livrees: s.commandes,
      parfaits: s.parfaits,
      faches: 0,
      finie: true,
      reussie: true,
    };
    const { objectifs, etoiles } = objectifsDe(partie);
    expect(etoiles).toBe(3);
    expect(objectifs.every((o) => o.atteint)).toBe(true);
  });

  it('n’en rendent aucun hors du mode Service', () => {
    expect(objectifsDe(nouvellePartie('nuit', 1)).objectifs).toEqual([]);
  });

  it('rendent un bilan qui colle à la partie', () => {
    const partie = { ...nouvellePartie('service', 1, { numeroService: 1 }), livrees: 4, jetes: 2 };
    expect(bilanDe(partie).livrees).toBe(4);
    expect(bilanDe(partie).jetes).toBe(2);
  });
});

describe('jeter', () => {
  it('ne fait rien quand rien n’a dépassé le milieu du tapis', () => {
    const partie = nouvellePartie('service', 1, { numeroService: 1 });
    const { partie: apres, jetee } = jeter(partie);
    expect(jetee).toBeUndefined();
    expect(apres).toBe(partie);
  });

  it('retire le gâteau, coûte des points et n’enlève aucune vie', () => {
    let partie = nouvellePartie('service', 7, { numeroService: 1 });
    for (let i = 0; i < 3000; i += 1) {
      partie = jouer(partie, 1 / 60).partie;
      if ((partie.chaine.pieces[0]?.x ?? 0) > SEUIL_POUBELLE + 0.05) break;
    }
    const avant = partie.chaine.pieces.length;
    const { partie: apres, jetee } = jeter({ ...partie, score: 500 });
    expect(jetee).toBeDefined();
    expect(apres.chaine.pieces.length).toBe(avant - 1);
    expect(apres.score).toBe(460);
    expect(apres.vies).toBe(partie.vies);
    expect(apres.jetes).toBe(1);
  });

  it('remet une commande dans la file : la journée compte des clients, pas des moules', () => {
    // L'invariant n'est pas « le compteur ne bouge pas » mais « il faudra quand
    // même servir tout le monde ». On jette une fois, puis on va au bout.
    let partie = nouvellePartie('service', 7, { numeroService: 1 });
    for (let i = 0; i < 3000; i += 1) {
      partie = jouer(partie, 1 / 60).partie;
      if ((partie.chaine.pieces[0]?.x ?? 0) > SEUIL_POUBELLE + 0.05) break;
    }
    partie = jeter(partie).partie;
    expect(partie.jetes).toBe(1);

    for (let i = 0; i < 900 * 60 && !partie.finie; i += 1) {
      partie = jouer({ ...partie, vies: VIES_DEPART }, 1 / 60).partie;
    }
    expect(partie.reussie).toBe(true);
    expect(partie.livrees).toBe(service(1).commandes);
  });

  it('ne descend jamais le score sous zéro', () => {
    let partie = nouvellePartie('service', 7, { numeroService: 1 });
    for (let i = 0; i < 3000; i += 1) {
      partie = jouer(partie, 1 / 60).partie;
      if ((partie.chaine.pieces[0]?.x ?? 0) > SEUIL_POUBELLE + 0.05) break;
    }
    expect(jeter({ ...partie, score: 10 }).partie.score).toBe(0);
  });

  it('ne fait rien sur une partie finie', () => {
    const fin = { ...nouvellePartie('service', 1, { numeroService: 1 }), finie: true };
    expect(jeter(fin).jetee).toBeUndefined();
  });
});

describe('la nuit blanche', () => {
  it('descend le chrono et s’arrête à zéro', () => {
    const fin = laisserFiler(nouvellePartie('nuit', 3), SECONDES_NUIT + 40);
    expect(fin.finie).toBe(true);
    expect(fin.chrono).toBe(0);
  });

  it('mange du chrono en plus d’une vie quand un client part fâché', () => {
    let partie = nouvellePartie('nuit', 3);
    let dernier = partie.chrono ?? 0;
    let saut = false;
    for (let i = 0; i < 200 * 60 && !partie.finie; i += 1) {
      partie = jouer({ ...partie, vies: VIES_DEPART }, 1 / 60).partie;
      const chrono = partie.chrono ?? 0;
      if (dernier - chrono > 1) saut = true;
      dernier = chrono;
    }
    expect(saut).toBe(true);
  });

  it('monte de palier au quota, et le dit', () => {
    let partie = nouvellePartie('nuit', 5);
    let monte = 0;
    for (let i = 0; i < 600 * 60; i += 1) {
      const retour = jouer({ ...partie, vies: VIES_DEPART, chrono: 999 }, 1 / 60);
      partie = retour.partie;
      if (retour.nouveauPalier) monte += 1;
      if (partie.numeroPalier >= 4) break;
    }
    expect(monte).toBeGreaterThanOrEqual(3);
    expect(partie.numeroPalier).toBe(4);
  });

  it('ne dépasse jamais le dernier palier', () => {
    let partie = { ...nouvellePartie('nuit', 5), numeroPalier: DERNIER_PALIER };
    for (let i = 0; i < 200 * 60; i += 1) {
      partie = jouer({ ...partie, vies: VIES_DEPART, chrono: 999 }, 1 / 60).partie;
    }
    expect(partie.numeroPalier).toBe(DERNIER_PALIER);
  });
});

describe('moyenneEtoiles', () => {
  it('rend zéro sans livraison, plutôt que NaN', () => {
    expect(moyenneEtoiles(nouvellePartie('service', 1, { numeroService: 1 }))).toBe(0);
  });

  it('divise les étoiles par les livraisons', () => {
    const partie = { ...nouvellePartie('nuit', 1), etoiles: 9, livrees: 3 };
    expect(moyenneEtoiles(partie)).toBe(3);
  });
});
