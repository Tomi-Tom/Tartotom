import { describe, expect, it } from 'vitest';
import { jouer } from '@tartotom/engine';
import { annonce } from './annonce';
import { partieAu, partieAuPoste, vueDe } from './test/fixtures';

describe('l’annonce du tapis', () => {
  it('dit combien de gâteaux, et ce que veut le plus avancé', () => {
    const v = vueDe(partieAu(6, 9, 40));
    const phrase = annonce(v);
    expect(phrase).toMatch(/^(Un gâteau|Deux gâteaux|Trois gâteaux) sur le tapis\./);
    expect(phrase).toContain(`pour ${v.file[0]!.nom} :`);
    for (const ligne of v.file[0]!.lignes) expect(phrase).toContain(ligne.texte);
  });

  it('dit ce qu’il reste à faire, avec l’échéance en secondes', () => {
    const phrase = annonce(vueDe(partieAuPoste(1, 4, 0.3)));
    expect(phrase).toMatch(/Reste à faire/);
    expect(phrase).toMatch(/Pâte : .*\d,\d s\./);
  });

  it('dit « Aucun gâteau » quand le tapis est vide', () => {
    expect(annonce(vueDe(partieAu(1, 4, 0)))).toMatch(/^Aucun gâteau sur le tapis\./);
  });

  it('ne change que lorsque l’information change, pas à chaque image', () => {
    let p = partieAuPoste(1, 4, 0.25);
    const phrases = new Set<string>();
    for (let i = 0; i < 30; i += 1) {
      phrases.add(annonce(vueDe(p)));
      p = jouer(p, 1 / 60).partie;
    }
    // Une demi-seconde : l’échéance change au dixième, rien d’autre ne bouge.
    expect(phrases.size).toBeLessThanOrEqual(6);
  });
});
