import { describe, expect, it } from 'vitest';
import { bouclesAlignees, dureeDeLaBoucle, musiqueEnCours } from './musique';

describe('la partition', () => {
  it('fait tomber la mélodie et la basse au même endroit', () => {
    // Si les deux voix n'ont pas la même longueur, la boucle se décale d'un
    // tour sur l'autre : au bout de cinq minutes, l'accompagnement ne
    // correspond plus du tout à la mélodie, et personne ne comprend pourquoi
    // « la musique devient bizarre au bout d'un moment ».
    expect(bouclesAlignees()).toBe(true);
  });

  it('dure assez pour qu’on ne l’entende pas tourner en rond', () => {
    expect(dureeDeLaBoucle()).toBeGreaterThan(15);
  });

  it('ne dure pas non plus une éternité : c’est une boucle, pas un morceau', () => {
    expect(dureeDeLaBoucle()).toBeLessThan(60);
  });

  it('ne joue rien tant qu’on ne lui a rien demandé', () => {
    expect(musiqueEnCours()).toBe(false);
  });
});
