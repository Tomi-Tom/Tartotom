/**
 * Ce que vaut un gâteau une fois posé devant le client.
 *
 * Deux mesures, et elles ne se mélangent pas :
 *
 * — la **conformité**, qui compare ce qui a été fait à ce qui a été demandé,
 *   critère par critère. Elle est binaire par critère, et volontairement :
 *   un glaçage fraise au lieu de myrtille n'est pas « à moitié bon », il est
 *   faux, et un barème qui donnerait des points de proximité apprendrait au
 *   joueur qu'à peu près suffit ;
 *
 * — la **qualité**, qui ne regarde que le four. Personne ne commande un gâteau
 *   brûlé, donc la cuisson ne se compare à rien : elle pèse à part.
 *
 * La cinquième étoile ne s'obtient qu'avec les deux au maximum. C'est la seule
 * règle de notation qui compte vraiment, parce que c'est elle qui décide de ce
 * que le joueur cherche à faire.
 */

import type { Critere } from './criteres';
import { LIBELLE_CRITERE } from './criteres';
import type { Commande } from './commande';
import type { Cuisson, Gateau } from './gateau';
import { canoniser, richesse } from './gateau';
import { DECOR_COURT, enumerer, nomCuisson, nomEtages, nomFinition, nomForme, nomGarniture, nomGlacage, nomParfum } from './nom';

export interface Ecart {
  critere: Critere;
  juste: boolean;
  attendu: string;
  obtenu: string;
}

export interface Bulletin {
  ecarts: Ecart[];
  justes: number;
  total: number;
  cuisson: Cuisson;
  /** 0 à 5. La cinquième n'existe que si tout est juste et la cuisson dorée. */
  etoiles: number;
  parfait: boolean;
  /** Points avant le multiplicateur de série. */
  points: number;
  /** Le client repart mécontent : cela coûte une vie. */
  fache: boolean;
}

/** Ce que la cuisson vaut, de 0 à 1. Le cru ne vaut rien : ce n'est pas un gâteau. */
const VALEUR_CUISSON: Record<Cuisson, number> = {
  cru: 0,
  pale: 0.55,
  dore: 1,
  brule: 0.3,
};

export const ETOILES_MAX = 5;

/** Le libellé d'un critère pour un gâteau donné, tel qu'il s'affiche au bulletin. */
export function libelleCritere(critere: Critere, gateau: Gateau): string {
  const g = canoniser(gateau);
  switch (critere) {
    case 'forme':
      return nomForme(g.forme);
    case 'etages':
      return g.couches.length === 0
        ? 'moule vide'
        : `${nomEtages(g.couches.length)} · ${g.couches.map(nomParfum).join(', ')}`;
    case 'garniture':
      return nomGarniture(g.garniture);
    case 'glacage':
      return nomGlacage(g.glacage);
    case 'finition':
      return g.glacage === 'aucun' ? 'sans objet' : nomFinition(g.finition);
    case 'decor':
      return g.decors.length === 0 ? 'aucun' : enumerer(g.decors.map((d) => DECOR_COURT[d]));
  }
}

export function critereJuste(critere: Critere, attendu: Gateau, obtenu: Gateau): boolean {
  const a = canoniser(attendu);
  const b = canoniser(obtenu);
  switch (critere) {
    case 'forme':
      return a.forme === b.forme;
    case 'etages':
      return (
        a.couches.length === b.couches.length && a.couches.every((p, i) => p === b.couches[i])
      );
    case 'garniture':
      return a.garniture === b.garniture;
    case 'glacage':
      return a.glacage === b.glacage;
    case 'finition':
      return a.finition === b.finition;
    case 'decor':
      return a.decors.length === b.decors.length && a.decors.every((d, i) => d === b.decors[i]);
  }
}

/**
 * Le bulletin d'une livraison.
 *
 * `criteres` vient de la commande, donc du palier : c'est ce qui garantit
 * qu'on ne reproche jamais un poste fermé.
 */
export function noter(commande: Commande, produit: Gateau): Bulletin {
  const attendu = canoniser(commande.gateau);
  const obtenu = canoniser(produit);

  const ecarts: Ecart[] = commande.criteres.map((critere) => ({
    critere,
    juste: critereJuste(critere, attendu, obtenu),
    attendu: libelleCritere(critere, attendu),
    obtenu: libelleCritere(critere, obtenu),
  }));

  const justes = ecarts.filter((e) => e.juste).length;
  const total = Math.max(1, ecarts.length);
  const conformite = justes / total;
  const qualite = VALEUR_CUISSON[obtenu.cuisson];

  const parfait = justes === ecarts.length && obtenu.cuisson === 'dore';
  const brut = conformite * 0.75 + qualite * 0.25;
  const etoiles = parfait ? 5 : Math.min(4, Math.max(0, Math.round(brut * 5)));

  const base = 60 + 25 * richesse(attendu);
  const points = Math.round(base * conformite * (0.6 + 0.4 * qualite)) + (parfait ? 150 : 0);

  return {
    ecarts,
    justes,
    total: ecarts.length,
    cuisson: obtenu.cuisson,
    etoiles,
    parfait,
    points,
    fache: etoiles <= 1,
  };
}

/** Une phrase qui résume le bulletin, pour la vitrine et pour les lecteurs d'écran. */
export function resume(bulletin: Bulletin): string {
  if (bulletin.parfait) return 'Parfait — tout y est, et doré.';
  const rates = bulletin.ecarts.filter((e) => !e.juste);
  const cuisson =
    bulletin.cuisson === 'dore' ? '' : `cuisson : ${nomCuisson(bulletin.cuisson)}`;
  const morceaux = [
    ...rates.map((e) => `${LIBELLE_CRITERE[e.critere].toLowerCase()} : ${e.obtenu} au lieu de ${e.attendu}`),
    ...(cuisson ? [cuisson] : []),
  ];
  if (morceaux.length === 0) return 'Conforme.';
  return enumerer(morceaux).replace(/^./, (c) => c.toUpperCase());
}
