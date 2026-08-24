/**
 * Le contour des six moules, en mathématiques plutôt qu'en fichiers.
 *
 * Chaque forme est une fonction polaire : un rayon pour un angle. C'est
 * pourquoi il n'y a pas une seule image dans ce dépôt — un cœur à trente-deux
 * points et un cœur à deux cent cinquante-six sont la même équation, et l'on
 * peut donc dessiner petit dans une carte de commande et grand dans la vitrine
 * sans que rien ne crénèle.
 *
 * Le repère est centré en (0, 0) et le rayon vaut au plus 1. La mise à
 * l'échelle, l'aplatissement de la perspective et l'épaisseur des étages sont
 * l'affaire de celui qui peint, pas de celui qui décrit.
 */

import type { Forme } from './gateau';

export interface Point {
  x: number;
  y: number;
}

/** Combien de points suffisent pour qu'aucune facette ne se voie à la taille de la vitrine. */
export const POINTS_PAR_DEFAUT = 96;

/** Un carré aux angles adoucis, en polaire : la norme infinie, arrondie. */
function rayonCarre(angle: number): number {
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  // L'exposant règle l'arrondi des coins : 4 donne un moule à cake, pas une boîte.
  return 1 / Math.pow(Math.pow(c, 4) + Math.pow(s, 4), 1 / 4);
}

/**
 * Le cœur. La courbe classique en (1 - sin θ) donne une pointe vers le bas et
 * deux bosses en haut ; on la retourne et on la resserre pour qu'elle tienne
 * dans le disque unité.
 */
function pointCoeur(t: number): Point {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return { x: x / 17, y: -y / 17 };
}

/**
 * Cinq branches. Le creux à 0,44 est ce qui la distingue d'une fleur à cinq
 * pétales — au-dessus de 0,6, les deux moules ne se reconnaissent plus l'un de
 * l'autre sur une carte de commande de la taille d'un timbre.
 */
function rayonEtoile(angle: number): number {
  const branches = 5;
  const tour = Math.PI * 2;
  // Le modulo de JavaScript garde le signe de son opérande : sans ce recadrage,
  // toute la moitié gauche de l'étoile sort à l'envers.
  let phase = ((angle + Math.PI / 2) * branches) % tour;
  if (phase < 0) phase += tour;
  const dent = Math.abs(phase - Math.PI) / Math.PI; // 1 sur la pointe, 0 dans le creux
  return 0.44 + 0.56 * dent;
}

/** Six pétales, obtenus par une simple ondulation du rayon. */
function rayonFleur(angle: number): number {
  return 0.76 + 0.24 * Math.cos(6 * angle);
}

/** Trois lobes. L'exposant creuse les entre-lobes sans les rendre coupants. */
function rayonTrefle(angle: number): number {
  const lobe = Math.abs(Math.cos(1.5 * (angle - Math.PI / 2)));
  return 0.6 + 0.4 * Math.pow(lobe, 0.7);
}

/**
 * Le losange : la même famille que le carré adouci, avec un exposant sous 2.
 * À 1,3 les côtés restent légèrement bombés — un losange à côtés parfaitement
 * droits a des pointes si fines qu'elles disparaissent en vignette.
 */
function rayonLosange(angle: number): number {
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  return 1 / Math.pow(Math.pow(c, 1.3) + Math.pow(s, 1.3), 1 / 1.3);
}

/**
 * La lune : un disque moins un autre disque, et le seul contour du catalogue
 * qui soit franchement concave.
 *
 * Elle n'est pas donnée par un rayon — une fonction polaire ne peut pas décrire
 * un croissant, dont certains angles coupent le bord deux fois. On construit
 * donc le tour à la main : l'arc extérieur là où il sort du disque intérieur,
 * puis l'arc intérieur parcouru en sens inverse. Les deux jonctions tombent sur
 * les pointes du croissant, et un test vérifie qu'elles se rejoignent.
 *
 * C'est aussi le meilleur cas d'épreuve pour `aretesDuBas` : sur un croissant,
 * la silhouette basse est en deux morceaux séparés par le creux, et la règle de
 * la normale les trouve tous les deux sans savoir ce qu'est un croissant.
 */
const LUNE = { decalage: 0.42, rayonInterieur: 0.78 };

function pointsLune(n: number): Point[] {
  const { decalage: d, rayonInterieur: r } = LUNE;

  // Où l'arc extérieur entre dans le disque intérieur, et réciproquement.
  const thetaCoupe = Math.acos((1 + d * d - r * r) / (2 * d));
  const phiCoupe = Math.acos((r * r + d * d - 1) / (2 * r * d));

  // Deux tiers des points pour l'arc extérieur, qui est le plus long. Les deux
  // pointes appartiennent à cet arc ; l'arc intérieur ne prend donc que ce qui
  // est strictement entre elles, sans quoi le contour porterait deux points
  // doubles et l'extrusion y ferait une arête de largeur nulle.
  const nExterieur = Math.max(4, Math.min(n - 3, Math.round((n * 2) / 3)));
  const nInterieur = n - nExterieur;
  const points: Point[] = [];

  for (let i = 0; i < nExterieur; i += 1) {
    const t = thetaCoupe + (i / (nExterieur - 1)) * (2 * Math.PI - 2 * thetaCoupe);
    points.push({ x: Math.cos(t), y: Math.sin(t) });
  }
  for (let i = 1; i <= nInterieur; i += 1) {
    const t = 2 * Math.PI - phiCoupe - (i / (nInterieur + 1)) * (2 * Math.PI - 2 * phiCoupe);
    points.push({ x: d + r * Math.cos(t), y: r * Math.sin(t) });
  }
  return points;
}

/**
 * Le contour d'une forme, en points, dans le sens trigonométrique.
 * Le premier point n'est pas répété à la fin : la fermeture est implicite.
 */
export function contour(forme: Forme, points: number = POINTS_PAR_DEFAUT): Point[] {
  const n = Math.max(8, Math.floor(points));
  const bruts: Point[] = forme === 'lune' ? pointsLune(n) : [];

  if (forme !== 'lune') {
    for (let i = 0; i < n; i += 1) {
      const t = (i / n) * Math.PI * 2;
      if (forme === 'coeur') {
        bruts.push(pointCoeur(t));
        continue;
      }
      const r =
        forme === 'rond'
          ? 1
          : forme === 'carre'
            ? rayonCarre(t)
            : forme === 'etoile'
              ? rayonEtoile(t)
              : forme === 'fleur'
                ? rayonFleur(t)
                : forme === 'losange'
                  ? rayonLosange(t)
                  : rayonTrefle(t);
      bruts.push({ x: Math.cos(t) * r, y: Math.sin(t) * r });
    }
  }

  // Recentré horizontalement d'abord. Les six premiers moules sont symétriques
  // et n'y gagnent rien, mais la lune a toute sa matière du même côté : sans
  // recentrage elle sortirait de son emplacement sur le tapis, et l'on aurait
  // cherché le défaut dans le dessin plutôt que dans le contour.
  const minX = bruts.reduce((m, p) => Math.min(m, p.x), Number.POSITIVE_INFINITY);
  const maxX = bruts.reduce((m, p) => Math.max(m, p.x), Number.NEGATIVE_INFINITY);
  const milieu = (minX + maxX) / 2;
  const centres = milieu === 0 ? bruts : bruts.map((p) => ({ x: p.x - milieu, y: p.y }));

  // Ramené au disque unité, toujours. Trois contours débordent naturellement —
  // le cœur, dont la courbe classique n'est pas normée, le carré adouci, qui
  // sort de 19 % dans ses coins, et le losange. Les normaliser tous met les huit
  // moules au même encombrement, ce qui est précisément ce qu'on veut d'un
  // emplacement de tapis : un cœur et un rond y occupent la même place.
  const plusLoin = centres.reduce((max, p) => Math.max(max, Math.hypot(p.x, p.y)), 0);
  if (plusLoin <= 0) return centres;
  const k = 1 / plusLoin;
  return centres.map((p) => ({ x: p.x * k, y: p.y * k }));
}

/**
 * Les arêtes du bas, celles qui font la tranche quand on extrude l'étage vers
 * le bas. La normale sortante d'une arête d'un contour parcouru dans le sens
 * trigonométrique est (dy, -dx) ; celles dont la composante verticale descend
 * sont exactement la silhouette inférieure.
 *
 * Ce détour évite un test de convexité : une étoile a cinq silhouettes basses
 * distinctes, et la règle les trouve toutes sans le savoir.
 */
export function aretesDuBas(points: readonly Point[]): [Point, Point][] {
  const arêtes: [Point, Point][] = [];
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i] as Point;
    const b = points[(i + 1) % points.length] as Point;
    const normaleY = -(b.x - a.x);
    if (normaleY > 0) arêtes.push([a, b]);
  }
  return arêtes;
}

/** L'encombrement d'un contour. Sert à centrer un dessin sans le déformer. */
export function cadre(points: readonly Point[]): { minX: number; maxX: number; minY: number; maxY: number } {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, maxX, minY, maxY };
}

/**
 * Un point est-il dans le contour ? Lancer de rayon, comptage des croisements.
 * Sert à semer des décors sur le dessus d'un gâteau sans qu'aucun ne dépasse,
 * quelle que soit la forme du moule.
 */
export function dedans(points: readonly Point[], x: number, y: number): boolean {
  let dedansOuPas = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const a = points[i] as Point;
    const b = points[j] as Point;
    const traverse = a.y > y !== b.y > y;
    if (traverse && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) {
      dedansOuPas = !dedansOuPas;
    }
  }
  return dedansOuPas;
}
