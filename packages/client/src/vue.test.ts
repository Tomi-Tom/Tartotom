import { describe, expect, it } from 'vitest';
import { ZONE_DOREE, defourner, jouer, nomForme, noter, nouvellePartie, regler, zoneDuPoste } from '@tartotom/engine';
import type { Forme, Gateau, Livraison, Partie } from '@tartotom/engine';
import { signatureDeLaVue, vue } from './vue';
import { partieAuPoste, vueDe } from './test/fixtures';

/** Avance la partie de `ticks` pas de 1/60 s, comme la vraie boucle. */
function tics(depart: Partie, ticks: number): Partie {
  let p = depart;
  for (let i = 0; i < ticks; i += 1) p = jouer(p, 1 / 60).partie;
  return p;
}

describe('vue — la file', () => {
  it('rend une carte par moule sur le tapis, dans l’ordre du tapis', () => {
    const p = tics(nouvellePartie('service', 21, { numeroService: 1 }), 60 * 20);
    const v = vue({ partie: p, vitrine: [], verdict: null, etroit: false });
    expect(v.file.length).toBe(p.chaine.pieces.length);
    const xs = v.file.map((c) => c.avancement);
    expect([...xs].sort((a, b) => b - a)).toEqual(xs);
  });

  it('donne à chaque carte le nom du client, sa couleur, et son gâteau commandé', () => {
    const p = tics(nouvellePartie('service', 21, { numeroService: 1 }), 60 * 5);
    const carte = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).file[0];
    const piece = p.chaine.pieces[0];
    expect(carte?.nom).toBe(piece?.commande.client.nom);
    expect(carte?.commande).toEqual(piece?.commande.gateau);
    expect(carte?.couleur).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('donne une couleur différente à chaque carte présente en même temps', () => {
    const p = tics(nouvellePartie('service', 9, { numeroService: 6 }), 60 * 40);
    const v = vue({ partie: p, vitrine: [], verdict: null, etroit: false });
    expect(new Set(v.file.map((c) => c.couleur)).size).toBe(v.file.length);
  });

  it('écrit une ligne par critère, en toutes lettres, dans l’ordre du tapis', () => {
    const p = tics(nouvellePartie('service', 33, { numeroService: 10 }), 60 * 12);
    const carte = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).file[0];
    expect(carte?.lignes.map((l) => l.critere)).toEqual(['forme', 'etages', 'glacage', 'decor']);
    for (const ligne of carte?.lignes ?? []) {
      expect(ligne.texte.length, ligne.critere).toBeGreaterThan(2);
      expect(ligne.texte).not.toMatch(/aucune|undefined|\[object/);
    }
  });

  it('laisse une ligne grise tant que son poste n’est pas franchi', () => {
    const p = tics(nouvellePartie('service', 33, { numeroService: 3 }), 60 * 2);
    const carte = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).file[0];
    for (const ligne of carte?.lignes ?? []) expect(ligne.etat).toBe('attente');
  });

  it('coche en vert la ligne du poste franchi juste, et barre en rouge la fausse', () => {
    let p = nouvellePartie('service', 33, { numeroService: 1 });
    p = tics(p, 30);
    const voulue = p.chaine.pieces[0]?.commande.gateau.forme;
    const autre = p.chaine.palier.formes.find((f) => f !== voulue);
    // Juste : on met la molette sur ce qu’il veut.
    let juste = { ...p, chaine: regler(p.chaine, 'moule', voulue as never) };
    juste = tics(juste, 60 * 5);
    const ligneJuste = vue({ partie: juste, vitrine: [], verdict: null, etroit: false }).file.at(-1)
      ?.lignes[0];
    expect(ligneJuste?.etat).toBe('juste');

    // Faux : on met la molette sur autre chose.
    let faux = { ...p, chaine: regler(p.chaine, 'moule', autre as never) };
    faux = tics(faux, 60 * 5);
    const ligneFausse = vue({ partie: faux, vitrine: [], verdict: null, etroit: false }).file.at(-1)
      ?.lignes[0];
    expect(ligneFausse?.etat).toBe('faux');
  });

  it('vide la patience à mesure que le moule avance', () => {
    const tot = tics(nouvellePartie('service', 5, { numeroService: 1 }), 60 * 3);
    const tard = tics(tot, 60 * 15);
    const a = vue({ partie: tot, vitrine: [], verdict: null, etroit: false }).file[0];
    const b = vue({ partie: tard, vitrine: [], verdict: null, etroit: false }).file.find(
      (c) => c.pieceId === a?.pieceId,
    );
    expect(a?.patience).toBeGreaterThan(b?.patience ?? 1);
    expect(b?.patience).toBeGreaterThanOrEqual(0);
  });

  it('ne montre jamais plus de trois cartes : au-delà on ne les lit plus', () => {
    const p = tics(nouvellePartie('service', 77, { numeroService: 10 }), 60 * 60);
    expect(
      vue({ partie: p, vitrine: [], verdict: null, etroit: false }).file.length,
    ).toBeLessThanOrEqual(3);
  });
});

describe('vue — le pupitre', () => {
  it('rend un groupe par poste ouvert, dans l’ordre du tapis', () => {
    const p = nouvellePartie('service', 4, { numeroService: 1 });
    const v = vue({ partie: p, vitrine: [], verdict: null, etroit: false });
    expect(v.pupitre.map((g) => g.poste)).toEqual(['moule', 'pate', 'four']);

    const dix = nouvellePartie('service', 4, { numeroService: 10 });
    expect(
      vue({ partie: dix, vitrine: [], verdict: null, etroit: false }).pupitre.map((g) => g.poste),
    ).toEqual(['moule', 'pate', 'four', 'glacage', 'decor']);
  });

  it('donne à la molette du moule un bouton par forme, celui qui est affiché étant actif', () => {
    let p = nouvellePartie('service', 4, { numeroService: 1 });
    p = { ...p, chaine: regler(p.chaine, 'moule', 'coeur') };
    const groupe = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).pupitre[0];
    expect(groupe?.genre).toBe('reglage');
    expect(groupe?.boutons.map((b) => b.cle)).toEqual(['rond', 'coeur']);
    expect(groupe?.boutons.find((b) => b.cle === 'coeur')?.actif).toBe(true);
    expect(groupe?.boutons.find((b) => b.cle === 'rond')?.actif).toBe(false);
    // Une molette est toujours vivante : elle garde sa position, on la règle
    // quand on veut. C’est toute la différence avec un poste d’action.
    for (const b of groupe?.boutons ?? []) expect(b.vivant).toBe(true);
  });

  it('éteint les boutons d’action quand aucun moule n’est sous la main', () => {
    const p = nouvellePartie('service', 4, { numeroService: 1 });
    const pate = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).pupitre.find(
      (g) => g.poste === 'pate',
    );
    expect(pate?.echeance).toBeNull();
    for (const b of pate?.boutons ?? []) expect(b.vivant).toBe(false);
  });

  it('allume le bouton du parfum demandé et porte son échéance en secondes', () => {
    // « Au tick 312, le bouton chocolat est vivant et porte l’échéance 1,4 s. »
    let p = nouvellePartie('service', 4, { numeroService: 1 });
    // On amène le premier moule au cœur de la zone de la pâte.
    while ((p.chaine.pieces[0]?.x ?? 0) < 0.3) p = jouer(p, 1 / 60).partie;

    const groupe = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).pupitre.find(
      (g) => g.poste === 'pate',
    );
    expect(groupe?.echeance).not.toBeNull();

    // La zone de la pâte va de 0,21 à 0,39 ; à x = 0,30 il reste 0,09 de tapis,
    // soit 0,09 × 30 s = 2,7 s au premier service.
    expect(groupe?.echeance).toBeGreaterThan(2.5);
    expect(groupe?.echeance).toBeLessThan(3.0);
    for (const b of groupe?.boutons ?? []) expect(b.vivant).toBe(true);
  });

  it('marque urgent un groupe dont l’échéance tombe sous une seconde et demie', () => {
    let p = nouvellePartie('service', 4, { numeroService: 1 });
    while ((p.chaine.pieces[0]?.x ?? 0) < 0.375) p = jouer(p, 1 / 60).partie;
    const groupe = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).pupitre.find(
      (g) => g.poste === 'pate',
    );
    expect(groupe?.urgent).toBe(true);
  });

  it('porte sur une molette fautive le remède, jamais le reproche', () => {
    let p = nouvellePartie('service', 4, { numeroService: 1 });
    p = jouer(p, 0.4).partie;
    const voulue = p.chaine.pieces[0]?.commande.gateau.forme as Forme;
    const autre = p.chaine.palier.formes.find((f) => f !== voulue) as Forme;
    p = { ...p, chaine: regler(p.chaine, 'moule', autre) };
    const groupe = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).pupitre[0];
    expect(groupe?.remede).toEqual({ affiche: nomForme(autre), voulu: nomForme(voulue) });
  });

  it('conseille le groupe le plus urgent, et un seul', () => {
    let p = nouvellePartie('service', 4, { numeroService: 1 });
    while ((p.chaine.pieces[0]?.x ?? 0) < 0.36) p = jouer(p, 1 / 60).partie;
    const v = vue({ partie: p, vitrine: [], verdict: null, etroit: false });
    expect(v.conseille).toBe('pate');
    expect(v.pupitre.filter((g) => g.poste === v.conseille)).toHaveLength(1);
  });

  it('ne rend qu’un groupe en mode étroit, celui que la machine conseille', () => {
    let p = nouvellePartie('service', 4, { numeroService: 10 });
    while ((p.chaine.pieces[0]?.x ?? 0) < 0.3) p = jouer(p, 1 / 60).partie;
    const large = vue({ partie: p, vitrine: [], verdict: null, etroit: false });
    const etroit = vue({ partie: p, vitrine: [], verdict: null, etroit: true });
    expect(large.pupitre).toHaveLength(5);
    expect(etroit.pupitre).toHaveLength(1);
    expect(etroit.pupitre[0]?.poste).toBe(etroit.conseille);
    // Les onglets restent : la machine conseille, elle n’impose pas.
    expect(etroit.onglets.map((o) => o.poste)).toEqual(large.pupitre.map((g) => g.poste));
  });
});

/* Des fabriques locales : une livraison faite à la main, pour ne pas dépendre
   d’une partie jouée. */

function gateauA(): Gateau {
  return { forme: 'rond', couches: ['vanille'], cuisson: 'dore', glacage: 'aucun', decors: [] };
}
function gateauB(): Gateau {
  return { forme: 'coeur', couches: ['chocolat', 'fraise'], cuisson: 'dore', glacage: 'fraise', decors: ['cerise'] };
}
function gateauC(): Gateau {
  return { forme: 'carre', couches: ['citron'], cuisson: 'dore', glacage: 'pistache', decors: ['perles', 'bougie'] };
}

function livraisonDe(commande: Gateau, livre: Gateau, avecBulletin = true): Livraison {
  const c = {
    id: 1,
    criteres: ['forme', 'etages', 'glacage'] as const,
    client: { nom: 'Alix', graine: 7, humeur: 1 },
    gateau: commande,
  };
  const piece = {
    id: 1,
    x: 1,
    passes: ['moule', 'pate', 'four', 'glacage'] as const,
    defourneA: 0.6,
    gateau: livre,
    commande: c,
  };
  return {
    piece: piece as never,
    bulletin: avecBulletin ? noter(c as never, livre) : (undefined as never),
  };
}

function leVerdictDeFraise(): { livraison: Livraison; age: number } {
  return { livraison: livraisonDe({ ...gateauA(), glacage: 'fraise' }, gateauA()), age: 0.4 };
}
function leVerdictParfait(): { livraison: Livraison; age: number } {
  return { livraison: livraisonDe(gateauB(), gateauB()), age: 0 };
}
function leVerdictBrule(): { livraison: Livraison; age: number } {
  return { livraison: livraisonDe(gateauA(), { ...gateauA(), cuisson: 'brule' }), age: 0 };
}

describe('vue — le verdict de livraison', () => {
  it('montre le commandé et le livré côte à côte', () => {
    const p = nouvellePartie('service', 4, { numeroService: 3 });
    // Une livraison fabriquée à la main, sans bulletin : la vue ne doit pas en dépendre.
    const livraison = livraisonDe({ ...gateauA(), glacage: 'fraise' }, gateauA(), false);
    const v = vue({ partie: p, vitrine: [], verdict: { livraison, age: 0.4 }, etroit: false });
    expect(v.verdict?.commande.glacage).toBe('fraise');
    expect(v.verdict?.livre.glacage).toBe('aucun');
  });

  it('nomme la ligne ratée en toutes lettres, pas « ce n’est pas ce que j’avais commandé »', () => {
    // La seule phrase que v1 savait dire. Elle a coûté le score de l’enfant de
    // huit ans, qui n’a jamais su ce qu’il avait raté.
    const p = nouvellePartie('service', 4, { numeroService: 3 });
    const v = vue({ partie: p, vitrine: [], verdict: leVerdictDeFraise(), etroit: false });
    const ratee = v.verdict?.lignes.find((l) => !l.juste);
    expect(ratee?.texte).toBe('glaçage : sans glaçage, il voulait fraise');
  });

  it('dit « parfait » et rien d’autre quand tout y est', () => {
    const p = nouvellePartie('service', 4, { numeroService: 3 });
    const v = vue({ partie: p, vitrine: [], verdict: leVerdictParfait(), etroit: false });
    expect(v.verdict?.parfait).toBe(true);
    expect(v.verdict?.lignes.every((l) => l.juste)).toBe(true);
  });

  it('nomme la cuisson quand c’est elle qui rate, même si tout le reste est juste', () => {
    const p = nouvellePartie('service', 4, { numeroService: 3 });
    const v = vue({ partie: p, vitrine: [], verdict: leVerdictBrule(), etroit: false });
    expect(v.verdict?.lignes.map((l) => l.texte).join(' ')).toMatch(/brûlé/);
    expect(v.verdict?.parfait).toBe(false);
  });
});

describe('vue — la vitrine', () => {
  it('rend les gâteaux parfaits du service, dans l’ordre où ils sont sortis', () => {
    const p = nouvellePartie('service', 4, { numeroService: 1 });
    const trois = [gateauA(), gateauB(), gateauC()];
    const v = vue({ partie: p, vitrine: trois, verdict: null, etroit: false });
    expect(v.vitrine).toEqual(trois);
  });
});

describe('la signature de la vue', () => {
  it('change quand un bouton s’allume, et pas entre deux images identiques', () => {
    const avant = vueDe(partieAuPoste(1, 4, 0.15));
    const apres = vueDe(partieAuPoste(1, 4, 0.25));
    expect(signatureDeLaVue(avant)).toBe(signatureDeLaVue(avant));
    expect(signatureDeLaVue(avant)).not.toBe(signatureDeLaVue(apres));
  });

  it('ne bouge pas à chaque image pendant qu’une échéance court', () => {
    // Quatre changements par seconde tout au plus : l’échéance est signée au
    // quart de seconde près, pas au millième.
    let p = partieAuPoste(1, 4, 0.25);
    const signatures = new Set<string>();
    for (let i = 0; i < 60; i += 1) {
      signatures.add(signatureDeLaVue(vueDe(p)));
      p = jouer(p, 1 / 60).partie;
    }
    expect(signatures.size).toBeLessThanOrEqual(8);
  });

  it('dit quand un moule est dans la bande dorée, et plus dès qu’il est défourné', () => {
    const z = zoneDuPoste('four');
    const dans = (t: number) => partieAuPoste(1, 4, z.debut + t * (z.fin - z.debut));
    expect(vueDe(dans(ZONE_DOREE.debut - 0.1)).auFour).toBe(false);
    const p = dans((ZONE_DOREE.debut + ZONE_DOREE.fin) / 2);
    expect(vueDe(p).auFour).toBe(true);
    expect(vueDe({ ...p, chaine: defourner(p.chaine) }).auFour).toBe(false);
    expect(signatureDeLaVue(vueDe(p))).not.toBe(signatureDeLaVue(vueDe({ ...p, chaine: defourner(p.chaine) })));
  });
});
