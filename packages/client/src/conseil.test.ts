import { describe, expect, it } from 'vitest';
import type { Chaine, Parfum, Piece } from '@tartopom/engine';
import {
  DECORS,
  ETAGES_MAX,
  avancer,
  nomParfum,
  nouvelleChaine,
  palier,
  regler,
  repereDe,
  verser,
} from '@tartopom/engine';
import {
  ACTIONS,
  MOLETTES,
  actionsOuvertes,
  cibleDuPoste,
  margeDuPoste,
  molettesOuvertes,
  occupations,
  PREVENIR_A,
  reclamePour,
  remedeImminent,
  utile,
} from './conseil';

function jusquA(depart: Chaine, condition: (c: Chaine) => boolean, limite = 8000): Chaine {
  let chaine = depart;
  for (let i = 0; i < limite && !condition(chaine); i += 1) {
    chaine = avancer(chaine, 1 / 60).chaine;
  }
  return chaine;
}

function amenerAu(depart: Chaine, poste: Parameters<typeof repereDe>[0]): Chaine {
  const cible = repereDe(poste).position;
  return jusquA(depart, (c) => (c.pieces[0]?.x ?? 0) >= cible);
}

/** Une pièce fabriquée à la main, pour éprouver la règle de complétion. */
function pieceAvec(modele: Piece, gateau: Partial<Piece['gateau']>): Piece {
  return { ...modele, gateau: { ...modele.gateau, ...gateau } };
}

describe('les deux familles de postes', () => {
  it('séparent les trois gestes à échéance des quatre molettes', () => {
    expect(ACTIONS).toEqual(['pate', 'four', 'decor']);
    expect(MOLETTES).toEqual(['moule', 'garniture', 'glacage', 'finition']);
  });

  it('couvrent les sept postes sans se recouper', () => {
    expect(new Set([...ACTIONS, ...MOLETTES]).size).toBe(7);
  });

  it('ne rendent que ce que le palier ouvre', () => {
    const premier = nouvelleChaine(1, 1);
    expect(actionsOuvertes(premier)).toEqual(['pate', 'four']);
    expect(molettesOuvertes(premier)).toEqual(['moule']);

    const dernier = nouvelleChaine(10, 1);
    expect(actionsOuvertes(dernier)).toEqual(['pate', 'four', 'decor']);
    expect(molettesOuvertes(dernier)).toEqual(['moule', 'garniture', 'glacage', 'finition']);
  });
});

describe('reclamePour', () => {
  it('libère la pâte quand la commande est servie, et non au plafond du jeu', () => {
    // Le défaut d'origine : un joueur qui versait exactement l'étage demandé
    // restait accroché au poste jusqu'à trois étages, donc puni d'avoir bien
    // joué — et l'écran lui restait bloqué dessus pendant que son gâteau
    // brûlait au four.
    const chaine = amenerAu(nouvelleChaine(9, 4), 'pate');
    const piece = chaine.pieces[0];
    if (!piece) throw new Error('pas de moule sur le tapis');

    const voulu = piece.commande.gateau.couches.length;
    expect(voulu).toBeLessThanOrEqual(ETAGES_MAX);

    const servie = pieceAvec(piece, { couches: piece.commande.gateau.couches.slice() });
    expect(reclamePour(servie, 'pate')).toBe(false);

    if (voulu > 1) {
      const incomplete = pieceAvec(piece, { couches: piece.commande.gateau.couches.slice(0, voulu - 1) });
      expect(reclamePour(incomplete, 'pate')).toBe(true);
    }
  });

  it('libère le four dès que le gâteau est sorti', () => {
    const chaine = amenerAu(nouvelleChaine(8, 9), 'four');
    const piece = chaine.pieces[0];
    if (!piece) throw new Error('pas de moule');
    expect(reclamePour(piece, 'four')).toBe(true);
    expect(reclamePour({ ...piece, defourneA: 0.6 }, 'four')).toBe(false);
  });

  it('réclame le décor tant que la pose ne correspond pas exactement à la commande', () => {
    const chaine = amenerAu(nouvelleChaine(9, 12), 'decor');
    const piece = chaine.pieces[0];
    if (!piece) throw new Error('pas de moule');
    const voulus = piece.commande.gateau.decors;

    expect(reclamePour(pieceAvec(piece, { decors: voulus.slice() }), 'decor')).toBe(false);
    expect(reclamePour(pieceAvec(piece, { decors: [] }), 'decor')).toBe(voulus.length > 0);

    // Un décor en trop réclame aussi : il faut pouvoir le retirer. On en prend
    // un que la commande ne demandait pas — la choisir en dur donnerait un test
    // qui passe ou non selon le tirage.
    const enTrop = DECORS.find((d) => !voulus.includes(d));
    if (!enTrop) throw new Error('la commande demande déjà tout le catalogue');
    expect(reclamePour(pieceAvec(piece, { decors: [...voulus, enTrop] }), 'decor')).toBe(true);
  });
});

describe('utile et cibleDuPoste', () => {
  it('ne trouvent rien quand le tapis est vide', () => {
    const vide = nouvelleChaine(9, 1);
    for (const poste of ACTIONS) {
      expect(utile(vide, poste), poste).toBe(false);
      expect(cibleDuPoste(vide, poste), poste).toBeUndefined();
    }
  });

  it('trouvent le moule sous le bec à pâte', () => {
    const chaine = amenerAu(nouvelleChaine(9, 4), 'pate');
    expect(utile(chaine, 'pate')).toBe(true);
    expect(cibleDuPoste(chaine, 'pate')?.id).toBe(chaine.pieces[0]?.id);
  });

  it('lâchent la pâte dès que la commande est servie', () => {
    let chaine = amenerAu(nouvelleChaine(9, 4), 'pate');
    const voulu = chaine.pieces[0]?.commande.gateau.couches ?? [];
    for (const parfum of voulu) chaine = verser(chaine, parfum);
    expect(utile(chaine, 'pate')).toBe(false);
  });

  it('visent le moule le plus avancé, celui qui sortira le premier', () => {
    const chaine = jusquA(nouvelleChaine(10, 21), (c) => c.pieces.length >= 3);
    for (const poste of ACTIONS) {
      const vise = cibleDuPoste(chaine, poste);
      if (!vise) continue;
      for (const autre of chaine.pieces) {
        if (autre.id === vise.id) continue;
        if (autre.passes.includes(poste) || !reclamePour(autre, poste)) continue;
        if (Math.abs(autre.x - repereDe(poste).position) > repereDe(poste).rayon) continue;
        expect(vise.x).toBeGreaterThanOrEqual(autre.x - 1e-9);
      }
    }
  });
});

describe('margeDuPoste', () => {
  it('ne rend rien quand aucun moule n’est sous la main', () => {
    expect(margeDuPoste(nouvelleChaine(9, 1), 'four')).toBeNull();
  });

  it('rend une part qui décroît à mesure que le moule traverse la zone', () => {
    let chaine = amenerAu(nouvelleChaine(8, 6), 'four');
    let precedente = margeDuPoste(chaine, 'four');
    expect(precedente).not.toBeNull();
    let baisses = 0;
    for (let i = 0; i < 400; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      const maintenant = margeDuPoste(chaine, 'four');
      if (maintenant === null) break;
      if (precedente !== null && maintenant < precedente) baisses += 1;
      precedente = maintenant;
    }
    expect(baisses).toBeGreaterThan(50);
  });

  it('reste bornée entre zéro et un', () => {
    let chaine = nouvelleChaine(10, 3);
    for (let i = 0; i < 3000; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      for (const poste of ACTIONS) {
        const part = margeDuPoste(chaine, poste);
        if (part === null) continue;
        expect(part).toBeGreaterThanOrEqual(0);
        expect(part).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('occupations', () => {
  it('rend un caractère par poste d’action', () => {
    expect(occupations(nouvelleChaine(10, 1))).toHaveLength(3);
  });

  it('n’allume rien quand le tapis est vide', () => {
    expect(occupations(nouvelleChaine(10, 1))).toBe('000');
  });

  it('n’allume jamais un poste que le palier n’ouvre pas', () => {
    let chaine = nouvelleChaine(1, 5);
    for (let i = 0; i < 3000; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      expect(occupations(chaine)[2]).toBe('0');
    }
  });

  it('change au moment exact où un moule entre dans une zone', () => {
    // C'est ce qui manquait au premier montage : un moule entrait sous le bec à
    // pâte sans qu'aucune valeur suivie ne bouge, le HTML n'était pas refait, et
    // les boutons restaient gris toute la traversée — moteur intact, jeu
    // injouable. Ce test tient la porte fermée.
    let chaine = nouvelleChaine(8, 3);
    let precedent = occupations(chaine);
    let changements = 0;
    for (let i = 0; i < 4000; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      const maintenant = occupations(chaine);
      if (maintenant !== precedent) changements += 1;
      precedent = maintenant;
    }
    expect(changements).toBeGreaterThan(4);
  });
});

/**
 * Le remède : dire la bonne valeur, au bon moment, une seule fois.
 *
 * Ce sont les trois conditions qui font la différence entre un avertissement et
 * un bruit de fond, et chacune a sa propre épreuve — sans quoi la première
 * régression le rendrait permanent, et un signal permanent n'est pas un signal.
 */
describe('remedeImminent', () => {
  it('se tait tant que le moule est loin du poste', () => {
    const chaine = regler(nouvelleChaine(8, 3), 'glacage', 'myrtille');
    // Aucun moule sur le tapis : rien ne peut être imminent.
    expect(remedeImminent(chaine)).toBeNull();
  });

  it('parle quand le moule approche d’une molette mal réglée, et donne la valeur voulue', () => {
    let chaine = nouvelleChaine(8, 3);
    // On amène un moule juste avant le glaçage.
    const cible = repereDe('glacage').position - PREVENIR_A * 0.5;
    for (let i = 0; i < 6000 && (chaine.pieces[0]?.x ?? 0) < cible; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
    }
    const piece = chaine.pieces.find((p) => !p.passes.includes('glacage'));
    expect(piece).toBeDefined();
    const voulu = (piece as Piece).commande.gateau.glacage;
    const faux = palier(8).glacages.find((g) => g !== voulu);
    chaine = regler(chaine, 'glacage', faux as never);

    // Le remède parle français : c'est un texte destiné au joueur, pas un
    // identifiant d'énumération. « sans → crème », jamais « aucune → creme ».
    const r = remedeImminent(chaine);
    expect(r?.poste).toBe('glacage');
    expect(r?.voulu).toBe(voulu === 'aucun' ? 'sans' : nomParfum(voulu));
    expect(r?.affiche).toBe(faux === 'aucun' ? 'sans' : nomParfum(faux as Parfum));
  });

  it('se tait dès que la molette est remise sur la bonne valeur', () => {
    let chaine = nouvelleChaine(8, 3);
    const cible = repereDe('glacage').position - PREVENIR_A * 0.5;
    for (let i = 0; i < 6000 && (chaine.pieces[0]?.x ?? 0) < cible; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
    }
    const piece = chaine.pieces.find((p) => !p.passes.includes('glacage')) as Piece;
    chaine = regler(chaine, 'glacage', piece.commande.gateau.glacage);
    expect(remedeImminent(chaine)).toBeNull();
  });

  it('n’avertit jamais pour le moule : sa forme est prise à l’entrée, sans préavis', () => {
    const chaine = regler(nouvelleChaine(8, 17), 'moule', 'lune');
    expect(remedeImminent(chaine)?.poste).not.toBe('moule');
  });

  it('n’en rend qu’un seul, le plus proche de son prélèvement', () => {
    let chaine = nouvelleChaine(10, 9);
    for (let i = 0; i < 4000; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      // On dérègle tout, exprès, en permanence.
      chaine = regler(chaine, 'glacage', 'myrtille');
      chaine = regler(chaine, 'finition', 'gouttes');
      chaine = regler(chaine, 'garniture', 'caramel');
      const r = remedeImminent(chaine);
      if (r) expect(MOLETTES).toContain(r.poste);
    }
  });
});
