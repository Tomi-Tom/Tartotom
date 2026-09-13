/**
 * Les écrans, et la façon d'y arriver.
 *
 * L'adresse porte l'écran courant : `#/service/4`, `#/defi/ABCD-EFGH`. Cela
 * coûte quelques lignes et donne trois choses qu'on regrette toujours de ne pas
 * avoir — le bouton « précédent » du navigateur qui fonctionne, un défi qui se
 * partage par un lien, et un rechargement qui ne renvoie pas à l'accueil.
 */

import type { Gateau } from '@tartopom/engine';
import { DERNIER_SERVICE, coder, decoder } from '@tartopom/engine';

export type Ecran =
  | { nom: 'accueil' }
  | { nom: 'services' }
  | { nom: 'service'; numero: number }
  | { nom: 'nuit' }
  | { nom: 'defi'; cible: Gateau }
  | { nom: 'carnet' }
  | { nom: 'atelier'; gateau?: Gateau }
  | { nom: 'reglages' }
  | { nom: 'repetition' };

export function versAdresse(ecran: Ecran): string {
  switch (ecran.nom) {
    case 'accueil':
      return '#/';
    case 'services':
      return '#/services';
    case 'service':
      return `#/service/${ecran.numero}`;
    case 'nuit':
      return '#/nuit';
    case 'defi':
      return `#/defi/${coder(ecran.cible)}`;
    case 'carnet':
      return '#/carnet';
    case 'atelier':
      return ecran.gateau ? `#/atelier/${coder(ecran.gateau)}` : '#/atelier';
    case 'reglages':
      return '#/reglages';
    case 'repetition':
      return '#/repetition';
  }
}

/** Relit l'adresse. Tout ce qui n'est pas compris ramène à l'accueil, sans bruit. */
export function depuisAdresse(hachage: string): Ecran {
  const morceaux = hachage.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [tete, queue] = morceaux;

  switch (tete) {
    case undefined:
      return { nom: 'accueil' };
    case 'services':
      return { nom: 'services' };
    case 'service': {
      const numero = Number.parseInt(queue ?? '', 10);
      if (!Number.isInteger(numero) || numero < 1 || numero > DERNIER_SERVICE) {
        return { nom: 'services' };
      }
      return { nom: 'service', numero };
    }
    case 'nuit':
      return { nom: 'nuit' };
    case 'defi': {
      const cible = queue ? decoder(queue) : null;
      return cible ? { nom: 'defi', cible } : { nom: 'accueil' };
    }
    case 'carnet':
      return { nom: 'carnet' };
    case 'atelier': {
      const gateau = queue ? decoder(queue) : null;
      return gateau ? { nom: 'atelier', gateau } : { nom: 'atelier' };
    }
    case 'reglages':
      return { nom: 'reglages' };
    case 'repetition':
      return { nom: 'repetition' };
    default:
      return { nom: 'accueil' };
  }
}

/** L'adresse complète d'un défi, celle qu'on colle dans un message. */
export function lienDeDefi(gateau: Gateau): string {
  const base =
    typeof window === 'undefined'
      ? 'https://tartopom.tombp.fr/'
      : window.location.origin + window.location.pathname;
  return `${base}#/defi/${coder(gateau)}`;
}

/** L'écran de jeu correspondant, ou `null` si celui-ci n'en est pas un. */
export function estUnJeu(ecran: Ecran): boolean {
  return ecran.nom === 'service' || ecran.nom === 'nuit' || ecran.nom === 'defi';
}
