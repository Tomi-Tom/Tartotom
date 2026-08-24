/**
 * Les écrans, et la façon d'y arriver.
 *
 * L'adresse porte l'écran courant : `#/carnet`, `#/defi/ABCD-EFGH`. Cela coûte
 * quelques lignes et donne trois choses qu'on regrette toujours de ne pas
 * avoir — le bouton « précédent » du navigateur qui fonctionne, un défi qui se
 * partage par un lien, et un rechargement qui ne renvoie pas à l'accueil.
 */

import type { Gateau, Mode } from '@tartopom/engine';
import { coder, decoder } from '@tartopom/engine';

export type Ecran =
  | { nom: 'accueil' }
  | { nom: 'jeu'; mode: Mode; cible?: Gateau }
  | { nom: 'carnet' }
  | { nom: 'atelier'; gateau?: Gateau }
  | { nom: 'regles' };

export function versAdresse(ecran: Ecran): string {
  switch (ecran.nom) {
    case 'accueil':
      return '#/';
    case 'jeu':
      return ecran.mode === 'defi' && ecran.cible
        ? `#/defi/${coder(ecran.cible)}`
        : `#/${ecran.mode}`;
    case 'carnet':
      return '#/carnet';
    case 'atelier':
      return ecran.gateau ? `#/atelier/${coder(ecran.gateau)}` : '#/atelier';
    case 'regles':
      return '#/regles';
  }
}

/** Relit l'adresse. Tout ce qui n'est pas compris ramène à l'accueil, sans bruit. */
export function depuisAdresse(hachage: string): Ecran {
  const morceaux = hachage.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [tete, queue] = morceaux;

  switch (tete) {
    case undefined:
      return { nom: 'accueil' };
    case 'carriere':
      return { nom: 'jeu', mode: 'carriere' };
    case 'service':
      return { nom: 'jeu', mode: 'service' };
    case 'defi': {
      const cible = queue ? decoder(queue) : null;
      return cible ? { nom: 'jeu', mode: 'defi', cible } : { nom: 'accueil' };
    }
    case 'carnet':
      return { nom: 'carnet' };
    case 'atelier': {
      const gateau = queue ? decoder(queue) : null;
      return gateau ? { nom: 'atelier', gateau } : { nom: 'atelier' };
    }
    case 'regles':
      return { nom: 'regles' };
    default:
      return { nom: 'accueil' };
  }
}

/** L'adresse complète d'un défi, celle qu'on colle dans un message. */
export function lienDeDefi(gateau: Gateau): string {
  const base = typeof window === 'undefined' ? 'https://tartopom.tombp.fr/' : window.location.origin + window.location.pathname;
  return `${base}#/defi/${coder(gateau)}`;
}
