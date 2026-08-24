/**
 * Le carnet : ce qui reste d'une partie à l'autre.
 *
 * Il ne garde que les gâteaux **parfaits**, et sous leur forme de code — huit
 * caractères par entrée. Un carnet de quatre cents recettes pèse donc quatre
 * kilo-octets, ce qui tient sans effort dans le stockage du navigateur et se
 * recopie en entier dans un message si l'envie prend.
 *
 * Les badges ne sont pas stockés : ils se déduisent du carnet à chaque
 * affichage. C'est plus lent d'un cheveu et cela supprime la classe de bogue où
 * un badge obtenu par un ancien barème survit à un changement de règle.
 */

import type { Bulletin } from './note';
import type { Gateau } from './gateau';
import { coder } from './code';
import { RECETTES, recetteDe } from './recettes';
import type { Mode } from './partie';

export interface Carnet {
  /** Codes des gâteaux parfaits distincts, dans l'ordre où on les a trouvés. */
  codes: string[];
  /** Clés des recettes écrites à la main déjà réussies. */
  signatures: string[];
  meilleurScore: number;
  meilleureSerie: number;
  livrees: number;
  parfaits: number;
  /** Le palier le plus haut atteint en carrière. */
  palierMax: number;
  /** Meilleur score du mode Service. */
  meilleurService: number;
  /** Par code de cible, le meilleur nombre de copies parfaites en Défi. */
  defis: Record<string, number>;
  /** Version du format, pour pouvoir migrer un jour sans tout perdre. */
  version: 1;
}

export function carnetVide(): Carnet {
  return {
    codes: [],
    signatures: [],
    meilleurScore: 0,
    meilleureSerie: 0,
    livrees: 0,
    parfaits: 0,
    palierMax: 1,
    meilleurService: 0,
    defis: {},
    version: 1,
  };
}

/**
 * Relit un carnet venu du stockage. Tout champ absent ou abîmé reprend sa
 * valeur neuve : perdre un badge est désagréable, mais un écran blanc parce
 * qu'une clé manque l'est bien davantage.
 */
export function relireCarnet(brut: unknown): Carnet {
  const vide = carnetVide();
  if (typeof brut !== 'object' || brut === null) return vide;
  const o = brut as Record<string, unknown>;
  const listeDeTextes = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  const nombre = (v: unknown, defaut: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? v : defaut;
  const defis: Record<string, number> = {};
  if (typeof o.defis === 'object' && o.defis !== null) {
    for (const [cle, valeur] of Object.entries(o.defis as Record<string, unknown>)) {
      if (typeof valeur === 'number' && Number.isFinite(valeur)) defis[cle] = valeur;
    }
  }
  return {
    codes: listeDeTextes(o.codes),
    signatures: listeDeTextes(o.signatures).filter((cle) => recetteDe(cle) !== undefined),
    meilleurScore: nombre(o.meilleurScore, 0),
    meilleureSerie: nombre(o.meilleureSerie, 0),
    livrees: nombre(o.livrees, 0),
    parfaits: nombre(o.parfaits, 0),
    palierMax: Math.max(1, nombre(o.palierMax, 1)),
    meilleurService: nombre(o.meilleurService, 0),
    defis,
    version: 1,
  };
}

export interface Depot {
  gateau: Gateau;
  bulletin: Bulletin;
  /** Clé de la recette écrite à la main, si la commande en était une. */
  recette?: string;
}

/** Range une livraison au carnet. Rend le même carnet si elle n'y ajoute rien. */
export function deposer(carnet: Carnet, depot: Depot): Carnet {
  const livrees = carnet.livrees + 1;
  if (!depot.bulletin.parfait) {
    return { ...carnet, livrees };
  }
  const code = coder(depot.gateau);
  const codes = carnet.codes.includes(code) ? carnet.codes : [...carnet.codes, code];
  const signatures =
    depot.recette && !carnet.signatures.includes(depot.recette)
      ? [...carnet.signatures, depot.recette]
      : carnet.signatures;
  return {
    ...carnet,
    livrees,
    parfaits: carnet.parfaits + 1,
    codes,
    signatures,
  };
}

export interface FinDePartie {
  mode: Mode;
  score: number;
  meilleureSerie: number;
  palier: number;
  /** En Défi : le code de la cible et le nombre de copies parfaites. */
  defi?: { code: string; copies: number };
}

export function cloturer(carnet: Carnet, fin: FinDePartie): Carnet {
  const defis = { ...carnet.defis };
  if (fin.defi) {
    defis[fin.defi.code] = Math.max(defis[fin.defi.code] ?? 0, fin.defi.copies);
  }
  return {
    ...carnet,
    meilleurScore: fin.mode === 'carriere' ? Math.max(carnet.meilleurScore, fin.score) : carnet.meilleurScore,
    meilleurService: fin.mode === 'service' ? Math.max(carnet.meilleurService, fin.score) : carnet.meilleurService,
    meilleureSerie: Math.max(carnet.meilleureSerie, fin.meilleureSerie),
    palierMax: Math.max(carnet.palierMax, fin.palier),
    defis,
  };
}

export interface Badge {
  cle: string;
  nom: string;
  condition: string;
  obtenu: boolean;
  /** Avancement de 0 à 1, pour montrer qu'on s'en approche. */
  avancement: number;
}

function badge(cle: string, nom: string, condition: string, fait: number, seuil: number): Badge {
  return {
    cle,
    nom,
    condition,
    obtenu: fait >= seuil,
    avancement: seuil <= 0 ? 1 : Math.min(1, fait / seuil),
  };
}

/**
 * Les badges se déduisent, ils ne se stockent pas.
 *
 * Ils sont rangés du plus accessible au plus lointain : c'est la liste qu'on
 * lit de haut en bas quand on cherche quoi faire ensuite, et elle n'a
 * d'intérêt que si le prochain objectif est le premier non coché.
 */
export function badges(carnet: Carnet): Badge[] {
  return [
    badge('premier', 'Premier client', 'Livrer un gâteau', carnet.livrees, 1),
    badge('sans-faute', 'Sans faute', 'Un gâteau parfait', carnet.parfaits, 1),
    badge('douzaine', 'La douzaine', 'Douze gâteaux livrés', carnet.livrees, 12),
    badge('serie-cinq', 'Coup de chauffe', 'Cinq parfaits d’affilée', carnet.meilleureSerie, 5),
    badge('carnet-dix', 'Carnet ouvert', 'Dix recettes distinctes', carnet.codes.length, 10),
    badge('palier-cinq', 'Chef de partie', 'Atteindre le palier 5', carnet.palierMax, 5),
    badge('serie-dix', 'Main sûre', 'Dix parfaits d’affilée', carnet.meilleureSerie, 10),
    badge('carnet-cinquante', 'Carnet fourni', 'Cinquante recettes distinctes', carnet.codes.length, 50),
    badge('signatures', 'Le carnet du chef', 'Réussir les douze recettes de la maison', carnet.signatures.length, RECETTES.length),
    badge('palier-dix', 'Mémoire du chef', 'Atteindre le dixième palier', carnet.palierMax, 10),
    badge('score', 'Chiffre d’affaires', 'Cinquante mille points en carrière', carnet.meilleurScore, 50000),
    badge('centaine', 'La centaine', 'Cent gâteaux livrés', carnet.livrees, 100),
  ];
}

/** Combien de badges sont acquis, sur combien. Pour le bandeau du carnet. */
export function scoreBadges(carnet: Carnet): { obtenus: number; total: number } {
  const liste = badges(carnet);
  return { obtenus: liste.filter((b) => b.obtenu).length, total: liste.length };
}
