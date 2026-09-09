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
import type { Forme, Gateau } from './gateau';
import { canoniser } from './gateau';
import { nomForme } from './nom';
import { palier } from './paliers';
import { POSTES } from './postes';

/** Fait tourner le tapis jusqu'à ce que `condition` soit vraie, ou renonce. */
function jusquA(depart: Chaine, condition: (c: Chaine) => boolean, limite = 6000): { chaine: Chaine } {
  let chaine = depart;
  for (let i = 0; i < limite && !condition(chaine); i += 1) chaine = avancer(chaine, 1 / 60).chaine;
  return { chaine };
}

const voulu: Gateau = canoniser({
  forme: 'coeur',
  couches: ['fraise', 'chocolat'],
  cuisson: 'dore',
  glacage: 'myrtille',
  decors: ['cerise'],
});

const commande: Commande = {
  id: 1,
  gateau: voulu,
  client: { nom: 'Alix', graine: 7, humeur: 0 },
  criteres: ['forme', 'etages', 'glacage', 'decor'],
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
    // Deux critères faux sur quatre : la note peut encore atteindre deux étoiles.
    const rate = canoniser({ ...voulu, forme: 'rond', glacage: 'citron' });
    expect(irrattrapable(piece(rate, ['moule', 'glacage']))).toBe(false);
  });

  it('déclarent perdu ce qui l’est vraiment', () => {
    const rate = canoniser({
      forme: 'rond',
      couches: ['vanille'],
      cuisson: 'dore',
      glacage: 'citron',
      decors: [],
    });
    expect(irrattrapable(piece(rate, ['moule', 'pate', 'glacage']))).toBe(true);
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
    // Une seule commande : avec trois moules qui se suivent, il y en aurait
    // toujours un avant le glaçage, et la condition ne serait jamais vraie.
    const chaine = amener(nouvelleChaine(8, 11, undefined, 1), (c) =>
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

describe('desaccords, avec la fenêtre du moule', () => {
  it('avertit sur le moule qui est encore dans sa fenêtre', () => {
    let c = nouvelleChaine(1, 5, undefined, 6);
    c = avancer(c, 0.5).chaine;
    const piece = c.pieces[0];
    expect(piece).toBeDefined();
    const voulue = piece?.commande.gateau.forme;
    const autre = (palier(1).formes.find((f) => f !== voulue) ?? 'rond') as Forme;
    c = regler(c, 'moule', autre);

    const trouve = desaccords(c).find((d) => d.poste === 'moule');
    expect(trouve).toBeDefined();
    expect(trouve?.pieceId).toBe(piece?.id);
    expect(trouve?.voulu).toBe(nomForme(voulue as Forme));
  });

  it('se tait sur un moule dont la forme est déjà verrouillée', () => {
    let c = nouvelleChaine(1, 5, undefined, 6);
    c = jusquA(c, (x) => (x.pieces[0]?.passes.includes('moule') ?? false)).chaine;
    const piece = c.pieces[0];
    const autre = (palier(1).formes.find((f) => f !== piece?.gateau.forme) ?? 'rond') as Forme;
    c = regler(c, 'moule', autre);
    const surCePiece = desaccords(c).find((d) => d.pieceId === piece?.id);
    expect(surCePiece).toBeUndefined();
  });

  it('ne connaît plus que deux postes de réglage', () => {
    const c = nouvelleChaine(10, 5, undefined, 12);
    for (const d of desaccords(c)) expect(['moule', 'glacage']).toContain(d.poste);
  });
});
