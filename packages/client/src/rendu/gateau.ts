/**
 * Peindre un gâteau.
 *
 * Une seule fonction sert partout — la vitrine, la carte de commande, le
 * carnet, l'atelier — et c'est délibéré : un gâteau qui ne se ressemblerait pas
 * d'un écran à l'autre rendrait la comparaison impossible, et comparer est tout
 * ce que le joueur fait.
 *
 * Le volume est obtenu par une extrusion vers le bas : on trace le dessus de
 * l'étage aplati en perspective, on le recopie plus bas, et l'on remplit la
 * bande entre les deux. La bande se construit à partir des seules arêtes dont
 * la normale descend — c'est `aretesDuBas` — ce qui donne une tranche correcte
 * pour une étoile ou un trèfle sans qu'on ait à savoir qu'ils sont concaves.
 *
 * Rien n'est chargé. Pas une image, pas une police à empattements exotiques :
 * six équations de contour et une palette.
 */

import type { Cuisson, Decor, Finition, Forme, Gateau, Parfum, Point } from '@tartopom/engine';
import {
  DECORS,
  GARNITURE_TEINTES,
  MAISON,
  MOTIF_PARFUM,
  aretesDuBas,
  contour,
  dedans,
  melanger,
  nuancer,
  teintesCuites,
  couleurGlacage,
  versRvb,
} from '@tartopom/engine';
import { POLICE_TEXTE } from './polices';

export interface Cadre {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

export interface OptionsGateau {
  /** Poser une assiette sous le gâteau. */
  assiette?: boolean;
  /** Une ombre portée au sol. */
  ombre?: boolean;
  /** Nombre de points du contour. Moins pour une vignette, plus pour la vitrine. */
  points?: number;
  /** Opacité globale, pour les apparitions et les disparitions. */
  opacite?: number;
  /** Fait pencher le gâteau, en radians. Sert au moment où il tombe dans la vitrine. */
  penche?: number;
  /**
   * Écrire le signe de chaque parfum sur sa tranche, et celui du glaçage sur le
   * dessus.
   *
   * Le jeu demande de comparer des teintes — fraise contre framboise, pistache
   * contre citron — ce qui le rend injouable à qui a une vision des couleurs
   * différente. Le signe est peint **sur le gâteau**, et pas seulement sur les
   * boutons, parce que ce qu'il faut comparer, c'est la carte de commande et la
   * vitrine : mettre le repère d'un seul côté ne servirait à rien.
   */
  motifs?: boolean;
}

/** Aplatissement de la perspective : 1 serait vu de dessus, 0 de profil. */
const APLATI = 0.42;
/** Hauteur d'un étage, en fraction du rayon. */
const ETAGE = 0.34;
/** Hauteur d'une couche de garniture. */
const GARNITURE = 0.085;
/** De combien chaque étage rétrécit par rapport à celui du dessous. */
const RETRAIT = 0.07;

/**
 * Le contour et son ancre, calculés une fois par forme.
 *
 * `contour` refait de la trigonométrie et `ancrer` balaie une grille de six
 * cent vingt-cinq points : à soixante images par seconde, avec trois moules sur
 * le tapis, trois cartes de commande et la file d'attente, cela faisait plus de
 * trois cent mille opérations par image pour un résultat qui ne change jamais.
 * Les deux ne dépendent que de la forme et du nombre de points demandés.
 */
const CONTOURS = new Map<string, Point[]>();
const ANCRES = new Map<string, Point>();

function contourCache(forme: Forme, points: number): Point[] {
  const cle = `${forme}:${points}`;
  let trouve = CONTOURS.get(cle);
  if (!trouve) {
    trouve = contour(forme, points);
    CONTOURS.set(cle, trouve);
  }
  return trouve;
}

function ancreCache(forme: Forme, points: readonly Point[]): Point {
  let trouve = ANCRES.get(forme);
  if (!trouve) {
    trouve = ancrer(points);
    ANCRES.set(forme, trouve);
  }
  return trouve;
}

/** Un hasard sans état, stable pour un même couple (graine, rang). */
function bruit(graine: number, rang: number): number {
  const x = Math.sin(graine * 127.1 + rang * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function tracer(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): void {
  points.forEach((p, i) => {
    const x = cx + p.x * rx;
    const y = cy + p.y * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

/**
 * La silhouette exacte d'une dalle extrudée : le dessus par le haut, la tranche
 * par le bas, et les deux raccords verticaux là où l'un cède la place à l'autre.
 *
 * Naïvement, on tracerait le contour du dessus **et** celui du dessous ; le
 * second passerait alors en travers du gâteau, puisque sa moitié supérieure est
 * à l'intérieur de la matière. Ici l'on parcourt les arêtes dans l'ordre en
 * prenant chacune à sa propre hauteur : quand la classe change, le point est
 * visité deux fois, ce qui écrit le raccord vertical tout seul.
 */
function cheminSilhouette(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  hauteur: number,
): void {
  const n = points.length;
  const versLeBas = (i: number): boolean => {
    const a = points[i] as Point;
    const b = points[(i + 1) % n] as Point;
    return -(b.x - a.x) > 0;
  };
  const place = (i: number, enBas: boolean) => ({
    x: cx + (points[i] as Point).x * rx,
    y: cy + (points[i] as Point).y * ry + (enBas ? hauteur : 0),
  });

  ctx.beginPath();
  for (let i = 0; i < n; i += 1) {
    const enBas = versLeBas(i);
    const a = place(i, enBas);
    const b = place((i + 1) % n, enBas);
    if (i === 0) ctx.moveTo(a.x, a.y);
    else ctx.lineTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.closePath();
}

/**
 * Un étage : la tranche, puis le dessus, puis **le trait**.
 *
 * La tranche et le dessous sont peints en deux appels séparés plutôt qu'en un
 * seul chemin. Avec la règle de remplissage par défaut, deux sous-chemins de
 * sens opposés se soustraient l'un l'autre, et l'on obtiendrait un trou au
 * milieu de l'étage sans jamais comprendre pourquoi.
 *
 * ── Le trait, et pourquoi il n'était pas là ───────────────────────────────
 *
 * Un gâteau roulait sur le tapis **sans aucun contour**. Une mie vanille
 * `#f7e2ad` sur le halo de la vitrine `#f6ecd9` donne **1,09:1** : à cette
 * distance-là, le gâteau n'est pas discret, il est absent. Et aucun fond ne
 * peut sauver huit parfums dont la luminance va de 9 % à 77 % — assombrir la
 * scène pour la vanille perdrait le chocolat.
 *
 * La lisibilité passe donc par le **trait**, jamais par le fond. Cerné d'encre,
 * le même gâteau vanille est à 13,4:1 sur son propre contour, le chocolat aussi,
 * et le registre y gagne : un objet cerné est un objet dessiné, pas un rendu.
 */
function dessinerDalle(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  hauteur: number,
  couleurDessus: string,
  couleurTranche: string,
  trait = 0,
): void {
  ctx.fillStyle = couleurTranche;

  ctx.beginPath();
  tracer(ctx, points, cx, cy + hauteur, rx, ry);
  ctx.fill();

  ctx.beginPath();
  for (const [a, b] of aretesDuBas(points)) {
    const ax = cx + a.x * rx;
    const ay = cy + a.y * ry;
    const bx = cx + b.x * rx;
    const by = cy + b.y * ry;
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx, by + hauteur);
    ctx.lineTo(ax, ay + hauteur);
    ctx.closePath();
  }
  ctx.fill();

  ctx.beginPath();
  tracer(ctx, points, cx, cy, rx, ry);
  ctx.fillStyle = couleurDessus;
  ctx.fill();

  if (trait > 0) {
    ctx.save();
    ctx.strokeStyle = MAISON.encre;
    ctx.lineJoin = 'round';
    ctx.lineWidth = trait;
    cheminSilhouette(ctx, points, cx, cy, rx, ry, hauteur);
    ctx.stroke();
    // Le rim du dessus : c'est lui qui sépare un étage du suivant. Plus fin et
    // plus doux que la silhouette, sans quoi la pile se lit comme un grillage.
    ctx.globalAlpha *= 0.5;
    ctx.lineWidth = trait * 0.8;
    ctx.beginPath();
    tracer(ctx, points, cx, cy, rx, ry);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Le signe d'un parfum, posé au centre d'une surface.
 *
 * Il se peint en clair sur les teintes sombres et en sombre sur les claires,
 * parce qu'un signe qu'on ne distingue pas ne sert à personne — et que le
 * réglage existe précisément pour ceux qui ne peuvent pas s'en remettre à la
 * teinte.
 */
function ecrireMotif(
  ctx: CanvasRenderingContext2D,
  signe: string,
  x: number,
  y: number,
  taille: number,
  fond: string,
): void {
  if (taille < 5) return;
  const clair = versRvb(fond).reduce((a, b) => a + b, 0) > 400;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(taille)}px ${POLICE_TEXTE}`;
  ctx.fillStyle = clair ? 'rgba(40,24,32,0.62)' : 'rgba(255,255,255,0.78)';
  ctx.fillText(signe, x, y);
  ctx.restore();
}

/** Le contour d'un glaçage ondulé : le même, avec une houle qui suit le bord. */
function onduler(points: readonly Point[], amplitude: number): Point[] {
  return points.map((p, i) => {
    const k = 1 + amplitude * Math.sin((i / points.length) * Math.PI * 2 * 9);
    return { x: p.x * k, y: p.y * k };
  });
}

/**
 * Des positions sur le dessus du gâteau, dedans à coup sûr — **motif compris**.
 *
 * La spirale d'angle d'or répartit sans grumeaux et sans tirage au sort. Mais
 * n'accepter un emplacement que si son *centre* tombe dans le contour ne suffit
 * pas : sur la lune, des perles se posaient à cheval sur la lèvre intérieure du
 * croissant et pendaient dans le vide. `marge` est la demi-taille du motif,
 * ramenée au repère unité ; on exige que les huit voisins à cette distance
 * soient dedans eux aussi.
 *
 * Le budget d'essais est large, parce qu'une forme concave rejette beaucoup :
 * avec l'ancien budget, une lune rendait douze places sur seize demandées, donc
 * un quart de décor en moins que le même gâteau rond, sans que rien ne le dise.
 */
export function semerDessus(
  points: readonly Point[],
  combien: number,
  graine: number,
  marge = 0,
): Point[] {
  const or = Math.PI * (3 - Math.sqrt(5));
  const voisins: [number, number][] =
    marge <= 0
      ? [[0, 0]]
      : [
          [0, 0],
          [marge, 0],
          [-marge, 0],
          [0, marge],
          [0, -marge],
          [marge * 0.71, marge * 0.71],
          [-marge * 0.71, marge * 0.71],
          [marge * 0.71, -marge * 0.71],
          [-marge * 0.71, -marge * 0.71],
        ];

  // On balaie le disque **une fois**, entièrement, puis on garde. L'ancienne
  // version liait le rayon au nombre demandé, si bien qu'en insistant elle
  // s'éloignait du gâteau au lieu d'y chercher : sur la lune, cinq places
  // demandées en rendaient trois, et personne ne le voyait.
  const budget = Math.max(120, combien * 60);
  const valides: Point[] = [];
  for (let i = 0; i < budget; i += 1) {
    const rayon = 0.86 * Math.sqrt((i + 0.5) / budget);
    const angle = i * or + graine * 0.618;
    const p = { x: Math.cos(angle) * rayon, y: Math.sin(angle) * rayon };
    if (voisins.every(([dx, dy]) => dedans(points, p.x + dx, p.y + dy))) valides.push(p);
  }

  if (valides.length <= combien) return valides;

  // Un point sur k, pour rester réparti : prendre les premiers les tasserait
  // tous au centre, puisque la spirale part du milieu.
  const pas = valides.length / combien;
  return Array.from({ length: combien }, (_, i) => valides[Math.floor(i * pas)] as Point);
}

/**
 * Le point le plus « à l'intérieur » d'un contour, où planter un objet unique.
 *
 * La cerise et la bougie étaient posées au centre du repère. Or le centre d'un
 * croissant est **dans son trou** : sur la lune, les deux flottaient au-dessus
 * du vide, exactement à l'ouverture du C. Les six autres formes s'en tiraient
 * par chance, pas par construction.
 *
 * On cherche donc le pôle d'inaccessibilité : parmi les points d'une grille qui
 * sont dedans, celui dont la distance au bord est la plus grande. Sur le
 * croissant il tombe au milieu du bras épais, ce qui est exactement l'endroit
 * où l'on planterait une bougie.
 */
export function ancrer(points: readonly Point[]): Point {
  let meilleur = { x: 0, y: 0 };
  let meilleureDistance = -1;
  const PAS = 24;

  for (let i = 0; i <= PAS; i += 1) {
    for (let j = 0; j <= PAS; j += 1) {
      const x = -1 + (2 * i) / PAS;
      const y = -1 + (2 * j) / PAS;
      if (!dedans(points, x, y)) continue;
      let plusProche = Number.POSITIVE_INFINITY;
      for (const p of points) {
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < plusProche) plusProche = d;
      }
      if (plusProche > meilleureDistance) {
        meilleureDistance = plusProche;
        meilleur = { x, y };
      }
    }
  }
  return meilleur;
}

/**
 * Le tour du gâteau, à quelques pas réguliers.
 *
 * C'est le registre qui manquait : cinq décors sur huit étaient « quelques
 * petites choses semées par la même spirale », si bien qu'à la taille d'une
 * carte de commande il fallait compter des taches pour les distinguer. Un décor
 * qui suit le contour change la **silhouette** et non la texture — c'est la
 * seule information qui survive à quarante pixels, et cela fait enfin travailler
 * les huit moules dans le décor.
 */
export function surLeTour(
  points: readonly Point[],
  combien: number,
  ancre: Point,
  rentre = 0.13,
): Point[] {
  const places: Point[] = [];
  for (let i = 0; i < combien; i += 1) {
    const rang = Math.floor((i * points.length) / combien);
    const ici = points[rang];
    const avant = points[(rang - 1 + points.length) % points.length];
    const apres = points[(rang + 1) % points.length];
    if (!ici || !avant || !apres) continue;

    // On rentre le long de la **normale locale**, jamais vers le centre du
    // repère : sur un croissant, le centre est dans le trou, et ramener les
    // perles vers lui les posait dans le vide.
    const dx = apres.x - avant.x;
    const dy = apres.y - avant.y;
    const norme = Math.hypot(dx, dy) || 1;
    const dehors = { x: dy / norme, y: -dx / norme };

    let pose: Point | null = null;
    for (const profondeur of [rentre, rentre * 1.6, rentre * 2.4]) {
      const essai = { x: ici.x - dehors.x * profondeur, y: ici.y - dehors.y * profondeur };
      if (dedans(points, essai.x, essai.y)) {
        pose = essai;
        break;
      }
    }

    // Aux deux pointes d'un croissant, la matière est plus fine que la perle :
    // aucune profondeur ne marche, et il n'y a rien à y poser. On glisse alors
    // vers l'ancre jusqu'à retomber dans la pâte, ce qui range la perle sur le
    // corps du croissant — le seul endroit où elle tiendrait vraiment.
    if (!pose) {
      for (const part of [0.25, 0.45, 0.7, 1]) {
        const essai = {
          x: ici.x + (ancre.x - ici.x) * part,
          y: ici.y + (ancre.y - ici.y) * part,
        };
        if (dedans(points, essai.x, essai.y)) {
          pose = essai;
          break;
        }
      }
    }
    places.push(pose ?? ancre);
  }
  return places;
}

/** Le liseré qui fait tenir un décor sur n'importe quel glaçage. */
function cerner(ctx: CanvasRenderingContext2D, clair: boolean, epaisseur: number): void {
  ctx.strokeStyle = clair ? 'rgba(110,80,70,0.45)' : 'rgba(255,244,232,0.42)';
  ctx.lineWidth = Math.max(0.6, epaisseur);
  ctx.stroke();
}

function dessinerCerise(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = 'rgba(90,60,50,0.20)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.45, r * 0.95, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4a7a2c';
  ctx.lineWidth = Math.max(1, r * 0.24);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.6);
  ctx.quadraticCurveTo(x + r * 0.9, y - r * 2.1, x + r * 0.2, y - r * 2.4);
  ctx.stroke();

  ctx.fillStyle = '#cf1533';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.5, r, 0, Math.PI * 2);
  ctx.fill();
  cerner(ctx, false, r * 0.16);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(x - r * 0.34, y - r * 0.88, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
}
/** Ce que la cerise occupe au-dessus de son point d'ancrage, en unités de `petit`. */
const HAUTEUR_CERISE = 2.4 * 2.2;

function dessinerCoeurSucre(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = 'rgba(90,50,60,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.95, r * 0.9, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f5325f';
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.5, y - r * 1.2, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.5, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,32,72,0.5)';
  ctx.lineWidth = Math.max(0.7, r * 0.22);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.arc(x - r * 0.4, y - r * 0.3, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Une écaille de chocolat.
 *
 * L'ancienne version traçait six arcs de cercle **au trait**, c'est-à-dire six
 * glyphes en C posés à plat : à grande taille on lisait des lettres, à petite
 * des virgules sales. Un copeau est une écaille pleine, roulée à un bout, avec
 * une face claire là où la lame a raclé.
 */
function dessinerCopeau(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  p: number,
  angle: number,
): void {
  // Épais et peu allongé : à l'essai, une écaille fine et longue redevient une
  // brindille dès qu'on l'aplatit pour la perspective — c'est le rapport
  // longueur sur épaisseur qui décide, pas le tracé.
  const L = p * 1.65;
  const E = p * 0.98;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, APLATI + 0.55);

  ctx.fillStyle = '#5a3320';
  ctx.beginPath();
  ctx.moveTo(-L, 0);
  ctx.quadraticCurveTo(0, -E * 1.7, L, -E * 0.2);
  ctx.quadraticCurveTo(0, E * 1.2, -L, 0);
  ctx.closePath();
  ctx.fill();
  cerner(ctx, false, p * 0.2);

  ctx.fillStyle = '#9c6440';
  ctx.beginPath();
  ctx.moveTo(-L * 0.88, -E * 0.12);
  ctx.quadraticCurveTo(0, -E * 1.5, L * 0.88, -E * 0.28);
  ctx.quadraticCurveTo(0, -E * 0.72, -L * 0.88, -E * 0.12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#3f2114';
  ctx.beginPath();
  ctx.ellipse(L * 0.78, -E * 0.24, E * 0.5, E * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Une bougie qu'on voit.
 *
 * L'ancienne faisait 0,063 rayon de large : deux pixels sur un gâteau de
 * quatre-vingt-dix, et ses trois bandes roses tombaient sous le sous-pixel. Une
 * bougie courte et large se lit à quarante pixels ; une bougie fine et haute,
 * jamais.
 */
function dessinerBougie(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const l = r * 1.55;
  const h = r * 2.9;

  ctx.fillStyle = 'rgba(90,60,50,0.20)';
  ctx.beginPath();
  ctx.ellipse(x, y, l * 0.75, l * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x - l / 2, y - h, l, h, l * 0.22);
  ctx.fillStyle = '#fff6e6';
  ctx.fill();
  cerner(ctx, true, r * 0.14);
  ctx.clip();
  ctx.fillStyle = '#e3d3ba';
  ctx.fillRect(x - l / 2, y - h, l * 0.3, h);
  ctx.fillStyle = '#ef5f92';
  for (let i = 0; i < 3; i += 1) {
    const by = y - h + h * (0.2 + i * 0.28);
    ctx.beginPath();
    ctx.moveTo(x - l, by);
    ctx.lineTo(x + l, by - l * 0.36);
    ctx.lineTo(x + l, by - l * 0.36 + h * 0.13);
    ctx.lineTo(x - l, by + h * 0.13);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = '#4a3427';
  ctx.lineWidth = Math.max(0.9, r * 0.17);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x + r * 0.18, y - h - r * 0.35, x - r * 0.05, y - h - r * 0.6);
  ctx.stroke();

  ctx.fillStyle = 'rgba(247,180,60,0.20)';
  ctx.beginPath();
  ctx.arc(x, y - h - r * 1.3, r * 1.5, 0, Math.PI * 2);
  ctx.fill();

  const flamme = (echelle: number, couleur: string) => {
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.moveTo(x, y - h - r * 2.4 * echelle - r * 0.6);
    ctx.quadraticCurveTo(x + r * 0.75 * echelle, y - h - r * 0.9, x, y - h - r * 0.55);
    ctx.quadraticCurveTo(x - r * 0.75 * echelle, y - h - r * 0.9, x, y - h - r * 2.4 * echelle - r * 0.6);
    ctx.fill();
  };
  flamme(1, '#f79b2e');
  flamme(0.52, '#fff0ae');
}
/** Ce que la bougie occupe au-dessus de son point d'ancrage, en unités de `petit`. */
const HAUTEUR_BOUGIE = 2.2 * (2.9 + 3.0);

const TEINTES_VERMICELLES = ['#ff5f92', '#f2a51e', '#3fae89', '#5b86d6', '#fff3d6'];

/**
 * De quoi chaque décor est fait, déclaré une fois.
 *
 * Sert à deux choses : à ce qu'un test puisse vérifier qu'aucun décor ne
 * disparaît sur un glaçage — quatre le faisaient, dont les perles crème sur un
 * glaçage vanille — et à ce que les huit se distinguent les uns des autres même
 * une fois la couleur retirée. Un décor est noté ; un décor qu'on ne voit pas
 * coûte donc des points sur une chose que le joueur ne pouvait pas lire.
 *
 * `cerne` dit que le dessin porte un liseré de valeur opposée : c'est ce qui le
 * fait tenir sur n'importe quel fond, et cela dispense du contraste direct.
 *
 * `signal` est la couleur du décor **réduit à un pixel** — sa particule. C'est
 * presque toujours `principale`, et la seule exception dit quelque chose de
 * juste : la matière d'une bougie est sa cire, mais ce qu'on voit d'une bougie
 * est sa flamme. La cire est à trois unités d'écart des perles ; la flamme est à
 * deux cent trente.
 */
export const MATIERE_DECOR: Record<
  Decor,
  { principale: string; signal: string; cerne: boolean; registre: string }
> = {
  vermicelles: { principale: '#ff5f92', signal: '#ff5f92', cerne: true, registre: 'semis' },
  pepites: { principale: '#33200f', signal: '#33200f', cerne: true, registre: 'semis' },
  cerise: { principale: '#cf1533', signal: '#cf1533', cerne: true, registre: 'unique' },
  noisettes: { principale: '#e9c07c', signal: '#e9c07c', cerne: true, registre: 'semis' },
  perles: { principale: '#fdf6e6', signal: '#fdf6e6', cerne: true, registre: 'tour' },
  // La face roulée, et non le dos de l'écaille : c'est la surface claire qui
  // fait qu'on reconnaît un copeau, et c'est ce qui le sépare d'une pépite —
  // deux bruns sombres ne se distinguent ni en pastille ni en particule.
  copeaux: { principale: '#9c6440', signal: '#9c6440', cerne: true, registre: 'semis' },
  coeurs: { principale: '#f5325f', signal: '#f5325f', cerne: true, registre: 'semis' },
  bougie: { principale: '#fff6e6', signal: '#ffb02e', cerne: true, registre: 'unique' },
};

function dessinerDecor(
  ctx: CanvasRenderingContext2D,
  decor: Decor,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  points: readonly Point[],
  echelle: number,
  graine: number,
  ancre: Point,
): void {
  // Une taille plancher, et une pente plus raide : à la taille d'une carte de
  // commande, l'ancienne formule donnait des motifs d'un pixel et demi — de la
  // poussière, sur le seul écran où le décor doit être lu.
  const petit = Math.max(2.2, echelle * 0.062);
  const enX = (p: Point) => cx + p.x * rx;
  const enY = (p: Point) => cy + p.y * ry;

  switch (decor) {
    case 'vermicelles': {
      const places = semerDessus(points, 12, graine, (petit * 1.6) / Math.max(1, rx));
      ctx.lineCap = 'round';
      places.forEach((p, i) => {
        const angle = bruit(graine, i) * Math.PI;
        const l = petit * 1.5;
        const x = enX(p);
        const y = enY(p);
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(angle) * l, y - Math.sin(angle) * l * APLATI);
        ctx.lineTo(x + Math.cos(angle) * l, y + Math.sin(angle) * l * APLATI);
        ctx.strokeStyle = 'rgba(110,80,70,0.4)';
        ctx.lineWidth = petit * 1.35;
        ctx.stroke();
        ctx.strokeStyle = TEINTES_VERMICELLES[i % TEINTES_VERMICELLES.length] as string;
        ctx.lineWidth = petit * 0.95;
        ctx.stroke();
      });
      break;
    }

    case 'pepites': {
      // Une goutte à base plate, presque noire : c'est la seule famille
      // franchement sombre du catalogue, et elle doit le rester même en gris.
      for (const p of semerDessus(points, 9, graine, (petit * 1.2) / Math.max(1, rx))) {
        const x = enX(p);
        const y = enY(p);
        ctx.fillStyle = '#33200f';
        ctx.beginPath();
        ctx.moveTo(x, y - petit * 1.15);
        ctx.quadraticCurveTo(x + petit * 0.95, y + petit * 0.2, x + petit * 0.6, y + petit * 0.6);
        ctx.quadraticCurveTo(x, y + petit * 0.9, x - petit * 0.6, y + petit * 0.6);
        ctx.quadraticCurveTo(x - petit * 0.95, y + petit * 0.2, x, y - petit * 1.15);
        ctx.fill();
        cerner(ctx, false, petit * 0.2);
      }
      break;
    }

    case 'cerise':
      dessinerCerise(ctx, enX(ancre), enY(ancre), petit * 2.2);
      break;

    case 'noisettes': {
      // Dorée et non brune : sans cela, pépites et noisettes ne diffèrent qu'en
      // taille une fois la couleur retirée, ce qui rend le décor illisible à qui
      // ne distingue pas les teintes.
      const places = semerDessus(points, 6, graine, (petit * 1.8) / Math.max(1, rx));
      places.forEach((p, i) => {
        const x = enX(p);
        const y = enY(p);
        const angle = bruit(graine, i) * Math.PI;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(1, APLATI + 0.55);
        ctx.fillStyle = '#e9c07c';
        ctx.beginPath();
        ctx.moveTo(-petit * 1.2, 0);
        ctx.quadraticCurveTo(0, -petit * 1.15, petit * 1.35, -petit * 0.12);
        ctx.quadraticCurveTo(0, petit * 1.15, -petit * 1.2, 0);
        ctx.closePath();
        ctx.fill();
        // Un liseré clair, et non brun : sur un glaçage chocolat, un contour
        // brun sur une amande dorée ne se voit pas, et le décor disparaît.
        ctx.strokeStyle = 'rgba(255,244,232,0.5)';
        ctx.lineWidth = Math.max(0.7, petit * 0.26);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(154,101,52,0.75)';
        ctx.lineWidth = Math.max(0.6, petit * 0.18);
        ctx.beginPath();
        ctx.moveTo(-petit * 0.95, 0);
        ctx.quadraticCurveTo(0, -petit * 0.22, petit * 1.1, -petit * 0.1);
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'perles': {
      // Le seul décor qui suit le contour : il change la silhouette du gâteau,
      // et c'est la seule information qui survive à quarante pixels.
      for (const p of surLeTour(points, 12, ancre)) {
        const x = enX(p);
        const y = enY(p);
        ctx.fillStyle = '#fdf6e6';
        ctx.beginPath();
        ctx.arc(x, y, petit * 1.05, 0, Math.PI * 2);
        ctx.fill();
        cerner(ctx, true, petit * 0.24);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(x - petit * 0.32, y - petit * 0.32, petit * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'copeaux': {
      const places = semerDessus(points, 5, graine, (petit * 2) / Math.max(1, rx));
      places.forEach((p, i) => {
        dessinerCopeau(ctx, enX(p), enY(p), petit, bruit(graine, i + 40) * Math.PI);
      });
      break;
    }

    case 'coeurs': {
      const places = semerDessus(points, 6, graine, (petit * 1.9) / Math.max(1, rx));
      for (const p of places) dessinerCoeurSucre(ctx, enX(p), enY(p), petit * 1.7);
      break;
    }

    case 'bougie':
      dessinerBougie(ctx, enX(ancre), enY(ancre), petit * 2.2);
      break;
  }
}

/** L'ordre de pose : ce qui est plat d'abord, ce qui se dresse ensuite. */
const ORDRE_DECORS: Decor[] = [
  'vermicelles',
  'pepites',
  'perles',
  'noisettes',
  'copeaux',
  'coeurs',
  'cerise',
  'bougie',
];

/**
 * Ce qui se dresse au-dessus de la pâte, en fraction de rayon.
 *
 * `petit` vaut environ 0,062 rayon ; chaque décor haut déclare sa hauteur en
 * unités de `petit`, et c'est cette déclaration qui fait autorité — pas une
 * constante recopiée à côté du dessin, qui dérive au premier ajustement.
 */
function hauteurDressee(gateau: Gateau): number {
  const parPetit = 0.062;
  let haut = 0.08;
  if (gateau.decors.includes('cerise')) haut = Math.max(haut, HAUTEUR_CERISE * parPetit);
  if (gateau.decors.includes('bougie')) haut = Math.max(haut, HAUTEUR_BOUGIE * parPetit);
  return haut + (gateau.glacage === 'aucun' ? 0 : 0.08);
}

interface Mesures {
  rayon: number;
  /** Le dessus du gâteau, avant glaçage. */
  cyDessus: number;
  /** Le dessous, où se pose l'assiette. */
  cyBas: number;
  rayonDessus: number;
  /** Ce qui se dresse au-dessus du gâteau — une bougie, une cerise —, en rayons. */
  dresse: number;
}

/**
 * Où le gâteau se pose dans son cadre.
 *
 * L'encombrement se calcule en unités de rayon, puis on prend le facteur qui
 * fait tenir la chose dans les deux directions. Un gâteau à trois étages est
 * donc plus étroit qu'un gâteau à un étage dans le même cadre, ce qui est ce
 * qu'on veut : la hauteur se voit.
 */
function mesurer(gateau: Gateau, cadre: Cadre): Mesures {
  const n = Math.max(gateau.couches.length, 1);
  const garnitures = gateau.garniture !== 'aucune' ? Math.max(0, n - 1) : 0;
  const pile = n * ETAGE + garnitures * GARNITURE;

  // La place réservée au-dessus du gâteau se **déduit** de ce que les décors
  // occupent réellement, au lieu d'être devinée. Les deux constantes écrites à
  // la main se trompaient dans les deux sens : elles gaspillaient treize pour
  // cent de la hauteur utile pour une bougie, et en manquaient pour une cerise,
  // dont la queue touchait le bord du cadre dès que la place était comptée.
  const dresse = hauteurDressee(gateau);
  const hauteurUnites = APLATI * 2 + pile + dresse + 0.14;
  const largeurUnites = 2.2;

  const rayon = Math.min(
    (cadre.largeur * 0.96) / largeurUnites,
    (cadre.hauteur * 0.96) / hauteurUnites,
  );

  // Le gâteau est calé **en bas** de son cadre, jamais centré.
  //
  // Un gâteau se pose sur quelque chose : sur le tapis, sur une assiette, sur le
  // comptoir. Centré, il flottait — et cela ne se voyait pas tant que tous les
  // gâteaux avaient la même hauteur, puis un moule vide, plus court qu'un gâteau
  // à un étage, s'est mis à léviter au-dessus du tapis avec son ombre restée en
  // bas.
  const centreX = cadre.x + cadre.largeur / 2;
  const hauteurReelle = hauteurUnites * rayon;
  const hautDuCadre = cadre.y + Math.max(0, cadre.hauteur - hauteurReelle);
  const cyDessus = hautDuCadre + (dresse + APLATI) * rayon;
  const cyBas = cyDessus + pile * rayon;

  return {
    rayon,
    cyDessus,
    cyBas,
    rayonDessus: rayon * (1 - RETRAIT * (n - 1)),
    dresse,
  };
}

/**
 * L'encombrement réel du dessin, pour poser une étiquette dessous sans la voir
 * chevaucher une bougie.
 *
 * `hautY` compte ce qui se dresse au-dessus du gâteau — c'est le piège : le
 * haut de la pâte n'est pas le haut du dessin dès qu'une bougie est plantée
 * dedans, et une mesure qui l'ignore rend un cadre trop court de vingt pour
 * cent sans que rien ne le signale.
 */
export function encombrement(gateau: Gateau, cadre: Cadre): { centreX: number; hautY: number; basY: number } {
  const m = mesurer(gateau, cadre);
  return {
    centreX: cadre.x + cadre.largeur / 2,
    hautY: m.cyDessus - m.rayon * (APLATI + m.dresse),
    basY: m.cyBas + m.rayon * APLATI,
  };
}

export function dessinerGateau(
  ctx: CanvasRenderingContext2D,
  gateau: Gateau,
  cadre: Cadre,
  options: OptionsGateau = {},
): void {
  const nbPoints = options.points ?? 72;
  const points = contourCache(gateau.forme, nbPoints);
  const m = mesurer(gateau, cadre);
  const cx = cadre.x + cadre.largeur / 2;
  const graine = gateau.forme.length * 7 + gateau.couches.length * 13 + gateau.decors.length * 3;
  // Un trait qui ne descend jamais sous le pixel et demi : en dessous, un
  // navigateur l'étale sur deux rangées de sous-pixels et il vire au gris.
  const trait = Math.max(1.2, m.rayon * 0.03);

  ctx.save();
  if (options.opacite !== undefined) ctx.globalAlpha *= options.opacite;
  if (options.penche) {
    ctx.translate(cx, m.cyBas);
    ctx.rotate(options.penche);
    ctx.translate(-cx, -m.cyBas);
  }

  if (options.ombre) {
    ctx.fillStyle = 'rgba(74, 33, 48, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, m.cyBas + m.rayon * APLATI * 0.75, m.rayon * 1.12, m.rayon * APLATI * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (options.assiette) {
    const ry = m.rayon * APLATI;
    ctx.fillStyle = '#e7dccb';
    ctx.beginPath();
    ctx.ellipse(cx, m.cyBas + ry * 0.5, m.rayon * 1.24, ry * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbf4e8';
    ctx.beginPath();
    ctx.ellipse(cx, m.cyBas + ry * 0.36, m.rayon * 1.12, ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Un moule vide se montre comme un moule, pas comme un gâteau de zéro étage :
  // sinon on ne voit rien du tout et l'on croit que l'écran est cassé.
  if (gateau.couches.length === 0) {
    const ry = m.rayon * APLATI;
    const hauteur = m.rayon * 0.26;
    const cy = m.cyBas - hauteur;
    dessinerDalle(ctx, points, cx, cy, m.rayon, ry, hauteur, '#aeb9c1', '#6d7a83', trait);
    // Le fond du moule : plus sombre, mais pas noir — un moule noir se lit
    // comme un trou dans le tapis, et l'on croit que le rendu a échoué.
    ctx.beginPath();
    tracer(ctx, points, cx, cy + m.rayon * 0.045, m.rayon * 0.84, ry * 0.84);
    ctx.fillStyle = '#5d686f';
    ctx.fill();
    // Un reflet en croissant sur le bord intérieur, pour que ce soit du métal.
    ctx.save();
    ctx.beginPath();
    tracer(ctx, points, cx, cy + m.rayon * 0.045, m.rayon * 0.84, ry * 0.84);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx - m.rayon * 0.2, cy - ry * 0.2, m.rayon * 0.5, ry * 0.45, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }

  // La pile, du bas vers le haut : chaque étage recouvre en partie celui d'en
  // dessous, donc l'ordre de peinture est l'ordre de l'empilement.
  const n = gateau.couches.length;
  let y = m.cyBas;
  for (let i = 0; i < n; i += 1) {
    const parfum = gateau.couches[i] as Parfum;
    const teintes = teintesCuites(parfum, gateau.cuisson as Cuisson);
    const rx = m.rayon * (1 - RETRAIT * i);
    const ry = rx * APLATI;
    const hauteur = ETAGE * m.rayon;
    y -= hauteur;
    dessinerDalle(ctx, points, cx, y, rx, ry, hauteur, teintes.mie, teintes.croute, trait);
    if (options.motifs) {
      ecrireMotif(ctx, MOTIF_PARFUM[parfum], cx, y + hauteur * 0.62, hauteur * 0.62, teintes.croute);
    }

    if (i < n - 1 && gateau.garniture !== 'aucune') {
      const rxG = m.rayon * (1 - RETRAIT * (i + 0.5)) * 1.02;
      const ryG = rxG * APLATI;
      const hg = GARNITURE * m.rayon;
      y -= hg;
      const couleur = GARNITURE_TEINTES[gateau.garniture];
      dessinerDalle(ctx, points, cx, y, rxG, ryG, hg, nuancer(couleur, 0.12), nuancer(couleur, -0.15), trait);
    }
  }

  const rxHaut = m.rayonDessus;
  const ryHaut = rxHaut * APLATI;
  const teinteGlacage = couleurGlacage(gateau.glacage);

  if (teinteGlacage) {
    const finition = gateau.finition as Finition;
    const bord = finition === 'ondule' ? onduler(points, 0.055) : points;
    const rxG = rxHaut * 1.05;
    const ryG = rxG * APLATI;
    const epaisseur = m.rayon * (finition === 'lisse' ? 0.06 : 0.08);

    if (finition === 'gouttes') {
      // Les gouttes se peignent avant la nappe : elles pendent depuis le bord,
      // et la nappe vient ensuite couvrir leur naissance.
      ctx.fillStyle = nuancer(teinteGlacage, -0.08);
      const arêtes = aretesDuBas(points);
      arêtes.forEach(([a, b], i) => {
        if (i % Math.max(1, Math.round(arêtes.length / 9)) !== 0) return;
        const mx = cx + ((a.x + b.x) / 2) * rxG;
        const my = y + ((a.y + b.y) / 2) * ryG;
        const longueur = m.rayon * (0.12 + bruit(graine, i) * 0.22);
        const largeur = m.rayon * 0.075;
        ctx.beginPath();
        ctx.moveTo(mx - largeur, my - m.rayon * 0.02);
        ctx.lineTo(mx + largeur, my - m.rayon * 0.02);
        ctx.lineTo(mx + largeur, my + longueur);
        ctx.arc(mx, my + longueur, largeur, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
      });
    }

    dessinerDalle(
      ctx,
      bord,
      cx,
      y - epaisseur,
      rxG,
      ryG,
      epaisseur,
      teinteGlacage,
      nuancer(teinteGlacage, -0.14),
      trait,
    );
    y -= epaisseur;

    // Un reflet : c'est ce qui distingue un glaçage d'une couche de peinture.
    ctx.save();
    ctx.beginPath();
    tracer(ctx, bord, cx, y, rxG, ryG);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.ellipse(cx - rxG * 0.28, y - ryG * 0.3, rxG * 0.42, ryG * 0.36, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (options.motifs && gateau.glacage !== 'aucun') {
      ecrireMotif(ctx, MOTIF_PARFUM[gateau.glacage], cx, y, ryG * 0.95, teinteGlacage);
    }
  } else {
    // Sans glaçage, le dessus reste de la mie : on l'éclaircit à peine pour que
    // la lumière vienne bien d'en haut.
    ctx.save();
    ctx.beginPath();
    tracer(ctx, points, cx, y, rxHaut, ryHaut);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(cx - rxHaut, y - ryHaut, rxHaut * 2, ryHaut * 2);
    ctx.restore();
  }

  const echelle = m.rayon;
  const rxDecor = teinteGlacage ? rxHaut * 0.94 : rxHaut * 0.9;
  const ryDecor = rxDecor * APLATI;

  // Le point où planter ce qui est unique. La cerise s'écarte quand une bougie
  // occupe déjà l'ancre : sans cela, les deux visaient le même endroit et la
  // bougie sortait du milieu de la cerise comme une aiguille — on ne voyait
  // plus qu'un objet, et rien ne disait qu'on avait bien posé les deux.
  const ancre = ancreCache(gateau.forme, points);
  const ancreCerise = gateau.decors.includes('bougie')
    ? { x: ancre.x + 0.42, y: ancre.y + 0.1 }
    : ancre;
  const cerisePlacee = dedans(points, ancreCerise.x, ancreCerise.y) ? ancreCerise : ancre;

  for (const decor of ORDRE_DECORS) {
    if (!gateau.decors.includes(decor)) continue;
    // Une graine par décor, prise sur son rang dans le catalogue. Les longueurs
    // des noms se recoupaient — « vermicelles » et « perles + 5 » donnaient le
    // même décalage — si bien que les perles se posaient exactement sur les
    // vermicelles au lieu de combler les vides.
    const grainePropre = graine + DECORS.indexOf(decor) * 37;
    dessinerDecor(
      ctx,
      decor,
      cx,
      y,
      rxDecor,
      ryDecor,
      points,
      echelle,
      grainePropre,
      decor === 'cerise' ? cerisePlacee : ancre,
    );
  }

  ctx.restore();
}

/**
 * Le décor tout seul, à la taille d'une pastille de bouton.
 *
 * Les boutons du poste Décor ne montraient qu'un aplat de la teinte tabulée, où
 * pépites et copeaux, vermicelles et cœurs, perles et bougie formaient trois
 * paires de jumelles : le pupitre ne renseignait que par son texte, et surtout
 * **il ne ressemblait pas à ce qu'il posait**. Poser une bougie sans savoir à
 * quoi ressemble une bougie est exactement le genre de chose qu'on n'apprend
 * jamais en jouant.
 *
 * On peint donc le vrai décor, avec le vrai code, sur un disque nu : ce que le
 * bouton montre est ce que le gâteau recevra, par construction.
 */
export function dessinerVignetteDecor(
  ctx: CanvasRenderingContext2D,
  decor: Decor,
  taille: number,
): void {
  ctx.clearRect(0, 0, taille, taille);
  const points = contourCache('rond', 40);
  const r = taille * 0.44;
  const cy = taille * 0.56;
  dessinerDecor(ctx, decor, taille / 2, cy, r, r * APLATI, points, taille * 1.15, 7, {
    x: 0,
    y: 0,
  });
}

/** Une pastille de couleur, pour les boutons de parfum et les listes du carnet. */
export function couleurDeParfum(parfum: Parfum, cuisson: Cuisson = 'dore'): string {
  return teintesCuites(parfum, cuisson).mie;
}

/** Le fond d'un bouton de glaçage : la teinte, adoucie pour que le texte reste lisible. */
export function fondGlacage(couleur: string): string {
  return melanger(couleur, '#ffffff', 0.35);
}
