/**
 * Ce que chaque geste fait : à la partie, au son, aux particules.
 *
 * Loi 5 de la conception : « chaque geste a une réponse ». Cette réponse est
 * écrite ici, geste par geste, hors du composant — `Service.tsx` ne garde que
 * la boucle et l'assemblage. Tout passe par l'**atelier**, l'ensemble des
 * références mutables que la boucle lit soixante fois par seconde.
 */

import type { Carnet, Franchissement, Gateau, Livraison, Partie, Piece } from '@tartotom/engine';
import {
  ETAGES_MAX,
  MAISON,
  basculerDecor,
  defourner as defournerChaine,
  deposer,
  jeter as jeterDeLaPartie,
  noterJete,
  pieceAJeter,
  pieceAuPoste,
  regler,
  repereDe,
  verser as verserChaine,
} from '@tartotom/engine';
import * as bruit from '../audio/bruitages';
import type { Sorte } from '../rendu/particules';
import { Nuee, Secousse } from '../rendu/particules';
import type { Plan } from '../rendu/plan';
import { planifier, pointDeSortie, pointDuPoste } from '../rendu/plan';
import type { Effet } from '../rendu/scene';
import type { ReglagesJoueur } from '../stockage';
import type { Actions } from './Pupitre';

/** Une case mutable, comme un `useRef` : ce que la boucle lit et écrit. */
export interface Case<T> {
  current: T;
}

export interface Atelier {
  partie: Case<Partie>;
  carnet: Case<Carnet>;
  reglages: Case<ReglagesJoueur>;
  pause: Case<boolean>;
  finie: Case<boolean>;
  effets: Case<Effet[]>;
  verdict: Case<{ livraison: Livraison; age: number } | null>;
  vitrine: Case<Gateau[]>;
  copies: Case<number>;
  /** La composition de la dernière image : c'est là que les particules naissent. */
  plan: Case<Plan>;
  /** L'abscisse de chaque carte de la file, dans le repère du canvas. */
  ancres: Case<Record<number, number>>;
  nuee: Nuee;
  secousse: Secousse;
}

/** Un atelier au départ d'un service : rien sur le tapis que la partie. */
export function atelierNeuf(partie: Partie, carnet: Carnet, reglages: ReglagesJoueur): Atelier {
  return {
    partie: { current: partie },
    carnet: { current: carnet },
    reglages: { current: reglages },
    pause: { current: false },
    finie: { current: false },
    effets: { current: [] },
    verdict: { current: null },
    vitrine: { current: [] },
    copies: { current: 0 },
    plan: { current: planifier(360, 300) },
    ancres: { current: {} },
    nuee: new Nuee(),
    secousse: new Secousse(),
  };
}

export function ajouterEffet(a: Atelier, x: number, texte: string, couleur: string, gros = false): void {
  a.effets.current.push({ x, texte, couleur, age: 0, duree: gros ? 1.5 : 1.1, gros });
  if (a.effets.current.length > 24) a.effets.current.splice(0, a.effets.current.length - 24);
}

/** Une bouffée de particules à l'endroit d'un poste, si le mode calme le permet. */
export function souffler(a: Atelier, sorte: Sorte, position: number, combien: number, force = 1): void {
  if (a.reglages.current.calme) return;
  const point = pointDuPoste(a.plan.current, position);
  a.nuee.emettre(sorte, point.x, point.y, combien, force);
}

function agir(a: Atelier, transformer: (p: Partie) => Partie): void {
  if (a.pause.current || a.finie.current) return;
  a.partie.current = transformer(a.partie.current);
}

/**
 * Le moment où une molette est prélevée, rendu visible et audible : la valeur
 * emportée s'écrit à l'endroit du tapis où elle vient d'être prise, dans la
 * couleur du verdict. La secousse est d'un pixel : la forte est réservée au
 * client perdu.
 */
export function prelever(a: Atelier, f: Franchissement): void {
  if (!f.valeur) return;
  const position = repereDe(f.poste).position;
  bruit.prelever(f.juste);
  ajouterEffet(a, position, f.valeur, f.juste ? MAISON.okSombre : MAISON.alerte);
  souffler(a, f.juste ? 'sucre' : 'colere', position, f.juste ? 5 : 8, 0.5);
  if (!f.juste) a.secousse.declencher(1, 0.12);
}

/**
 * Un client entre : la clochette de la porte, sa carte glisse dans la file, et
 * le distributeur lâche le moule — clac d'acier et nuage de farine.
 */
export function accueillir(a: Atelier, piece: Piece): void {
  bruit.clochette();
  bruit.clac();
  souffler(a, 'farine', piece.x, 10, 0.8);
}

/** Un gâteau arrive au comptoir : le carnet, la vitrine, le verdict, le son. */
export function encaisser(a: Atelier, livraison: Livraison): void {
  const b = livraison.bulletin;
  const recette = livraison.piece.commande.recette;
  a.carnet.current = deposer(a.carnet.current, {
    gateau: livraison.piece.gateau,
    bulletin: b,
    ...(recette ? { recette: recette.cle } : {}),
  });
  if (b.parfait) {
    a.copies.current += 1;
    a.vitrine.current = [...a.vitrine.current, livraison.piece.gateau];
  }
  a.verdict.current = { livraison, age: 0 };
  const couleur = b.parfait ? MAISON.ok : b.fache ? MAISON.alerte : MAISON.laiton;
  ajouterEffet(a, 0.92, b.points > 0 ? `+${b.points}` : '0', couleur, b.parfait);
  if (!a.reglages.current.calme) {
    const point = pointDeSortie(a.plan.current);
    if (b.parfait) a.nuee.emettre('etincelle', point.x, point.y, 26, 1.6);
    else if (b.fache) {
      a.nuee.emettre('colere', point.x, point.y, 14, 1.2);
      a.secousse.declencher(7);
    } else a.nuee.emettre('sucre', point.x, point.y, 10, 0.9);
  }
  bruit.livrer(b.etoiles, b.parfait);
}

export function jeterLeGateau(a: Atelier): void {
  if (a.pause.current || a.finie.current) return;
  const avant = pieceAJeter(a.partie.current.chaine);
  if (!avant) return;
  a.partie.current = jeterDeLaPartie(a.partie.current).partie;
  a.carnet.current = noterJete(a.carnet.current);
  bruit.jeter();
  ajouterEffet(a, avant.x, '−40', MAISON.alerte);
  souffler(a, 'sucre', avant.x, 10, 0.7);
  a.secousse.declencher(3, 0.16);
}

/** Les cinq actions du pupitre, chacune avec sa réponse. */
export function fabriquerActions(a: Atelier): Actions {
  return {
    reglerMoule: (forme) => {
      agir(a, (p) => ({ ...p, chaine: regler(p.chaine, 'moule', forme) }));
      bruit.clic();
    },
    reglerGlacage: (glacage) => {
      agir(a, (p) => ({ ...p, chaine: regler(p.chaine, 'glacage', glacage) }));
      bruit.napper();
    },
    verser: (parfum) => {
      const avant = pieceAuPoste(a.partie.current.chaine, 'pate', (x) => x.gateau.couches.length >= ETAGES_MAX);
      if (!avant || a.pause.current || a.finie.current) return;
      agir(a, (p) => ({ ...p, chaine: verserChaine(p.chaine, parfum) }));
      bruit.verser(avant.gateau.couches.length);
      souffler(a, 'farine', avant.x, 9, 0.8);
    },
    defourner: () => {
      const avant = pieceAuPoste(a.partie.current.chaine, 'four', (x) => x.defourneA !== null);
      if (!avant || a.pause.current || a.finie.current) return;
      agir(a, (p) => ({ ...p, chaine: defournerChaine(p.chaine) }));
      const apres = a.partie.current.chaine.pieces.find((x) => x.id === avant.id);
      const bon = apres?.gateau.cuisson === 'dore';
      bruit.defourner(bon);
      ajouterEffet(a, avant.x, bon ? 'doré !' : (apres?.gateau.cuisson ?? ''), bon ? MAISON.laiton : MAISON.alerte);
      souffler(a, 'vapeur', avant.x, bon ? 14 : 7, 0.6);
    },
    decorer: (decor) => {
      const avant = pieceAuPoste(a.partie.current.chaine, 'decor');
      if (!avant || a.pause.current || a.finie.current) return;
      const pose = !avant.gateau.decors.includes(decor);
      agir(a, (p) => ({ ...p, chaine: basculerDecor(p.chaine, decor) }));
      bruit.decorer(pose);
      if (pose) souffler(a, 'sucre', avant.x, 7, 0.6);
    },
  };
}
