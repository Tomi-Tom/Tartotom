import { describe, expect, it } from 'vitest';
import { jouer, nomForme, nouvellePartie, regler } from '@tartopom/engine';
import type { Forme, Partie } from '@tartopom/engine';
import { vue } from './vue';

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
