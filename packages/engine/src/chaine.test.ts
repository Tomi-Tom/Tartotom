import { describe, expect, it } from 'vitest';
import {
  PREAVIS,
  avancer,
  basculerDecor,
  changerDePalier,
  cuissonDe,
  defourner,
  nouvelleChaine,
  pieceAuPoste,
  regler,
  verser,
} from './chaine';
import type { Chaine, Livraison } from './chaine';
import { canoniser } from './gateau';
import type { Gateau } from './gateau';
import { palier } from './paliers';
import { repereDe } from './postes';
import type { Poste } from './postes';

/** Fait tourner le tapis jusqu'à ce que `condition` soit vraie, ou renonce. */
function jusquA(
  depart: Chaine,
  condition: (c: Chaine) => boolean,
  limite = 6000,
): { chaine: Chaine; livraisons: Livraison[] } {
  let chaine = depart;
  const livraisons: Livraison[] = [];
  for (let i = 0; i < limite && !condition(chaine); i += 1) {
    const pas = avancer(chaine, 1 / 60);
    chaine = pas.chaine;
    livraisons.push(...pas.livraisons);
  }
  return { chaine, livraisons };
}

/** Amène la première pièce au cœur de la zone d'un poste. */
function amenerAu(depart: Chaine, poste: Poste): Chaine {
  const cible = repereDe(poste).position;
  return jusquA(depart, (c) => (c.pieces[0]?.x ?? 0) >= cible).chaine;
}

describe('nouvelleChaine', () => {
  it('remplit tout de suite le préavis de commandes', () => {
    const c = nouvelleChaine(1, 7);
    expect(c.file).toHaveLength(PREAVIS);
    expect(c.pieces).toHaveLength(0);
    expect(c.temps).toBe(0);
  });

  it('donne des commandes distinctes, pas trois fois la même', () => {
    const c = nouvelleChaine(9, 12345);
    const ids = new Set(c.file.map((cmd) => cmd.id));
    expect(ids.size).toBe(PREAVIS);
  });

  it('rejoue exactement la même chaîne pour la même graine', () => {
    expect(nouvelleChaine(5, 999)).toEqual(nouvelleChaine(5, 999));
  });

  it('règle les molettes sur des valeurs que le palier connaît', () => {
    const c = nouvelleChaine(1, 1);
    expect(palier(1).formes).toContain(c.reglages.moule);
    expect(palier(1).glacages).toContain(c.reglages.glacage);
  });
});

describe('avancer', () => {
  it('fait entrer un moule et lui donne la forme affichée sur la molette', () => {
    const depart = regler(nouvelleChaine(1, 3), 'moule', 'coeur');
    const { chaine } = jusquA(depart, (c) => c.pieces.length > 0);
    expect(chaine.pieces[0]?.gateau.forme).toBe('coeur');
  });

  it('en fait entrer trois au dernier palier', () => {
    const { chaine } = jusquA(nouvelleChaine(10, 3), (c) => c.pieces.length >= 3);
    expect(chaine.pieces).toHaveLength(3);
  });

  it('ne saute jamais un poste, même avec un pas d’une seconde entière', () => {
    // Un onglet en arrière-plan rend des pas énormes ; le découpage interne doit
    // faire franchir chaque poste au lieu de le sauter d'un bond.
    let chaine = nouvelleChaine(5, 8);
    const livraisons: Livraison[] = [];
    for (let i = 0; i < 60; i += 1) {
      const pas = avancer(chaine, 1);
      chaine = pas.chaine;
      livraisons.push(...pas.livraisons);
    }
    expect(livraisons.length).toBeGreaterThan(0);
    for (const l of livraisons) {
      expect(l.piece.passes).toContain('glacage');
      expect(l.piece.passes).toContain('four');
    }
  });

  it('livre le gâteau à la sortie, avec son bulletin', () => {
    const { livraisons } = jusquA(nouvelleChaine(1, 4), (c) => c.temps > 60);
    expect(livraisons.length).toBeGreaterThan(0);
    const premiere = livraisons[0];
    expect(premiere?.piece.x).toBe(1);
    expect(premiere?.bulletin.total).toBeGreaterThan(0);
  });

  it('garde la file pleine au fur et à mesure des entrées', () => {
    const { chaine } = jusquA(nouvelleChaine(7, 11), (c) => c.temps > 40);
    expect(chaine.file).toHaveLength(PREAVIS);
  });

  it('ne recule jamais le temps ni les pièces', () => {
    let chaine = nouvelleChaine(7, 2);
    let temps = -1;
    for (let i = 0; i < 1200; i += 1) {
      const avantX = new Map(chaine.pieces.map((p) => [p.id, p.x]));
      chaine = avancer(chaine, 1 / 60).chaine;
      expect(chaine.temps).toBeGreaterThan(temps);
      temps = chaine.temps;
      for (const p of chaine.pieces) {
        const avant = avantX.get(p.id);
        if (avant !== undefined) expect(p.x).toBeGreaterThanOrEqual(avant);
      }
    }
  });
});

describe('regler', () => {
  it('ne touche pas au gâteau déjà sur le tapis, seulement à la molette', () => {
    const avant = amenerAu(nouvelleChaine(5, 6), 'pate');
    const apres = regler(avant, 'glacage', 'myrtille');
    expect(apres.pieces[0]?.gateau).toEqual(avant.pieces[0]?.gateau);
    expect(apres.reglages.glacage).toBe('myrtille');
  });

  it('donne au moule la valeur affichée au moment où il franchit le poste', () => {
    let chaine = regler(nouvelleChaine(5, 6), 'glacage', 'citron');
    chaine = jusquA(chaine, (c) => c.pieces.length > 0).chaine;
    chaine = regler(chaine, 'glacage', 'pistache');
    const { livraisons } = jusquA(chaine, (c) => c.temps > 40);
    expect(livraisons[0]?.piece.gateau.glacage).toBe('pistache');
  });

  it('sert deux moules différemment quand la molette tourne entre les deux', () => {
    // C'est toute la mécanique du jeu : la molette appartient à la machine, pas
    // au gâteau, et deux moules qui la franchissent à des instants différents
    // emportent des valeurs différentes.
    let chaine = regler(nouvelleChaine(9, 21), 'glacage', 'citron');
    chaine = jusquA(chaine, (c) => (c.pieces[0]?.x ?? 0) > repereDe('glacage').position).chaine;
    chaine = regler(chaine, 'glacage', 'chocolat');
    const { livraisons } = jusquA(chaine, (c) => c.temps > 60);
    expect(livraisons.length).toBeGreaterThanOrEqual(2);
    expect(livraisons[0]?.piece.gateau.glacage).toBe('citron');
    expect(livraisons[1]?.piece.gateau.glacage).toBe('chocolat');
  });
});

describe('verser', () => {
  it('ajoute un étage par appui, du bas vers le haut', () => {
    let chaine = amenerAu(nouvelleChaine(7, 5), 'pate');
    chaine = verser(chaine, 'chocolat');
    chaine = verser(chaine, 'vanille');
    expect(chaine.pieces[0]?.gateau.couches).toEqual(['chocolat', 'vanille']);
  });

  it('s’arrête à trois étages', () => {
    let chaine = amenerAu(nouvelleChaine(7, 5), 'pate');
    for (let i = 0; i < 6; i += 1) chaine = verser(chaine, 'fraise');
    expect(chaine.pieces[0]?.gateau.couches).toHaveLength(3);
  });

  it('ne fait rien quand aucun moule n’est sous le bec', () => {
    const chaine = nouvelleChaine(7, 5);
    expect(verser(chaine, 'fraise')).toEqual(chaine);
  });

  it('ne verse plus une fois le poste franchi', () => {
    let chaine = amenerAu(nouvelleChaine(7, 5), 'four');
    chaine = verser(chaine, 'fraise');
    expect(chaine.pieces[0]?.gateau.couches).toEqual([]);
  });
});

describe('cuissonDe', () => {
  it('rend brûlé quand on n’a jamais défourné', () => {
    expect(cuissonDe(null)).toBe('brule');
  });

  it('rend cru trop tôt, doré au milieu, brûlé trop tard', () => {
    expect(cuissonDe(0.05)).toBe('cru');
    expect(cuissonDe(0.35)).toBe('pale');
    expect(cuissonDe(0.65)).toBe('dore');
    expect(cuissonDe(0.95)).toBe('brule');
  });

  it('est monotone : plus tard n’est jamais moins cuit', () => {
    const rang = { cru: 0, pale: 1, dore: 2, brule: 3 } as const;
    let precedent = -1;
    for (let a = 0; a <= 1; a += 0.01) {
      const r = rang[cuissonDe(a)];
      expect(r).toBeGreaterThanOrEqual(precedent);
      precedent = r;
    }
  });
});

describe('defourner', () => {
  it('dore le gâteau quand on l’attrape au milieu de la zone', () => {
    const chaine = amenerAu(nouvelleChaine(1, 9), 'four');
    expect(defourner(chaine).pieces[0]?.gateau.cuisson).toBe('dore');
  });

  it('brûle le gâteau qu’on laisse traverser le four', () => {
    const { livraisons } = jusquA(nouvelleChaine(1, 9), (c) => c.temps > 40);
    expect(livraisons[0]?.piece.gateau.cuisson).toBe('brule');
  });

  it('ne défourne pas deux fois le même gâteau', () => {
    const chaine = amenerAu(nouvelleChaine(1, 9), 'four');
    const une = defourner(chaine);
    const deux = defourner(une);
    expect(deux.pieces[0]?.defourneA).toBe(une.pieces[0]?.defourneA);
  });

  it('garde la cuisson choisie jusqu’à la vitrine', () => {
    const chaine = defourner(amenerAu(nouvelleChaine(1, 9), 'four'));
    const { livraisons } = jusquA(chaine, (c) => c.temps > 40);
    expect(livraisons[0]?.piece.gateau.cuisson).toBe('dore');
  });
});

describe('basculerDecor', () => {
  it('pose au premier appui et retire au second', () => {
    let chaine = amenerAu(nouvelleChaine(8, 15), 'decor');
    chaine = basculerDecor(chaine, 'cerise');
    expect(chaine.pieces[0]?.gateau.decors).toEqual(['cerise']);
    chaine = basculerDecor(chaine, 'cerise');
    expect(chaine.pieces[0]?.gateau.decors).toEqual([]);
  });

  it('range les décors dans l’ordre du catalogue quelle que soit la pose', () => {
    let chaine = amenerAu(nouvelleChaine(8, 15), 'decor');
    chaine = basculerDecor(chaine, 'perles');
    chaine = basculerDecor(chaine, 'vermicelles');
    expect(chaine.pieces[0]?.gateau.decors).toEqual(['vermicelles', 'perles']);
  });
});

describe('pieceAuPoste', () => {
  it('ne trouve rien quand le tapis est vide', () => {
    expect(pieceAuPoste(nouvelleChaine(1, 1), 'pate')).toBeUndefined();
  });

  it('vise la pièce la plus avancée dans la zone', () => {
    const chaine = amenerAu(nouvelleChaine(9, 33), 'decor');
    const vise = pieceAuPoste(chaine, 'decor');
    for (const p of chaine.pieces) {
      if (p.id !== vise?.id && !p.passes.includes('decor')) {
        expect(vise?.x ?? 0).toBeGreaterThanOrEqual(p.x - 1e-9);
      }
    }
  });
});

describe('changerDePalier', () => {
  it('laisse les moules en cours finir leur route', () => {
    const avant = amenerAu(nouvelleChaine(4, 2), 'four');
    const apres = changerDePalier(avant, 5);
    expect(apres.pieces.map((p) => p.id)).toEqual(avant.pieces.map((p) => p.id));
  });

  it('refait la file, dont les commandes avaient été tirées avec l’ancien catalogue', () => {
    const avant = nouvelleChaine(1, 2);
    const apres = changerDePalier(avant, 6);
    expect(apres.file).toHaveLength(PREAVIS);
    expect(apres.file[0]?.criteres).toContain('decor');
  });

  it('ramène une molette sur une valeur légale quand le catalogue rétrécit', () => {
    const avant = regler(nouvelleChaine(5, 2), 'glacage', 'myrtille');
    const apres = changerDePalier(avant, 1);
    expect(palier(1).glacages).toContain(apres.reglages.glacage);
  });
});

describe('la fenêtre du moule', () => {
  it('laisse le moule suivre la molette tant qu’il n’a pas franchi le poste', () => {
    // Le P0 de v1 : la forme était scellée à x = 0, à la milliseconde de
    // l’entrée. Deux chances sur trois de perdre le premier gâteau de chaque
    // service sans avoir pu rien faire.
    let c = nouvelleChaine(1, 7, undefined, 6);
    c = avancer(c, 1 / 60).chaine;
    const piece = c.pieces[0];
    expect(piece).toBeDefined();
    expect(piece?.passes).toEqual([]);

    c = regler(c, 'moule', 'coeur');
    c = avancer(c, 1 / 60).chaine;
    expect(c.pieces[0]?.gateau.forme).toBe('coeur');

    c = regler(c, 'moule', 'rond');
    c = avancer(c, 1 / 60).chaine;
    expect(c.pieces[0]?.gateau.forme).toBe('rond');
  });

  it('verrouille la forme au franchissement, et la molette n’y peut plus rien', () => {
    let c = nouvelleChaine(1, 7, undefined, 6);
    c = regler(c, 'moule', 'coeur');
    c = jusquA(c, (x) => (x.pieces[0]?.passes.includes('moule') ?? false)).chaine;
    expect(c.pieces[0]?.gateau.forme).toBe('coeur');

    c = regler(c, 'moule', 'rond');
    c = avancer(c, 0.5).chaine;
    expect(c.pieces[0]?.gateau.forme).toBe('coeur');
  });

  it('donne au joueur au moins trois secondes pour tourner la molette', () => {
    const p = palier(1);
    const secondes = repereDe('moule').position * p.traversee;
    expect(secondes).toBeGreaterThanOrEqual(3);
  });

  it('annonce le verrouillage comme n’importe quel autre prélèvement', () => {
    let c = nouvelleChaine(1, 7, undefined, 6);
    c = regler(c, 'moule', 'coeur');
    const vus: string[] = [];
    for (let i = 0; i < 400; i += 1) {
      const pas = avancer(c, 1 / 60);
      c = pas.chaine;
      for (const f of pas.franchissements) if (f.poste === 'moule') vus.push(f.valeur ?? '');
      if (vus.length > 0) break;
    }
    expect(vus[0]).toBe('cœur');
  });
});

describe('les deux molettes', () => {
  it('n’en compte plus que deux : le moule et le glaçage', () => {
    const c = nouvelleChaine(3, 11, undefined, 8);
    expect(Object.keys(c.reglages).sort()).toEqual(['glacage', 'moule']);
  });

  it('sert deux moules différemment quand la molette tourne entre les deux', () => {
    let c = nouvelleChaine(3, 11, undefined, 8);
    c = regler(c, 'glacage', 'fraise');
    c = jusquA(c, (x) => x.pieces.some((p) => p.passes.includes('glacage'))).chaine;
    const premier = c.pieces.find((p) => p.passes.includes('glacage'));
    expect(premier?.gateau.glacage).toBe('fraise');

    // Avec un écart d'un demi-tapis et le glaçage à 0,8, le premier moule est
    // déjà en vitrine quand le second franchit le poste : on lit donc les
    // livraisons, pas le tapis.
    c = regler(c, 'glacage', 'aucun');
    const { livraisons } = jusquA(c, (x) => x.temps > 60);
    expect(livraisons.length).toBeGreaterThanOrEqual(2);
    expect(livraisons[0]?.piece.id).toBe(premier?.id);
    expect(livraisons[0]?.piece.gateau.glacage).toBe('fraise');
    expect(livraisons[1]?.piece.gateau.glacage).toBe('aucun');
  });
});

describe('la densité', () => {
  it('met deux moules sur le tapis au premier service, et pas un', () => {
    let c = nouvelleChaine(1, 3, undefined, 12);
    let vuADeux = false;
    for (let i = 0; i < 60 * 90 && !vuADeux; i += 1) {
      c = avancer(c, 1 / 60).chaine;
      if (c.pieces.length >= 2) vuADeux = true;
    }
    expect(vuADeux, 'jamais deux moules sur le tapis au service 1').toBe(true);
  });

  it('en met trois au sixième', () => {
    let c = nouvelleChaine(6, 3, undefined, 12);
    let max = 0;
    for (let i = 0; i < 60 * 120; i += 1) {
      c = avancer(c, 1 / 60).chaine;
      max = Math.max(max, c.pieces.length);
    }
    expect(max).toBe(3);
  });
});

describe('mode Défi', () => {
  it('demande toujours le même gâteau', () => {
    const cible: Gateau = canoniser({
      forme: 'fleur',
      couches: ['citron', 'vanille'],
      cuisson: 'dore',
      glacage: 'myrtille',
      decors: ['perles'],
    });
    const chaine = nouvelleChaine(10, 77, cible);
    for (const commande of chaine.file) {
      expect(commande.gateau).toEqual(cible);
    }
    const { chaine: plusTard } = jusquA(chaine, (c) => c.temps > 40);
    for (const commande of plusTard.file) expect(commande.gateau).toEqual(cible);
  });
});

/**
 * Les franchissements : l'instant du prélèvement, rendu observable.
 *
 * C'était le seul évènement important du jeu que le moteur savait faire et ne
 * disait à personne. Ces épreuves-là valent surtout pour ce qu'elles
 * interdisent : qu'un franchissement se perde entre deux sous-pas, et qu'un
 * verdict soit rendu sur un critère que le palier ne juge pas.
 */
describe('franchissements', () => {
  it('annonce chaque poste de réglage au moment exact où le moule l’emporte', () => {
    const depart = regler(nouvelleChaine(8, 3), 'glacage', 'myrtille');
    const vus: string[] = [];
    let chaine = depart;
    for (let i = 0; i < 3000; i += 1) {
      const pas = avancer(chaine, 1 / 60);
      chaine = pas.chaine;
      for (const f of pas.franchissements) {
        if (f.piece.id === 1) vus.push(f.poste);
      }
      if (vus.includes('decor')) break;
    }
    // Le moule aussi franchit un seuil désormais : c'est sa fenêtre qui se
    // ferme. Les cinq postes passent tous, et dans l'ordre du tapis.
    expect(vus).toEqual(['moule', 'pate', 'four', 'glacage', 'decor']);
  });

  it('porte la valeur scellée, en clair, pour les postes qui prélèvent', () => {
    let chaine = regler(nouvelleChaine(8, 11), 'glacage', 'chocolat');
    for (let i = 0; i < 3000; i += 1) {
      const pas = avancer(chaine, 1 / 60);
      chaine = pas.chaine;
      const glacage = pas.franchissements.find((f) => f.poste === 'glacage');
      if (glacage) {
        expect(glacage.valeur).toBe('chocolat');
        expect(glacage.piece.gateau.glacage).toBe('chocolat');
        return;
      }
    }
    throw new Error('aucun franchissement du glaçage');
  });

  it('juge le prélèvement contre la commande, et le dit', () => {
    let chaine = nouvelleChaine(8, 23);
    const attendu = chaine.file[0]?.gateau.glacage;
    expect(attendu).toBeDefined();
    // On règle exprès sur autre chose que ce que la première commande demande.
    const faux = palier(8).glacages.find((g) => g !== attendu);
    expect(faux).toBeDefined();
    chaine = regler(chaine, 'glacage', faux as never);
    for (let i = 0; i < 3000; i += 1) {
      const pas = avancer(chaine, 1 / 60);
      chaine = pas.chaine;
      const g = pas.franchissements.find((f) => f.poste === 'glacage' && f.piece.id === 1);
      if (g) {
        expect(g.juste).toBe(false);
        return;
      }
    }
    throw new Error('aucun franchissement du glaçage');
  });

  it('ne juge jamais un critère que le palier ne demande pas', () => {
    // Au premier service, le glaçage n'est pas encore un critère noté ; aucun
    // franchissement ne doit donc y être déclaré faux, quoi qu'affichent les
    // molettes.
    let chaine = nouvelleChaine(1, 5);
    for (let i = 0; i < 4000; i += 1) {
      const pas = avancer(chaine, 1 / 60);
      chaine = pas.chaine;
      for (const f of pas.franchissements) {
        const juge = f.piece.commande.criteres;
        if (!juge.includes('glacage')) expect(f.poste === 'glacage' ? f.juste : true).toBe(true);
      }
    }
  });

  it('n’en perd aucun quand le pas est plus long qu’un poste entier', () => {
    // Un onglet en arrière-plan rend des `dt` d'une seconde ; sans le découpage,
    // un moule sauterait par-dessus trois postes sans qu'aucun ne soit annoncé.
    const gros = avancer(nouvelleChaine(8, 31), 1.6);
    const fin = avancer(gros.chaine, 0.4);
    const parPetitsPas = (() => {
      let c = nouvelleChaine(8, 31);
      const tous: string[] = [];
      for (let i = 0; i < 120; i += 1) {
        const pas = avancer(c, 1 / 60);
        c = pas.chaine;
        tous.push(...pas.franchissements.map((f) => `${f.piece.id}:${f.poste}`));
      }
      return tous;
    })();
    const enUnBond = [...gros.franchissements, ...fin.franchissements].map(
      (f) => `${f.piece.id}:${f.poste}`,
    );
    expect(enUnBond).toEqual(parPetitsPas);
  });
});
