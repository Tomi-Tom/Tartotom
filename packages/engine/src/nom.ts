/**
 * Comment un gâteau se nomme.
 *
 * Le carnet de recettes contient des milliers d'entrées possibles ; aucune
 * n'est écrite à la main. Le nom se déduit du gâteau par une grammaire, ce qui
 * veut dire qu'il est juste par construction — accords compris — et qu'ajouter
 * un parfum au catalogue ne demande pas de rédiger cent phrases de plus.
 *
 * Le français y est traité sérieusement : genre de la forme, élision devant
 * voyelle, accord du participe (« glacé » / « glacée »), et énumération qui
 * finit par « et ». C'est la moitié du travail, et c'est la moitié qu'on
 * remarque quand elle est bâclée.
 */

import type { Cuisson, Decor, Forme, Garniture, Gateau, Glacage, Parfum } from './gateau';
import { canoniser } from './gateau';

interface MotForme {
  nom: string;
  genre: 'm' | 'f';
  /** L'article défini, élision comprise. */
  article: string;
}

const FORME_MOT: Record<Forme, MotForme> = {
  rond: { nom: 'rond', genre: 'm', article: 'Le' },
  carre: { nom: 'carré', genre: 'm', article: 'Le' },
  coeur: { nom: 'cœur', genre: 'm', article: 'Le' },
  etoile: { nom: 'étoile', genre: 'f', article: 'L’' },
  fleur: { nom: 'fleur', genre: 'f', article: 'La' },
  trefle: { nom: 'trèfle', genre: 'm', article: 'Le' },
  losange: { nom: 'losange', genre: 'm', article: 'Le' },
  lune: { nom: 'lune', genre: 'f', article: 'La' },
};

const PARFUM_MOT: Record<Parfum, string> = {
  vanille: 'vanille',
  chocolat: 'chocolat',
  fraise: 'fraise',
  pistache: 'pistache',
  citron: 'citron',
  myrtille: 'myrtille',
  abricot: 'abricot',
  framboise: 'framboise',
};

/** Le complément qui suit le nom : « à la ganache », « au caramel ». */
const GARNITURE_MOT: Record<Garniture, string> = {
  aucune: '',
  confiture: 'à la confiture',
  creme: 'à la crème',
  ganache: 'à la ganache',
  caramel: 'au caramel',
};

const FINITION_MOT = {
  lisse: 'lisse',
  ondule: 'en vagues',
  gouttes: 'en gouttes',
} as const;

/** Chaque décor avec son article : le nombre fait partie du mot. */
const DECOR_MOT: Record<Decor, string> = {
  vermicelles: 'des vermicelles',
  pepites: 'des pépites',
  cerise: 'une cerise',
  noisettes: 'des noisettes',
  perles: 'des perles',
  copeaux: 'des copeaux',
  coeurs: 'des cœurs en sucre',
  bougie: 'une bougie',
};

/** Sans article, pour les listes serrées de la vitrine et de la carte. */
export const DECOR_COURT: Record<Decor, string> = {
  vermicelles: 'vermicelles',
  pepites: 'pépites',
  cerise: 'cerise',
  noisettes: 'noisettes',
  perles: 'perles',
  copeaux: 'copeaux',
  coeurs: 'cœurs',
  bougie: 'bougie',
};

const CUISSON_MOT: Record<Cuisson, string> = {
  cru: 'cru',
  pale: 'à peine cuit',
  dore: '',
  brule: 'trop cuit',
};

const CHIFFRE = ['zéro', 'un', 'deux', 'trois'] as const;

/** « a, b et c ». Une liste vide rend la chaîne vide, pas « et ». */
export function enumerer(morceaux: readonly string[]): string {
  if (morceaux.length === 0) return '';
  if (morceaux.length === 1) return morceaux[0] as string;
  return `${morceaux.slice(0, -1).join(', ')} et ${morceaux[morceaux.length - 1]}`;
}

export function nomForme(forme: Forme): string {
  return FORME_MOT[forme].nom;
}

export function nomParfum(parfum: Parfum): string {
  return PARFUM_MOT[parfum];
}

export function nomGlacage(glacage: Glacage): string {
  return glacage === 'aucun' ? 'sans glaçage' : PARFUM_MOT[glacage];
}

export function nomGarniture(garniture: Garniture): string {
  return garniture === 'aucune' ? 'sans garniture' : (GARNITURE_MOT[garniture] as string);
}

export function nomFinition(finition: keyof typeof FINITION_MOT): string {
  return FINITION_MOT[finition];
}

export function nomCuisson(cuisson: Cuisson): string {
  return cuisson === 'dore' ? 'doré' : (CUISSON_MOT[cuisson] as string);
}

export function nomEtages(combien: number): string {
  if (combien <= 0) return 'moule vide';
  if (combien === 1) return 'un étage';
  return `${CHIFFRE[combien] ?? combien} étages`;
}

/**
 * Le nom court, celui qui tient dans une pastille : la forme et le parfum qui
 * domine. On prend celui du glaçage s'il y en a un, parce que c'est ce qu'on
 * voit ; sinon celui de la pâte du dessus.
 */
export function petitNom(gateau: Gateau): string {
  const g = canoniser(gateau);
  const forme = FORME_MOT[g.forme];
  const tete = forme.nom.charAt(0).toUpperCase() + forme.nom.slice(1);
  const dominant =
    g.glacage !== 'aucun'
      ? PARFUM_MOT[g.glacage]
      : g.couches.length > 0
        ? PARFUM_MOT[g.couches[g.couches.length - 1] as Parfum]
        : 'nature';
  return `${tete} ${dominant}`;
}

/**
 * Le nom complet, celui que le client lit sur sa carte et que le carnet range.
 * Une phrase, sans point final : c'est la mise en page qui décide de la
 * ponctuation qui l'entoure.
 */
export function nommer(gateau: Gateau): string {
  const g = canoniser(gateau);
  const forme = FORME_MOT[g.forme];
  const accord = forme.genre === 'f' ? 'e' : '';
  const espace = forme.article.endsWith('’') ? '' : ' ';

  const parties: string[] = [];

  if (g.couches.length === 0) {
    parties.push(`${forme.article}${espace}${forme.nom} vide`);
  } else if (g.couches.length === 1) {
    parties.push(
      `${forme.article}${espace}${forme.nom} ${PARFUM_MOT[g.couches[0] as Parfum]}`,
    );
  } else {
    const parfums = g.couches.map((p) => PARFUM_MOT[p]).join('-');
    parties.push(
      `${forme.article}${espace}${forme.nom} à ${nomEtages(g.couches.length)} ${parfums}`,
    );
  }

  if (g.couches.length >= 2 && g.garniture !== 'aucune') {
    parties.push(GARNITURE_MOT[g.garniture] as string);
  }

  if (g.glacage !== 'aucun') {
    parties.push(
      `glacé${accord} ${PARFUM_MOT[g.glacage]} ${FINITION_MOT[g.finition]}`.trimEnd(),
    );
  }

  if (g.decors.length > 0) {
    parties.push(`avec ${enumerer(g.decors.map((d) => DECOR_MOT[d]))}`);
  }

  const cuisson = CUISSON_MOT[g.cuisson];
  if (cuisson !== '') parties.push(`${cuisson}${forme.genre === 'f' ? 'e' : ''}`);

  return parties.join(', ');
}
