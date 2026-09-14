/**
 * Le banc d'essai : ce que l'automate a le droit de voir, et rien de plus.
 *
 * La tâche 8.2 demande « un point d'accroche que `Service.tsx` expose en
 * développement ». Elle demande aussi de jouer sur `vite preview`, c'est-à-dire
 * sur un paquet construit en production, où `import.meta.env.DEV` est faux : le
 * mot « développement » ne peut donc pas vouloir dire le mode de construction.
 * Il veut dire **la machine du développeur**, et c'est ce que ce module mesure.
 *
 * Deux verrous, et les deux doivent céder :
 *
 * 1. la page est servie depuis cette machine (`localhost`, `127.0.0.1`, `::1`)
 *    — en ligne, sur `tartotom.tombp.fr`, le banc n'existe pas ;
 * 2. l'adresse porte `banc=1` — un joueur local qui n'a rien demandé ne
 *    l'arme pas par accident.
 *
 * Ce que cela coûte au paquet livré : une fonction de dix lignes qui rend
 * `false` et un effet qui n'entre jamais. Ce que cela achète : l'automate
 * regarde l'état du jeu **sans que l'écran ait à le lui dire**, et presse les
 * vrais boutons. C'est exactement l'écart qui a rendu v1 injouable avec un
 * moteur juste.
 */

import type { Carnet, Geste, Partie } from '@tartotom/engine';
import { DERNIER_SERVICE, carnetVide, retenirLecon } from '@tartotom/engine';
import type { Vue } from './vue';

/** Ce que le banc publie. Trois lectures, aucune écriture : on observe, on ne pilote pas. */
export interface Banc {
  /** L'état de la partie à cet instant — vivant, pas figé au dernier rendu. */
  partie: () => Partie;
  /** Ce que l'écran affiche, tel que le pupitre le rend. */
  vue: () => Vue;
  /** Le geste que l'automate à information parfaite ferait maintenant, ou `null`. */
  geste: () => Geste | null;
  /**
   * La partie est-elle suspendue ?
   *
   * Sans cette lecture, l'automate ne distingue pas « rien à faire à cet
   * instant » de « un panneau attend une réponse » — et un panneau de reprise
   * l'a déjà fait patienter cinq minutes sans qu'il sache dire pourquoi.
   */
  pause: () => boolean;
}

declare global {
  interface Window {
    __tartotom?: Banc;
  }
}

const MACHINES = new Set(['localhost', '127.0.0.1', '[::1]', '::1', '']);

/** Le banc est-il armé ? Les deux verrous, et jamais un seul. */
export function auBanc(): boolean {
  if (typeof window === 'undefined') return false;
  if (!MACHINES.has(window.location.hostname)) return false;
  return parametres().get('banc') === '1';
}

/**
 * Les paramètres de l'adresse, que le point d'interrogation soit avant ou
 * après le dièse : `?banc=1#/service/10` comme `#/service/10?banc=1`. Vite
 * sert la même page dans les deux cas et le joueur ne les distingue pas.
 */
function parametres(): URLSearchParams {
  const apres = window.location.hash.indexOf('?');
  const dansLeHachage = apres === -1 ? '' : window.location.hash.slice(apres + 1);
  const tous = new URLSearchParams(window.location.search);
  for (const [cle, valeur] of new URLSearchParams(dansLeHachage)) tous.set(cle, valeur);
  return tous;
}

/**
 * Faut-il semer le carnet ?
 *
 * La leçon de `GAMES.md` : « un service tardif est verrouillé quand le carnet
 * est vide, la page redirige, et l'outil passait au vert sur douze boutons de
 * menu en croyant en mesurer vingt-trois ». L'audit mobile de la tâche 8.3 doit
 * pouvoir ouvrir le service 10 sans avoir joué les neuf premiers.
 */
export function semerDemande(): boolean {
  return auBanc() && parametres().get('semer') === '1';
}

/** Publie le banc, et rend de quoi le retirer. À appeler depuis un effet. */
export function brancherLeBanc(banc: Banc): () => void {
  window.__tartotom = banc;
  return () => {
    delete window.__tartotom;
  };
}

/**
 * Le carnet semé : trois étoiles à tous les services, la répétition retenue.
 *
 * C'est l'état dans lequel un joueur arrive au service 10, et donc le seul où
 * l'audit mobile mesure ce qu'il croit mesurer. Le carnet du joueur n'est pas
 * touché : celui-ci n'est qu'un état de départ en mémoire, et il n'est jamais
 * sauvé — sinon un lancement au banc effacerait une vraie partie.
 */
export function carnetSeme(): Carnet {
  const services: Carnet['services'] = {};
  for (let n = 1; n <= DERNIER_SERVICE; n += 1) services[n] = { etoiles: 3, score: 4000 };
  return retenirLecon({ ...carnetVide(), services }, 'repetition');
}
