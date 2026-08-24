/**
 * Les dix services, et ce qu'on y vient chercher.
 *
 * La première version du jeu n'avait qu'une carrière sans fin : on jouait
 * jusqu'à perdre trois clients, et c'était tout. Ça donne un score, mais ça ne
 * donne pas de **raison de rejouer un niveau** — or c'est exactement ce qui
 * manque à un jeu d'adresse. Un service a maintenant un début, une fin, et
 * trois objectifs qui valent une, deux ou trois étoiles.
 *
 * Les trois objectifs sont les mêmes partout, et c'est délibéré. Un joueur
 * n'apprend pas dix règles de notation : il apprend qu'il faut **finir**, puis
 * **réussir exactement**, puis **ne fâcher personne** — et il sait, dès le
 * premier service, ce qu'il devra faire au dixième. Seuls les nombres bougent.
 *
 * La troisième étoile est celle qui change la façon de jouer, parce qu'elle
 * rend la poubelle utile : un gâteau raté qu'on jette coûte des points et une
 * commande, mais ne fâche personne. Sans elle, jeter n'aurait aucun sens.
 */

import type { Palier } from './paliers';
import { PALIERS, palier } from './paliers';

export interface Service {
  numero: number;
  /** Le nom du poste qu'on occupe ce jour-là. Repris du palier. */
  titre: string;
  /** Ce que le service apporte de neuf, en une ligne. */
  devise: string;
  /** Combien de clients il faut servir pour que la journée soit finie. */
  commandes: number;
  /** Gâteaux parfaits demandés pour la deuxième étoile. */
  parfaits: number;
}

/** Combien de clients fâchés terminent un service avant l'heure. */
export const CLIENTS_PERDUS_MAX = 3;

/**
 * Le nombre de commandes monte doucement, et le nombre de parfaits demandés
 * monte plus vite : au premier service on demande un gâteau exact sur six, au
 * dixième un sur deux. C'est là qu'est la vraie courbe de difficulté — le
 * catalogue et la vitesse, eux, sont l'affaire du palier.
 */
const EXIGENCES: readonly { commandes: number; parfaits: number }[] = [
  { commandes: 6, parfaits: 1 },
  { commandes: 7, parfaits: 2 },
  { commandes: 8, parfaits: 3 },
  { commandes: 8, parfaits: 3 },
  { commandes: 9, parfaits: 4 },
  { commandes: 9, parfaits: 4 },
  { commandes: 10, parfaits: 5 },
  { commandes: 10, parfaits: 5 },
  { commandes: 12, parfaits: 6 },
  { commandes: 12, parfaits: 6 },
];

export const SERVICES: readonly Service[] = PALIERS.map((p, i) => {
  const exigence = EXIGENCES[i] ?? { commandes: 12, parfaits: 6 };
  return {
    numero: p.numero,
    titre: p.titre,
    devise: p.devise,
    commandes: exigence.commandes,
    parfaits: exigence.parfaits,
  };
});

export const DERNIER_SERVICE = SERVICES.length;

export function service(numero: number): Service {
  const index = Math.min(Math.max(1, Math.floor(numero)), SERVICES.length) - 1;
  return SERVICES[index] as Service;
}

export function palierDuService(numero: number): Palier {
  return palier(numero);
}

/** Ce qu'on sait d'un service une fois qu'il est fini — ou raté. */
export interface Bilan {
  /** Toutes les commandes ont été servies. Faux si on a perdu trois clients. */
  termine: boolean;
  livrees: number;
  parfaits: number;
  faches: number;
  jetes: number;
  score: number;
}

export interface Objectif {
  cle: 'terminer' | 'parfaits' | 'personne';
  texte: string;
  atteint: boolean;
  /** Où l'on en est, quand l'objectif se compte. */
  avancement?: { fait: number; sur: number };
}

/**
 * Les trois objectifs, évalués.
 *
 * Aucune étoile sans avoir terminé : la deuxième et la troisième ne se
 * gagneraient sinon qu'en abandonnant tôt avec un joli début de partie, ce qui
 * récompenserait exactement le contraire du jeu.
 */
export function evaluer(s: Service, bilan: Bilan): { objectifs: Objectif[]; etoiles: number } {
  const objectifs: Objectif[] = [
    {
      cle: 'terminer',
      texte: `Servir les ${s.commandes} clients de la journée`,
      atteint: bilan.termine,
      avancement: { fait: Math.min(bilan.livrees, s.commandes), sur: s.commandes },
    },
    {
      cle: 'parfaits',
      texte: `${s.parfaits} gâteau${s.parfaits > 1 ? 'x' : ''} parfait${s.parfaits > 1 ? 's' : ''}`,
      atteint: bilan.termine && bilan.parfaits >= s.parfaits,
      avancement: { fait: bilan.parfaits, sur: s.parfaits },
    },
    {
      cle: 'personne',
      texte: 'Personne ne repart fâché',
      atteint: bilan.termine && bilan.faches === 0,
    },
  ];
  return { objectifs, etoiles: objectifs.filter((o) => o.atteint).length };
}

/**
 * Le service `numero` est-il ouvert ?
 *
 * Une étoile au précédent suffit. Exiger les trois bloquerait la progression
 * sur un objectif optionnel, et un joueur coincé au service 4 pour n'avoir pas
 * fait six parfaits ne verra jamais les six suivants.
 */
export function serviceOuvert(numero: number, etoilesParService: Record<number, number>): boolean {
  if (numero <= 1) return true;
  return (etoilesParService[numero - 1] ?? 0) >= 1;
}

/** Le total des étoiles gagnées, sur le total possible. */
export function totalEtoiles(etoilesParService: Record<number, number>): { obtenues: number; sur: number } {
  const obtenues = SERVICES.reduce((somme, s) => somme + (etoilesParService[s.numero] ?? 0), 0);
  return { obtenues, sur: SERVICES.length * 3 };
}

/** Étoiles nécessaires pour ouvrir la nuit blanche, le mode sans fin. */
export const ETOILES_POUR_LA_NUIT = 12;

export function nuitOuverte(etoilesParService: Record<number, number>): boolean {
  return totalEtoiles(etoilesParService).obtenues >= ETOILES_POUR_LA_NUIT;
}
