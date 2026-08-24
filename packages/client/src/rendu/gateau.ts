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

import type { Cuisson, Decor, Finition, Gateau, Parfum, Point } from '@tartopom/engine';
import {
  GARNITURE_TEINTES,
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
 * Un étage : la tranche, puis le dessus.
 *
 * La tranche et le dessous sont peints en deux appels séparés plutôt qu'en un
 * seul chemin. Avec la règle de remplissage par défaut, deux sous-chemins de
 * sens opposés se soustraient l'un l'autre, et l'on obtiendrait un trou au
 * milieu de l'étage sans jamais comprendre pourquoi.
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
  ctx.font = `700 ${Math.round(taille)}px "Baloo 2", system-ui, sans-serif`;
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
 * Des positions sur le dessus du gâteau, dedans à coup sûr.
 *
 * La spirale d'angle d'or répartit sans grumeaux et sans tirage au sort ; on ne
 * garde que les points que `dedans` accepte, ce qui suffit à ne rien laisser
 * dépasser d'une étoile ou d'un trèfle.
 */
function semerDessus(points: readonly Point[], combien: number, graine: number): Point[] {
  const or = Math.PI * (3 - Math.sqrt(5));
  const places: Point[] = [];
  for (let i = 0; places.length < combien && i < combien * 12; i += 1) {
    const rayon = 0.82 * Math.sqrt((i + 0.6) / (combien * 1.35));
    const angle = i * or + graine * 0.618;
    const p = { x: Math.cos(angle) * rayon, y: Math.sin(angle) * rayon };
    if (dedans(points, p.x, p.y)) places.push(p);
  }
  return places;
}

function dessinerCerise(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.strokeStyle = '#4a7a2c';
  ctx.lineWidth = Math.max(1, r * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.6);
  ctx.quadraticCurveTo(x + r * 0.9, y - r * 2.2, x + r * 0.2, y - r * 2.6);
  ctx.stroke();

  ctx.fillStyle = '#d9203c';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.5, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.85, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function dessinerCoeurSucre(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.5, y - r * 1.2, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.5, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.9);
  ctx.fill();
}

function dessinerBougie(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const h = r * 4.2;
  ctx.fillStyle = '#f6f1e4';
  ctx.fillRect(x - r * 0.42, y - h, r * 0.84, h);
  ctx.fillStyle = '#ef8fb4';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(x - r * 0.42, y - h + h * (0.18 + i * 0.3), r * 0.84, h * 0.09);
  }
  ctx.strokeStyle = '#5a4a3a';
  ctx.lineWidth = Math.max(0.8, r * 0.16);
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x, y - h - r * 0.5);
  ctx.stroke();

  ctx.fillStyle = '#f2b544';
  ctx.beginPath();
  ctx.ellipse(x, y - h - r * 1.15, r * 0.5, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff0b8';
  ctx.beginPath();
  ctx.ellipse(x, y - h - r * 1.05, r * 0.24, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
}

const TEINTES_VERMICELLES = ['#ff7aa2', '#ffd166', '#6ed6b0', '#8fb8ff', '#fff3d6'];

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
): void {
  const petit = Math.max(1.1, echelle * 0.05);

  switch (decor) {
    case 'vermicelles': {
      const places = semerDessus(points, 18, graine);
      ctx.lineCap = 'round';
      ctx.lineWidth = petit * 0.85;
      places.forEach((p, i) => {
        const angle = bruit(graine, i) * Math.PI;
        const l = petit * 1.6;
        const x = cx + p.x * rx;
        const y = cy + p.y * ry;
        ctx.strokeStyle = TEINTES_VERMICELLES[i % TEINTES_VERMICELLES.length] as string;
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(angle) * l, y - Math.sin(angle) * l * APLATI);
        ctx.lineTo(x + Math.cos(angle) * l, y + Math.sin(angle) * l * APLATI);
        ctx.stroke();
      });
      break;
    }
    case 'pepites': {
      ctx.fillStyle = '#4a2b1b';
      for (const p of semerDessus(points, 14, graine + 3)) {
        ctx.beginPath();
        ctx.ellipse(cx + p.x * rx, cy + p.y * ry, petit * 0.9, petit * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'cerise':
      dessinerCerise(ctx, cx, cy - ry * 0.12, petit * 2.1);
      break;
    case 'noisettes': {
      const places = semerDessus(points, 7, graine + 11);
      places.forEach((p, i) => {
        const x = cx + p.x * rx;
        const y = cy + p.y * ry;
        ctx.fillStyle = '#a9713c';
        ctx.beginPath();
        ctx.ellipse(x, y, petit * 1.5, petit * 1.2, bruit(graine, i) * Math.PI, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c9925c';
        ctx.beginPath();
        ctx.ellipse(x - petit * 0.35, y - petit * 0.35, petit * 0.55, petit * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    case 'perles': {
      for (const p of semerDessus(points, 16, graine + 5)) {
        const x = cx + p.x * rx;
        const y = cy + p.y * ry;
        ctx.fillStyle = '#fdf6e6';
        ctx.beginPath();
        ctx.arc(x, y, petit, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(x - petit * 0.3, y - petit * 0.3, petit * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'copeaux': {
      const places = semerDessus(points, 6, graine + 7);
      ctx.strokeStyle = '#5c3520';
      ctx.lineWidth = petit * 1.1;
      ctx.lineCap = 'round';
      places.forEach((p, i) => {
        const x = cx + p.x * rx;
        const y = cy + p.y * ry;
        const a = bruit(graine, i + 40) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x, y, petit * 1.6, a, a + Math.PI * 1.25);
        ctx.stroke();
      });
      break;
    }
    case 'coeurs': {
      ctx.fillStyle = '#ff5f8d';
      for (const p of semerDessus(points, 7, graine + 13)) {
        dessinerCoeurSucre(ctx, cx + p.x * rx, cy + p.y * ry, petit * 1.25);
      }
      break;
    }
    case 'bougie':
      dessinerBougie(ctx, cx, cy - ry * 0.05, petit * 1.5);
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
  const dresse = gateau.decors.includes('bougie') ? 0.8 : gateau.decors.includes('cerise') ? 0.3 : 0.08;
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
  const points = contour(gateau.forme, nbPoints);
  const m = mesurer(gateau, cadre);
  const cx = cadre.x + cadre.largeur / 2;
  const graine = gateau.forme.length * 7 + gateau.couches.length * 13 + gateau.decors.length * 3;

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
    dessinerDalle(ctx, points, cx, cy, m.rayon, ry, hauteur, '#aeb9c1', '#6d7a83');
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
    dessinerDalle(ctx, points, cx, y, rx, ry, hauteur, teintes.mie, teintes.croute);
    if (options.motifs) {
      ecrireMotif(ctx, MOTIF_PARFUM[parfum], cx, y + hauteur * 0.62, hauteur * 0.62, teintes.croute);
    }

    if (i < n - 1 && gateau.garniture !== 'aucune') {
      const rxG = m.rayon * (1 - RETRAIT * (i + 0.5)) * 1.02;
      const ryG = rxG * APLATI;
      const hg = GARNITURE * m.rayon;
      y -= hg;
      const couleur = GARNITURE_TEINTES[gateau.garniture];
      dessinerDalle(ctx, points, cx, y, rxG, ryG, hg, nuancer(couleur, 0.12), nuancer(couleur, -0.15));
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
  for (const decor of ORDRE_DECORS) {
    if (!gateau.decors.includes(decor)) continue;
    dessinerDecor(ctx, decor, cx, y, rxDecor, ryDecor, points, echelle, graine + decor.length);
  }

  ctx.restore();
}

/** Une pastille de couleur, pour les boutons de parfum et les listes du carnet. */
export function couleurDeParfum(parfum: Parfum, cuisson: Cuisson = 'dore'): string {
  return teintesCuites(parfum, cuisson).mie;
}

/** Le fond d'un bouton de glaçage : la teinte, adoucie pour que le texte reste lisible. */
export function fondGlacage(couleur: string): string {
  return melanger(couleur, '#ffffff', 0.35);
}
