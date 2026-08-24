import { describe, expect, it } from 'vitest';
import {
  POSTE_DU_CRITERE,
  bilanDeLaPiece,
  bilanPartiel,
  dejaRates,
  desaccords,
  irrattrapable,
  signatureDesaccords,
} from './bilan';
import type { Chaine, Piece } from './chaine';
import { avancer, nouvelleChaine, regler } from './chaine';
import { CRITERES } from './criteres';
import type { Commande } from './commande';
import type { Gateau } from './gateau';
import { canoniser } from './gateau';
import { POSTES } from './postes';

const voulu: Gateau = canoniser({
  forme: 'coeur',
  couches: ['fraise', 'chocolat'],
  garniture: 'ganache',
  cuisson: 'dore',
  glacage: 'myrtille',
  finition: 'gouttes',
  decors: ['cerise'],
});

const commande: Commande = {
  id: 1,
  gateau: voulu,
  client: { nom: 'Alix', graine: 7, humeur: 0 },
  criteres: ['forme', 'etages', 'garniture', 'glacage', 'finition', 'decor'],
};

function piece(gateau: Gateau, passes: Piece['passes']): Piece {
  return { id: 1, commande, gateau, x: 0.5, passes, defourneA: null };
}

describe('POSTE_DU_CRITERE', () => {
  it('donne un poste à chaque critère, et un poste qui existe', () => {
    for (const critere of CRITERES) {
      expect(POSTES, critere).toContain(POSTE_DU_CRITERE[critere]);
    }
  });

  it('n’envoie jamais deux critères sur le même poste', () => {
    const postes = CRITERES.map((c) => POSTE_DU_CRITERE[c]);
    expect(new Set(postes).size).toBe(postes.length);
  });
});

describe('bilanPartiel', () => {
  it('rend une case par critère, dans l’ordre de la commande', () => {
    const cases = bilanPartiel(commande, voulu, []);
    expect(cases.map((c) => c.critere)).toEqual(commande.criteres);
  });

  it('laisse en attente tout ce qu’aucun poste n’a scellé', () => {
    expect(bilanPartiel(commande, voulu, []).every((c) => c.etat === 'attente')).toBe(true);
  });

  it('ne juge un critère que lorsque son poste est franchi', () => {
    // Le gâteau porte déjà la bonne forme, mais le moule n'est pas passé : on ne
    // peut pas encore l'annoncer juste, puisqu'elle peut encore changer.
    const cases = bilanPartiel(commande, voulu, ['pate']);
    expect(cases.find((c) => c.critere === 'forme')?.etat).toBe('attente');
    expect(cases.find((c) => c.critere === 'etages')?.etat).toBe('juste');
  });

  it('marque faux ce qui est scellé de travers', () => {
    const rate = canoniser({ ...voulu, glacage: 'citron' });
    const cases = bilanPartiel(commande, rate, ['glacage']);
    expect(cases.find((c) => c.critere === 'glacage')?.etat).toBe('faux');
  });

  it('ne rend que les critères que la commande porte', () => {
    const courte: Commande = { ...commande, criteres: ['forme', 'etages'] };
    expect(bilanPartiel(courte, voulu, [...POSTES])).toHaveLength(2);
  });

  it('lit une pièce du tapis sans qu’on ait à la démonter', () => {
    expect(bilanDeLaPiece(piece(voulu, ['moule']))).toEqual(bilanPartiel(commande, voulu, ['moule']));
  });
});

describe('dejaRates et irrattrapable', () => {
  it('ne comptent rien tant que rien n’est scellé', () => {
    expect(dejaRates(piece(voulu, []))).toBe(0);
    expect(irrattrapable(piece(voulu, []))).toBe(false);
  });

  it('comptent les critères scellés faux', () => {
    const rate = canoniser({ ...voulu, forme: 'rond', glacage: 'citron' });
    expect(dejaRates(piece(rate, ['moule', 'glacage']))).toBe(2);
  });

  it('ne déclarent pas perdu un gâteau qui peut encore s’en tirer', () => {
    // Deux critères faux sur six : la note peut encore dépasser deux étoiles.
    const rate = canoniser({ ...voulu, forme: 'rond', glacage: 'citron' });
    expect(irrattrapable(piece(rate, ['moule', 'glacage']))).toBe(false);
  });

  it('déclarent perdu ce qui l’est vraiment', () => {
    const rate = canoniser({
      forme: 'rond',
      couches: ['vanille'],
      garniture: 'aucune',
      cuisson: 'dore',
      glacage: 'citron',
      finition: 'lisse',
      decors: [],
    });
    expect(irrattrapable(piece(rate, ['moule', 'pate', 'garniture', 'glacage']))).toBe(true);
  });

  it('ne déclarent jamais perdu un gâteau parfait, même tout scellé', () => {
    expect(irrattrapable(piece(voulu, [...POSTES]))).toBe(false);
  });
});

describe('desaccords', () => {
  function amener(depart: Chaine, condition: (c: Chaine) => boolean, limite = 6000): Chaine {
    let chaine = depart;
    for (let i = 0; i < limite && !condition(chaine); i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
    }
    return chaine;
  }

  it('signale le moule quand la molette ne donne pas la forme attendue', () => {
    const chaine = nouvelleChaine(8, 3);
    const attendue = chaine.file[0]?.gateau.forme;
    const autre = chaine.palier.formes.find((f) => f !== attendue);
    if (!autre) throw new Error('il faut au moins deux formes');
    const desaccorde = regler(chaine, 'moule', autre);
    const trouves = desaccords(desaccorde);
    expect(trouves.some((d) => d.poste === 'moule' && d.pieceId === null)).toBe(true);
  });

  it('ne signale rien quand la molette est juste', () => {
    const chaine = nouvelleChaine(8, 3);
    const attendue = chaine.file[0]?.gateau.forme;
    if (!attendue) throw new Error('pas de commande');
    expect(desaccords(regler(chaine, 'moule', attendue)).some((d) => d.poste === 'moule')).toBe(false);
  });

  it('ne signale jamais un poste que le palier n’ouvre pas', () => {
    let chaine = nouvelleChaine(1, 5);
    for (let i = 0; i < 2000; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      for (const d of desaccords(chaine)) {
        expect(chaine.palier.postes, d.poste).toContain(d.poste);
      }
    }
  });

  it('ne signale pas un poste déjà franchi : il n’y a plus rien à corriger', () => {
    const chaine = amener(nouvelleChaine(8, 11), (c) =>
      c.pieces.length > 0 && c.pieces.every((p) => p.passes.includes('glacage')),
    );
    expect(desaccords(chaine).some((d) => d.poste === 'glacage' && d.pieceId !== null)).toBe(false);
  });

  it('vise le moule le plus avancé, celui que la molette servira en premier', () => {
    const chaine = amener(nouvelleChaine(9, 21), (c) => c.pieces.length >= 2);
    for (const d of desaccords(chaine)) {
      if (d.pieceId === null) continue;
      const vise = chaine.pieces.find((p) => p.id === d.pieceId);
      for (const autre of chaine.pieces) {
        if (autre.id === d.pieceId || autre.passes.includes(d.poste)) continue;
        expect(vise?.x ?? 0).toBeGreaterThanOrEqual(autre.x - 1e-9);
      }
    }
  });

  it('se tait sur la garniture d’un gâteau à un seul étage : elle ne se verra pas', () => {
    const chaine = nouvelleChaine(4, 2);
    for (const d of desaccords(chaine)) {
      if (d.poste !== 'garniture') continue;
      const piece = chaine.pieces.find((p) => p.id === d.pieceId);
      expect(piece?.commande.gateau.couches.length ?? 0).toBeGreaterThanOrEqual(2);
    }
  });

  it('se tait sur la finition d’une commande sans glaçage', () => {
    let chaine = nouvelleChaine(9, 4);
    for (let i = 0; i < 3000; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      for (const d of desaccords(chaine)) {
        if (d.poste !== 'finition') continue;
        const piece = chaine.pieces.find((p) => p.id === d.pieceId);
        expect(piece?.commande.gateau.glacage).not.toBe('aucun');
      }
    }
  });

  it('ne rend jamais deux fois le même poste', () => {
    let chaine = nouvelleChaine(10, 8);
    for (let i = 0; i < 3000; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      const postes = desaccords(chaine).map((d) => d.poste);
      expect(new Set(postes).size).toBe(postes.length);
    }
  });

  it('rend une signature stable, qui bouge quand la molette bouge', () => {
    // On part d'une molette **juste** : à l'ouverture d'une chaîne, le moule est
    // réglé sur la première forme du catalogue, qui n'a aucune raison d'être
    // celle qu'on demande — comparer deux états faux ne prouverait rien.
    const chaine = nouvelleChaine(8, 3);
    const attendue = chaine.file[0]?.gateau.forme;
    const autre = chaine.palier.formes.find((f) => f !== attendue);
    if (!attendue || !autre) throw new Error('il faut au moins deux formes');

    const accorde = regler(chaine, 'moule', attendue);
    const avant = signatureDesaccords(accorde);
    expect(signatureDesaccords(accorde)).toBe(avant);
    expect(avant).not.toContain('moule');
    expect(signatureDesaccords(regler(accorde, 'moule', autre))).not.toBe(avant);
  });
});
