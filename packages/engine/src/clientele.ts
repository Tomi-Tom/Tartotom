/**
 * Les gens qui attendent au comptoir.
 *
 * Un client n'est qu'un prénom et une graine ; sa tête se dessine à partir de
 * la graine, ce qui fait quelques milliers de visages distincts pour zéro
 * octet livré. Ce qu'il dit à la livraison dépend de sa note, et les phrases
 * sont écrites à la main parce qu'une phrase engendrée sonne toujours faux.
 */

import type { Alea } from './alea';
import { entier, parmi } from './alea';

const PRENOMS = [
  'Alix', 'Basile', 'Camille', 'Diane', 'Élie', 'Fanny', 'Gaspard', 'Hortense',
  'Ismaël', 'Joséphine', 'Kenji', 'Lucie', 'Marius', 'Noor', 'Olivier', 'Paloma',
  'Quentin', 'Rosalie', 'Samir', 'Thelma', 'Ulysse', 'Violette', 'Wanda', 'Xavier',
  'Yannick', 'Zoé', 'Anaïs', 'Bruno', 'Céleste', 'Djamila', 'Émile', 'Faustine',
  'Gustave', 'Héloïse', 'Idris', 'Jeanne', 'Léon', 'Maïa', 'Nathan', 'Ophélie',
] as const;

export interface Client {
  nom: string;
  /** Tout ce dont le dessin a besoin : teint, coiffure, yeux, bouche. */
  graine: number;
  /** 0 à 3 : à quel point il tape du pied. Décoratif, mais lisible d'un coup d'œil. */
  humeur: number;
}

export function tirerClient(alea: Alea): Client {
  return {
    nom: parmi(alea, PRENOMS),
    graine: entier(alea, 0, 2 ** 24),
    humeur: entier(alea, 0, 3),
  };
}

const RAVIS = [
  'C’est exactement ça.',
  'Vous l’avez fait comme je l’imaginais.',
  'Je reviens demain.',
  'Ne changez rien.',
  'On dirait la photo.',
] as const;

const CONTENTS = [
  'Ça ira très bien.',
  'C’est presque ça, merci.',
  'Bon, je prends.',
  'J’avais dit autre chose, mais bon.',
  'Ce n’est pas grave.',
] as const;

const DECUS = [
  'Ce n’est pas ce que j’avais commandé.',
  'Vous avez lu ma carte ?',
  'Je vais la reprendre, celle-là…',
  'Ah non. Non non non.',
  'Ce n’est pas du tout ça.',
] as const;

/** Ce que le client dit en repartant. La graine sert à ne pas dire deux fois la même chose. */
export function repartie(client: Client, etoiles: number, tirage: number): string {
  const liste = etoiles >= 5 ? RAVIS : etoiles >= 3 ? CONTENTS : DECUS;
  return liste[(client.graine + tirage) % liste.length] as string;
}
