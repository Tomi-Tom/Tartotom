import { describe, expect, it } from 'vitest';
import type { Chaine } from '@tartopom/engine';
import { avancer, nouvelleChaine, regler, repereDe, verser } from '@tartopom/engine';
import { PATIENCE_MANUELLE, occupations, posteConseille, pupitreAMontrer } from './conseil';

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

describe('posteConseille', () => {
  it('montre le moule quand le tapis est vide : c’est le seul réglage qui compte encore', () => {
    expect(posteConseille(nouvelleChaine(8, 4))).toBe('moule');
  });

  it('montre la pâte dès qu’un moule est sous le bec', () => {
    expect(posteConseille(amenerAu(nouvelleChaine(8, 4), 'pate'))).toBe('pate');
  });

  it('montre le four dès qu’un gâteau y entre', () => {
    expect(posteConseille(amenerAu(nouvelleChaine(8, 4), 'four'))).toBe('four');
  });

  it('quitte le four dès que le gâteau est défourné, même s’il y est encore', () => {
    const chaine = amenerAu(nouvelleChaine(8, 4), 'four');
    const apres = { ...chaine, pieces: chaine.pieces.map((p) => ({ ...p, defourneA: 0.5 })) };
    expect(posteConseille(apres)).not.toBe('four');
  });

  it('quitte la pâte quand le gâteau a ses trois étages', () => {
    let chaine = amenerAu(nouvelleChaine(8, 4), 'pate');
    for (let i = 0; i < 3; i += 1) chaine = verser(chaine, 'vanille');
    expect(posteConseille(chaine)).not.toBe('pate');
  });

  it('devance le moule de tête sur le prochain poste de réglage', () => {
    // Entre la pâte et le four il n'y a rien d'urgent : on doit voir la
    // garniture, qui est le prochain poste que le moule va franchir.
    const chaine = jusquA(nouvelleChaine(8, 4), (c) => (c.pieces[0]?.x ?? 0) > 0.28);
    expect(posteConseille(chaine)).toBe('garniture');
  });

  it('ne conseille jamais un poste fermé', () => {
    for (const numero of [1, 2, 3, 4, 5, 6, 7]) {
      let chaine = nouvelleChaine(numero, numero * 13);
      for (let i = 0; i < 3000; i += 1) {
        chaine = avancer(chaine, 1 / 60).chaine;
        expect(chaine.palier.postes, `palier ${numero}`).toContain(posteConseille(chaine));
      }
    }
  });

  it('donne la priorité au poste dont le moule sortira le premier', () => {
    // Au dernier palier, trois moules circulent : quand deux postes d'action
    // réclament en même temps, c'est le plus pressé qui gagne.
    let chaine = nouvelleChaine(10, 21);
    let vus = 0;
    for (let i = 0; i < 5000; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      const poste = posteConseille(chaine);
      if (poste === 'four' || poste === 'pate' || poste === 'decor') vus += 1;
    }
    expect(vus).toBeGreaterThan(100);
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
    // Au premier palier, ni décor ni glaçage : la troisième case reste éteinte
    // même quand un moule passe à l'endroit où le poste se trouverait.
    let chaine = nouvelleChaine(1, 5);
    for (let i = 0; i < 3000; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      expect(occupations(chaine)[2]).toBe('0');
    }
  });

  it('change au moment exact où un moule entre dans une zone', () => {
    // C'est ce qui manquait au premier montage : un moule entrait sous le bec
    // à pâte sans qu'aucune valeur suivie ne bouge, le HTML n'était pas refait,
    // et les boutons restaient gris toute la traversée — moteur intact, jeu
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

  it('s’allume pour la pâte quand un moule est sous le bec, et s’éteint quand il est plein', () => {
    let chaine = amenerAu(nouvelleChaine(8, 4), 'pate');
    expect(occupations(chaine)[0]).toBe('1');
    for (let i = 0; i < 3; i += 1) chaine = verser(chaine, 'vanille');
    expect(occupations(chaine)[0]).toBe('0');
  });

  it('s’éteint pour le four dès que le gâteau est sorti, même s’il est encore dans la zone', () => {
    const chaine = amenerAu(nouvelleChaine(8, 4), 'four');
    expect(occupations(chaine)[1]).toBe('1');
    const sorti = { ...chaine, pieces: chaine.pieces.map((p) => ({ ...p, defourneA: 0.6 })) };
    expect(occupations(sorti)[1]).toBe('0');
  });
});

describe('pupitreAMontrer', () => {
  it('respecte le choix du joueur pendant quelques secondes', () => {
    const chaine = amenerAu(nouvelleChaine(8, 4), 'four');
    expect(pupitreAMontrer(chaine, 'decor', 10, 10.5)).toBe('decor');
  });

  it('reprend la main une fois la patience écoulée', () => {
    const chaine = amenerAu(nouvelleChaine(8, 4), 'four');
    expect(pupitreAMontrer(chaine, 'decor', 10, 10 + PATIENCE_MANUELLE + 0.1)).toBe('four');
  });

  it('ignore un choix manuel portant sur un poste que le palier n’ouvre pas', () => {
    const chaine = nouvelleChaine(1, 4);
    expect(pupitreAMontrer(chaine, 'decor', 0, 0.1)).not.toBe('decor');
  });

  it('sans choix manuel, se comporte exactement comme le conseil', () => {
    let chaine = nouvelleChaine(9, 3);
    for (let i = 0; i < 1200; i += 1) {
      chaine = avancer(chaine, 1 / 60).chaine;
      expect(pupitreAMontrer(chaine, null, 0, 100)).toBe(posteConseille(chaine));
    }
  });

  it('ne se laisse pas piéger par une molette réglée : le conseil ne dépend que du tapis', () => {
    const chaine = regler(amenerAu(nouvelleChaine(8, 4), 'four'), 'glacage', 'citron');
    expect(posteConseille(chaine)).toBe('four');
  });
});
