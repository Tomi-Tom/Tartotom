/**
 * Le carnet : ce qui reste d'une partie à l'autre.
 *
 * Il ne garde des gâteaux que les **parfaits**, et sous leur forme de code —
 * huit caractères par entrée. Un carnet de quatre cents recettes pèse donc
 * quatre kilo-octets, ce qui tient sans effort dans le stockage du navigateur
 * et se recopie en entier dans un message si l'envie prend.
 *
 * Il garde aussi la progression : combien d'étoiles à chaque service, quel
 * meilleur score, quelles recettes de la maison sont faites. C'est ce qui
 * ouvre les services suivants, et c'est donc la seule chose du jeu qu'on
 * regrette vraiment de perdre.
 *
 * Les badges ne sont pas stockés : ils se déduisent du carnet à chaque
 * affichage. C'est plus lent d'un cheveu et cela supprime la classe de bogue où
 * un badge obtenu par un ancien barème survit à un changement de règle.
 */

import { coder } from './code';
import type { Gateau } from './gateau';
import type { Bulletin } from './note';
import type { Mode } from './partie';
import { RECETTES, recetteDe } from './recettes';
import { DERNIER_SERVICE, SERVICES, nuitOuverte, serviceOuvert, totalEtoiles } from './services';

/** Ce qu'on retient d'un service joué. */
export interface Trace {
  etoiles: number;
  score: number;
}

export interface Carnet {
  /** Codes des gâteaux parfaits distincts, dans l'ordre où on les a trouvés. */
  codes: string[];
  /** Clés des recettes écrites à la main déjà réussies. */
  signatures: string[];
  /** Par numéro de service, le meilleur résultat obtenu. */
  services: Record<number, Trace>;
  meilleureSerie: number;
  livrees: number;
  parfaits: number;
  jetes: number;
  /** Meilleur score de la nuit blanche. */
  meilleureNuit: number;
  /** Par code de cible, le meilleur nombre de copies parfaites en Défi. */
  defis: Record<string, number>;
  /** Les bulles du didacticiel déjà vues, pour ne pas les remontrer. */
  appris: string[];
  /** Version du format, pour pouvoir migrer un jour sans tout perdre. */
  version: 2;
}

export function carnetVide(): Carnet {
  return {
    codes: [],
    signatures: [],
    services: {},
    meilleureSerie: 0,
    livrees: 0,
    parfaits: 0,
    jetes: 0,
    meilleureNuit: 0,
    defis: {},
    appris: [],
    version: 2,
  };
}

function listeDeTextes(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

function nombre(v: unknown, defaut: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : defaut;
}

/**
 * Relit un carnet venu du stockage.
 *
 * Tout champ absent ou abîmé reprend sa valeur neuve : perdre un badge est
 * désagréable, mais un écran blanc parce qu'une clé manque l'est bien
 * davantage.
 *
 * Le format 1 — celui de la toute première version, qui n'avait ni services ni
 * étoiles — se relit sans rien perdre de ce qu'il contenait : les recettes, les
 * signatures, les compteurs. La progression par services repart de zéro, parce
 * qu'elle n'existait pas et qu'aucune conversion honnête n'est possible.
 */
export function relireCarnet(brut: unknown): Carnet {
  const vide = carnetVide();
  if (typeof brut !== 'object' || brut === null || Array.isArray(brut)) return vide;
  const o = brut as Record<string, unknown>;

  const services: Record<number, Trace> = {};
  if (typeof o.services === 'object' && o.services !== null) {
    for (const [cle, valeur] of Object.entries(o.services as Record<string, unknown>)) {
      const numero = Number.parseInt(cle, 10);
      if (!Number.isInteger(numero) || numero < 1 || numero > DERNIER_SERVICE) continue;
      if (typeof valeur !== 'object' || valeur === null) continue;
      const t = valeur as Record<string, unknown>;
      services[numero] = {
        etoiles: Math.min(3, Math.max(0, Math.round(nombre(t.etoiles, 0)))),
        score: Math.max(0, nombre(t.score, 0)),
      };
    }
  }

  const defis: Record<string, number> = {};
  if (typeof o.defis === 'object' && o.defis !== null) {
    for (const [cle, valeur] of Object.entries(o.defis as Record<string, unknown>)) {
      if (typeof valeur === 'number' && Number.isFinite(valeur)) defis[cle] = valeur;
    }
  }

  return {
    codes: listeDeTextes(o.codes),
    signatures: listeDeTextes(o.signatures).filter((cle) => recetteDe(cle) !== undefined),
    services,
    meilleureSerie: nombre(o.meilleureSerie, 0),
    livrees: nombre(o.livrees, 0),
    parfaits: nombre(o.parfaits, 0),
    jetes: nombre(o.jetes, 0),
    // Le format 1 appelait cela `meilleurService` : la valeur est reprise.
    meilleureNuit: nombre(o.meilleureNuit, nombre(o.meilleurService, 0)),
    defis,
    appris: listeDeTextes(o.appris),
    version: 2,
  };
}

export interface Depot {
  gateau: Gateau;
  bulletin: Bulletin;
  /** Clé de la recette écrite à la main, si la commande en était une. */
  recette?: string;
}

/** Range une livraison au carnet. */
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
  return { ...carnet, livrees, parfaits: carnet.parfaits + 1, codes, signatures };
}

export function noterJete(carnet: Carnet): Carnet {
  return { ...carnet, jetes: carnet.jetes + 1 };
}

export function retenirLecon(carnet: Carnet, cle: string): Carnet {
  return carnet.appris.includes(cle) ? carnet : { ...carnet, appris: [...carnet.appris, cle] };
}

export interface FinDePartie {
  mode: Mode;
  score: number;
  meilleureSerie: number;
  /** En Service : le numéro et les étoiles gagnées. */
  service?: { numero: number; etoiles: number };
  /** En Défi : le code de la cible et le nombre de copies parfaites. */
  defi?: { code: string; copies: number };
}

/**
 * Clôt une partie.
 *
 * On ne garde jamais que le meilleur, et **étoiles d'abord** : un service
 * rejoué pour trois étoiles avec un score plus faible que la fois où l'on avait
 * bâclé pour aller vite doit compter comme un progrès, pas comme un recul.
 */
export function cloturer(carnet: Carnet, fin: FinDePartie): Carnet {
  const services = { ...carnet.services };
  if (fin.service) {
    const avant = services[fin.service.numero];
    const meilleur =
      !avant || fin.service.etoiles > avant.etoiles
        ? { etoiles: fin.service.etoiles, score: fin.score }
        : {
            etoiles: avant.etoiles,
            score: fin.service.etoiles === avant.etoiles ? Math.max(avant.score, fin.score) : avant.score,
          };
    services[fin.service.numero] = meilleur;
  }

  const defis = { ...carnet.defis };
  if (fin.defi) {
    defis[fin.defi.code] = Math.max(defis[fin.defi.code] ?? 0, fin.defi.copies);
  }

  return {
    ...carnet,
    services,
    defis,
    meilleureNuit: fin.mode === 'nuit' ? Math.max(carnet.meilleureNuit, fin.score) : carnet.meilleureNuit,
    meilleureSerie: Math.max(carnet.meilleureSerie, fin.meilleureSerie),
  };
}

/** Les étoiles par service, sous la forme que `services.ts` attend. */
export function etoilesParService(carnet: Carnet): Record<number, number> {
  const table: Record<number, number> = {};
  for (const [cle, trace] of Object.entries(carnet.services)) {
    table[Number.parseInt(cle, 10)] = trace.etoiles;
  }
  return table;
}

export function serviceJouable(carnet: Carnet, numero: number): boolean {
  return serviceOuvert(numero, etoilesParService(carnet));
}

export function nuitJouable(carnet: Carnet): boolean {
  return nuitOuverte(etoilesParService(carnet));
}

/** Le service le plus haut atteint, pour les badges et le bandeau d'accueil. */
export function serviceMax(carnet: Carnet): number {
  const faits = Object.keys(carnet.services).map((c) => Number.parseInt(c, 10));
  return faits.length === 0 ? 1 : Math.max(...faits);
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
 * lit de haut en bas quand on cherche quoi faire ensuite, et elle n'a d'intérêt
 * que si le prochain objectif est le premier non coché.
 */
export function badges(carnet: Carnet): Badge[] {
  const etoiles = totalEtoiles(etoilesParService(carnet));
  const troisEtoiles = Object.values(carnet.services).filter((t) => t.etoiles === 3).length;
  return [
    badge('premier', 'Premier client', 'Livrer un gâteau', carnet.livrees, 1),
    badge('sans-faute', 'Sans faute', 'Un gâteau parfait', carnet.parfaits, 1),
    badge('journee', 'Une journée', 'Terminer un service', etoiles.obtenues, 1),
    badge('douzaine', 'La douzaine', 'Douze gâteaux livrés', carnet.livrees, 12),
    badge('serie-cinq', 'Coup de chauffe', 'Cinq parfaits d’affilée', carnet.meilleureSerie, 5),
    badge('carnet-dix', 'Carnet ouvert', 'Dix recettes distinctes', carnet.codes.length, 10),
    badge('propre', 'Le tri sélectif', 'Jeter dix gâteaux ratés plutôt que les servir', carnet.jetes, 10),
    badge('etoiles-douze', 'Douze étoiles', 'Douze étoiles, tous services confondus', etoiles.obtenues, 12),
    badge('serie-dix', 'Main sûre', 'Dix parfaits d’affilée', carnet.meilleureSerie, 10),
    badge('carnet-cinquante', 'Carnet fourni', 'Cinquante recettes distinctes', carnet.codes.length, 50),
    badge('signatures', 'Le carnet du chef', 'Réussir les douze recettes de la maison', carnet.signatures.length, RECETTES.length),
    badge('parfait-partout', 'Trois étoiles partout', `Trois étoiles aux ${SERVICES.length} services`, troisEtoiles, SERVICES.length),
    badge('centaine', 'La centaine', 'Cent gâteaux livrés', carnet.livrees, 100),
  ];
}

/** Combien de badges sont acquis, sur combien. Pour le bandeau du carnet. */
export function scoreBadges(carnet: Carnet): { obtenus: number; total: number } {
  const liste = badges(carnet);
  return { obtenus: liste.filter((b) => b.obtenu).length, total: liste.length };
}
