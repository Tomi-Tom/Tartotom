/**
 * L'atelier, peint image par image.
 *
 * Un choix commande tout le reste : **le four n'a pas de jauge.** La zone de
 * cuisson est peinte sur le tapis lui-même, en dégradé du pâle au doré puis au
 * brûlé, et le gâteau la traverse sous les yeux du joueur. On regarde donc
 * l'endroit où il se passe quelque chose, et non un cadran posé ailleurs à
 * l'écran — ce qui est la seule façon de tenir en même temps le four, la pâte
 * et les décors quand trois moules avancent.
 *
 * Le reste suit la même règle : ce qui sert à décider est peint sur le tapis,
 * à l'endroit dont il parle. Ce qui se consulte est en dessous, en HTML, dans
 * les pupitres.
 */

import type { Chaine, Gateau, Livraison, Piece, Reglages } from '@tartopom/engine';
import {
  DECOR_TEINTES,
  GARNITURE_TEINTES,
  MAISON,
  REPERES,
  ZONE_DOREE,
  carteVisible,
  contour,
  couleurGlacage,
  melanger,
  nuancer,
  repereDe,
} from '@tartopom/engine';
import { dessinerGateau } from './gateau';

export interface Effet {
  /** Où l'effet apparaît, en fraction de tapis. */
  x: number;
  texte: string;
  couleur: string;
  /** Secondes écoulées depuis l'apparition. */
  age: number;
  duree: number;
  /** Un gros effet monte plus haut et plus lentement. */
  gros: boolean;
}

export interface EtatVitrine {
  livraison: Livraison;
  age: number;
}

export interface Scene {
  chaine: Chaine;
  effets: Effet[];
  vitrine: EtatVitrine | null;
  /** Le poste que le joueur regarde, mis en avant sur le tapis. */
  posteActif: string | null;
  /** Secondes depuis le début, pour animer le tapis et les vapeurs. */
  temps: number;
  calme: boolean;
}

export interface Boite {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

interface Plan {
  L: number;
  H: number;
  marge: number;
  /** Le haut de la surface du tapis. */
  tapisY: number;
  tapisH: number;
  /** Hauteur allouée au gâteau posé sur le tapis. */
  gateauH: number;
  /** La bande des cartes de commande, calée juste au-dessus des gâteaux. */
  carteY: number;
  carteH: number;
  carteL: number;
  plaqueY: number;
  plaqueH: number;
  plaqueL: number;
}

/**
 * La composition se construit **par le bas**.
 *
 * Le tapis est le seul élément dont la position ne se discute pas : il est au
 * bas de la scène, au-dessus des plaques. Tout le reste s'empile en remontant —
 * le gâteau posé dessus, puis sa carte juste au-dessus de lui. Ce qui reste de
 * place finit en haut, en mur ; c'est là qu'on peut poser la file d'attente
 * sans rien bousculer.
 *
 * La carte est bornée par sa propre largeur et non par la place disponible :
 * sur un écran haut et étroit, la laisser prendre tout ce qui traîne donnait
 * un rectangle de trois cents pixels avec un gâteau de trente au milieu.
 */
function planifier(L: number, H: number): Plan {
  const marge = Math.max(10, L * 0.035);
  const plaqueH = Math.max(30, Math.min(42, H * 0.1));
  const tapisH = Math.max(13, Math.min(26, H * 0.07));
  const tapisY = H - plaqueH - tapisH - Math.max(5, H * 0.02);

  const carteL = Math.max(58, Math.min(116, (L - marge * 2) / 3.25));
  const gateauH = Math.max(56, Math.min(H * 0.32, tapisY * 0.46));
  const carteH = Math.max(62, Math.min(carteL * 1.2 + 14, tapisY - gateauH - 12));
  const carteY = Math.max(10, tapisY - gateauH - carteH - 6);

  return {
    L,
    H,
    marge,
    tapisY,
    tapisH,
    gateauH,
    carteY,
    carteH,
    carteL,
    plaqueY: tapisY + tapisH + Math.max(3, H * 0.012),
    plaqueH,
    plaqueL: Math.max(40, Math.min(78, (L - marge * 2) / 7.35)),
  };
}

function xDe(plan: Plan, t: number): number {
  return plan.marge + t * (plan.L - plan.marge * 2);
}

/** La même position, ramenée dans l'écran pour qu'un élément large ne soit pas rogné. */
function xBorne(plan: Plan, t: number, largeur: number): number {
  return Math.max(largeur / 2 + 2, Math.min(plan.L - largeur / 2 - 2, xDe(plan, t)));
}

function cheminArrondi(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  l: number,
  h: number,
  r: number,
): void {
  const rayon = Math.min(r, l / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rayon, y);
  ctx.arcTo(x + l, y, x + l, y + h, rayon);
  ctx.arcTo(x + l, y + h, x, y + h, rayon);
  ctx.arcTo(x, y + h, x, y, rayon);
  ctx.arcTo(x, y, x + l, y, rayon);
  ctx.closePath();
}

/** Le mur, le carrelage et le plan de travail. */
function dessinerDecor(ctx: CanvasRenderingContext2D, plan: Plan): void {
  const { L, H } = plan;
  const mur = ctx.createLinearGradient(0, 0, 0, H);
  mur.addColorStop(0, '#ffe9f1');
  mur.addColorStop(0.55, MAISON.creme);
  mur.addColorStop(1, '#f2ddc0');
  ctx.fillStyle = mur;
  ctx.fillRect(0, 0, L, H);

  // Un carrelage très pâle : il donne l'échelle sans attirer l'œil.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = 'rgba(74,33,48,0.05)';
  ctx.lineWidth = 1;
  const pas = Math.max(26, L / 18);
  for (let x = 0; x < L; x += pas) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, plan.tapisY);
    ctx.stroke();
  }
  for (let y = 0; y < plan.tapisY; y += pas) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(L, y);
    ctx.stroke();
  }
  ctx.restore();

  // L'enseigne de la boutique, sur le mur. Elle n'a aucune fonction, et c'est
  // exactement pour cela qu'elle est là : sur un écran haut, la place au-dessus
  // des cartes reste vide, et un mur nu se lit comme un rendu inachevé.
  // Le bandeau commence sous la file d'attente, pas en haut de l'écran : les
  // deux se chevauchaient d'une dizaine de pixels, ce qui suffisait à faire
  // passer un trait de l'enseigne au travers d'une carte.
  const hautLibre = 86;
  const placeLibre = plan.carteY - hautLibre - 8;
  if (placeLibre > 34) {
    const cx = L / 2;
    const cy = hautLibre + placeLibre / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(74,33,48,0.14)';
    ctx.font = `800 ${Math.round(Math.min(34, placeLibre * 0.5))}px "Baloo 2", sans-serif`;
    ctx.fillText('Tartopom', cx, cy);
    ctx.strokeStyle = 'rgba(74,33,48,0.16)';
    ctx.lineWidth = 2;
    const l = Math.min(L * 0.34, 130);
    for (const dy of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx - l / 2, cy + dy * Math.min(26, placeLibre * 0.42));
      ctx.lineTo(cx + l / 2, cy + dy * Math.min(26, placeLibre * 0.42));
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Le tapis, ses galets, et la zone de cuisson peinte dessus. */
function dessinerTapis(ctx: CanvasRenderingContext2D, plan: Plan, temps: number, calme: boolean): void {
  const x0 = plan.marge - 6;
  const x1 = plan.L - plan.marge + 6;
  const largeur = x1 - x0;

  ctx.fillStyle = MAISON.acierSombre;
  cheminArrondi(ctx, x0, plan.tapisY, largeur, plan.tapisH, plan.tapisH / 2);
  ctx.fill();

  ctx.fillStyle = '#5e6a72';
  cheminArrondi(ctx, x0, plan.tapisY, largeur, plan.tapisH * 0.72, plan.tapisH / 3);
  ctx.fill();

  // La zone du four, peinte à même le tapis : c'est la jauge de cuisson, et
  // elle est à l'endroit exact où le gâteau passe.
  const four = repereDe('four');
  const fx0 = xDe(plan, four.position - four.rayon);
  const fx1 = xDe(plan, four.position + four.rayon);
  const bande = ctx.createLinearGradient(fx0, 0, fx1, 0);
  bande.addColorStop(0, '#8e9aa3');
  bande.addColorStop(0.28, '#e8d7a8');
  bande.addColorStop(ZONE_DOREE.debut, '#f2b544');
  bande.addColorStop((ZONE_DOREE.debut + ZONE_DOREE.fin) / 2, '#e59a1f');
  bande.addColorStop(ZONE_DOREE.fin, '#f2b544');
  bande.addColorStop(Math.min(0.99, ZONE_DOREE.fin + 0.04), '#7a4a22');
  bande.addColorStop(1, '#3a2418');
  ctx.fillStyle = bande;
  ctx.fillRect(fx0, plan.tapisY, fx1 - fx0, plan.tapisH * 0.72);

  // Les bornes de la zone dorée, en clair : sans elles, le dégradé est joli
  // mais on ne sait pas exactement où appuyer.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  for (const borne of [ZONE_DOREE.debut, ZONE_DOREE.fin]) {
    const bx = fx0 + (fx1 - fx0) * borne;
    ctx.beginPath();
    ctx.moveTo(bx, plan.tapisY);
    ctx.lineTo(bx, plan.tapisY + plan.tapisH * 0.72);
    ctx.stroke();
  }

  // Les crans du tapis, qui défilent : c'est le seul indice de vitesse.
  const defile = calme ? 0 : (temps * 42) % 22;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, plan.tapisY + plan.tapisH * 0.72, largeur, plan.tapisH * 0.28);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let x = x0 - 22 + defile; x < x1 + 22; x += 22) {
    ctx.fillRect(x, plan.tapisY + plan.tapisH * 0.72, 8, plan.tapisH * 0.28);
  }
  ctx.restore();

  ctx.fillStyle = MAISON.acier;
  for (const cx of [x0 + 8, x1 - 8]) {
    ctx.beginPath();
    ctx.arc(cx, plan.tapisY + plan.tapisH / 2, plan.tapisH * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Une pastille de couleur : ce que la molette d'un poste affiche en ce moment. */
function couleurDuReglage(poste: string, reglages: Reglages): string | null {
  switch (poste) {
    case 'garniture':
      return reglages.garniture === 'aucune' ? null : GARNITURE_TEINTES[reglages.garniture];
    case 'glacage':
      return couleurGlacage(reglages.glacage);
    default:
      return null;
  }
}

const ICONES: Record<string, string> = {
  moule: '◻',
  pate: '◒',
  garniture: '≈',
  four: '♨',
  glacage: '◍',
  finition: '∿',
  decor: '✿',
};

/** Les plaques sous le tapis : le nom du poste, sa zone, et son réglage. */
function dessinerPlaques(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  chaine: Chaine,
  posteActif: string | null,
): void {
  const ouverts = new Set(chaine.palier.postes);
  for (const repere of REPERES) {
    if (!ouverts.has(repere.poste)) continue;
    const cx = xDe(plan, repere.position);
    const actif = posteActif === repere.poste;
    const occupe = chaine.pieces.some(
      (p) => !p.passes.includes(repere.poste) && Math.abs(p.x - repere.position) <= repere.rayon,
    );

    // La zone d'action, marquée sur le tapis pour les postes qui l'exigent.
    if (repere.genre === 'action' && repere.poste !== 'four') {
      const zx0 = xDe(plan, repere.position - repere.rayon);
      const zx1 = xDe(plan, repere.position + repere.rayon);
      ctx.fillStyle = occupe ? 'rgba(110,214,176,0.55)' : 'rgba(255,255,255,0.35)';
      ctx.fillRect(zx0, plan.tapisY - 3, zx1 - zx0, 3);
    }

    const l = plan.plaqueL;
    const h = plan.plaqueH;
    // La plaque du moule est à l'entrée exacte du tapis, donc à moitié dehors
    // si on la centre honnêtement. On la ramène dans l'écran : une plaque
    // rognée n'est ni lisible ni touchable, et le trait sur le tapis suffit à
    // dire où le poste agit vraiment.
    const x = Math.max(2, Math.min(plan.L - l - 2, cx - l / 2)) ;
    const y = plan.plaqueY;
    const cxPlaque = x + l / 2;

    ctx.fillStyle = occupe ? MAISON.menthe : actif ? '#ffffff' : 'rgba(255,255,255,0.72)';
    cheminArrondi(ctx, x, y, l, h, 10);
    ctx.fill();
    if (occupe || actif) {
      ctx.strokeStyle = occupe ? MAISON.menthe : 'rgba(74,33,48,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = MAISON.encre;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(h * 0.34)}px "Baloo 2", sans-serif`;
    ctx.fillText(ICONES[repere.poste] ?? '•', cxPlaque, y + h * 0.32);
    ctx.font = `600 ${Math.max(9, Math.round(h * 0.26))}px "Baloo 2", sans-serif`;
    ctx.fillText(repere.court, cxPlaque, y + h * 0.75);

    // Le trait qui rattache la plaque à l'endroit réel du tapis, quand les deux
    // ne coïncident plus.
    if (Math.abs(cxPlaque - cx) > 2) {
      ctx.strokeStyle = 'rgba(74,33,48,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, plan.tapisY + plan.tapisH);
      ctx.lineTo(cxPlaque, y);
      ctx.stroke();
    }

    const teinte = couleurDuReglage(repere.poste, chaine.reglages);
    if (teinte) {
      ctx.fillStyle = teinte;
      ctx.beginPath();
      ctx.arc(x + l - 8, y + 8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(74,33,48,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

/** Le distributeur de moules, à gauche : il montre la forme qui va sortir. */
function dessinerEntree(ctx: CanvasRenderingContext2D, plan: Plan, chaine: Chaine): void {
  const l = Math.max(34, Math.min(54, plan.gateauH * 0.6));
  const h = plan.gateauH * 0.78;
  const cx = xBorne(plan, 0, l);
  const haut = plan.tapisY - h - 2;

  ctx.fillStyle = MAISON.acier;
  cheminArrondi(ctx, cx - l / 2, haut, l, h, 8);
  ctx.fill();
  ctx.fillStyle = MAISON.acierSombre;
  ctx.fillRect(cx - l / 2, haut + h * 0.82, l, h * 0.18);

  const points = contour(chaine.reglages.moule, 48);
  const r = l * 0.3;
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = cx + p.x * r;
    const y = haut + h * 0.42 + p.y * r * 0.55;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = '#3f484e';
  ctx.fill();
  ctx.strokeStyle = '#eef2f4';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/**
 * La file d'attente, en haut à gauche.
 *
 * Elle occupe la place que la composition laisse libre, et elle y est utile :
 * le moule se règle **avant** que la pièce n'entre, donc savoir ce qui arrive
 * est la seule information dont on manque vraiment. Sans elle, on ne peut que
 * réagir.
 */
function dessinerFile(ctx: CanvasRenderingContext2D, plan: Plan, chaine: Chaine): void {
  const place = plan.carteY - 8;
  if (place < 46) return;
  const combien = Math.min(2, chaine.file.length);
  if (combien === 0) return;

  const taille = Math.min(place - 16, 52);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(74,33,48,0.5)';
  ctx.font = '600 11px "Baloo 2", sans-serif';
  ctx.fillText('À venir', plan.marge, 12);

  for (let i = 0; i < combien; i += 1) {
    const commande = chaine.file[i];
    if (!commande) continue;
    const x = plan.marge + i * (taille + 6);
    const y = 20;
    ctx.globalAlpha = i === 0 ? 0.95 : 0.6;
    ctx.fillStyle = '#fffaf2';
    cheminArrondi(ctx, x, y, taille, taille, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(74,33,48,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    dessinerGateau(ctx, commande.gateau, { x: x + 2, y: y + 2, largeur: taille - 4, hauteur: taille - 4 }, {
      points: 36,
    });
    ctx.globalAlpha = 1;
  }
}

/** Une carte de commande : le gâteau demandé, dessiné. C'est tout le message. */
function dessinerCarte(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  piece: Piece,
  visible: boolean,
): void {
  const l = plan.carteL;
  const h = plan.carteH;
  const cx = xBorne(plan, piece.x, l);
  const x = cx - l / 2;
  const y = plan.carteY;

  ctx.save();
  ctx.shadowColor = 'rgba(74,33,48,0.18)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#fffaf2';
  cheminArrondi(ctx, x, y, l, h, 12);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(74,33,48,0.14)';
  ctx.lineWidth = 1.5;
  cheminArrondi(ctx, x, y, l, h, 12);
  ctx.stroke();

  // Le petit onglet du haut, avec le prénom du client.
  ctx.fillStyle = MAISON.rose;
  cheminArrondi(ctx, x + l * 0.12, y - 6, l * 0.76, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(9, Math.round(l * 0.15))}px "Baloo 2", sans-serif`;
  ctx.fillText(piece.commande.client.nom, cx, y + 2);

  if (!visible) {
    // La carte est retournée : au dernier palier, c'est la mémoire qui joue.
    ctx.fillStyle = MAISON.rose;
    cheminArrondi(ctx, x + 4, y + 14, l - 8, h - 20, 9);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `800 ${Math.round(h * 0.3)}px "Baloo 2", sans-serif`;
    ctx.fillText('?', cx, y + 14 + (h - 20) / 2);
    return;
  }

  const zoneGateau: Boite = {
    x: x + 3,
    y: y + 14,
    largeur: l - 6,
    hauteur: h - 14 - (piece.commande.gateau.garniture !== 'aucune' ? 13 : 4),
  };
  dessinerGateau(ctx, piece.commande.gateau, zoneGateau, { points: 44 });

  if (piece.commande.gateau.garniture !== 'aucune') {
    const teinte = GARNITURE_TEINTES[piece.commande.gateau.garniture];
    const by = y + h - 9;
    ctx.fillStyle = teinte;
    cheminArrondi(ctx, cx - l * 0.3, by - 5, l * 0.6, 10, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.font = `700 ${Math.max(8, Math.round(l * 0.13))}px "Baloo 2", sans-serif`;
    ctx.fillText(piece.commande.gateau.garniture, cx, by);
  }
}

/** Le gâteau en cours, posé sur le tapis, avec ce qui lui manque encore. */
function dessinerPiece(ctx: CanvasRenderingContext2D, plan: Plan, piece: Piece): void {
  const largeur = Math.min(plan.gateauH * 1.05, (plan.L - plan.marge * 2) / 4);
  // Borné comme la carte : à la toute fin du tapis, un gâteau centré sur sa
  // position réelle sort à moitié de l'écran, et le dernier geste — poser les
  // décors — se ferait sur un objet qu'on ne voit plus.
  const cx = xBorne(plan, piece.x, largeur);
  dessinerGateau(
    ctx,
    piece.gateau,
    { x: cx - largeur / 2, y: plan.tapisY - plan.gateauH, largeur, hauteur: plan.gateauH },
    { ombre: true, points: 64 },
  );
}

/** La vitrine : le dernier gâteau servi, sa note, et ce que le client en dit. */
function dessinerVitrine(ctx: CanvasRenderingContext2D, plan: Plan, vitrine: EtatVitrine): void {
  const { livraison, age } = vitrine;
  const duree = 2.4;
  if (age > duree) return;
  const sortie = Math.max(0, (age - (duree - 0.4)) / 0.4);
  const entree = Math.min(1, age / 0.22);

  const l = Math.min(plan.L * 0.56, 240);
  const h = Math.min(plan.H * 0.62, 220);
  const x = (plan.L - l) / 2;
  const y = plan.H * 0.1 - sortie * 28;

  ctx.save();
  ctx.globalAlpha = entree * (1 - sortie);
  ctx.shadowColor = 'rgba(74,33,48,0.25)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#fffaf2';
  cheminArrondi(ctx, x, y, l, h, 18);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = entree * (1 - sortie);

  const parfait = livraison.bulletin.parfait;
  ctx.fillStyle = parfait ? MAISON.menthe : livraison.bulletin.fache ? MAISON.rouge : MAISON.or;
  cheminArrondi(ctx, x, y, l, 26, 18);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 14px "Baloo 2", sans-serif';
  ctx.fillText(
    parfait ? 'Parfait !' : livraison.bulletin.fache ? 'Raté…' : 'Ça ira',
    x + l / 2,
    y + 13,
  );

  dessinerGateau(
    ctx,
    livraison.piece.gateau,
    { x: x + 8, y: y + 30, largeur: l - 16, hauteur: h - 68 },
    { assiette: true, ombre: true, points: 84 },
  );

  // Les étoiles, du plein au vide.
  const etoiles = livraison.bulletin.etoiles;
  const taille = 13;
  const total = 5;
  const depart = x + l / 2 - ((total - 1) * (taille + 6)) / 2;
  for (let i = 0; i < total; i += 1) {
    ctx.fillStyle = i < etoiles ? MAISON.or : 'rgba(74,33,48,0.16)';
    etoile(ctx, depart + i * (taille + 6), y + h - 22, taille * 0.6);
  }
  ctx.restore();
}

function etoile(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rayon = i % 2 === 0 ? r : r * 0.44;
    const x = cx + Math.cos(angle) * rayon;
    const y = cy + Math.sin(angle) * rayon;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function dessinerEffets(ctx: CanvasRenderingContext2D, plan: Plan, effets: readonly Effet[]): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const effet of effets) {
    const t = Math.min(1, effet.age / effet.duree);
    const monte = effet.gros ? 60 : 34;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    ctx.fillStyle = effet.couleur;
    ctx.font = `800 ${effet.gros ? 22 : 15}px "Baloo 2", sans-serif`;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    const x = xDe(plan, effet.x);
    const y = plan.tapisY - plan.gateauH * 0.6 - t * monte;
    ctx.strokeText(effet.texte, x, y);
    ctx.fillText(effet.texte, x, y);
    ctx.restore();
  }
}

/** Une image complète. Le seul point d'entrée du rendu. */
export function dessinerScene(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  largeur: number,
  hauteur: number,
): void {
  const plan = planifier(largeur, hauteur);
  ctx.clearRect(0, 0, largeur, hauteur);
  dessinerDecor(ctx, plan);
  dessinerFile(ctx, plan, scene.chaine);
  dessinerEntree(ctx, plan, scene.chaine);
  dessinerTapis(ctx, plan, scene.temps, scene.calme);
  dessinerPlaques(ctx, plan, scene.chaine, scene.posteActif);

  // Du fond vers l'avant : le moule le plus avancé passe devant les autres.
  const rangees = [...scene.chaine.pieces].sort((a, b) => a.x - b.x);
  for (const piece of rangees) {
    dessinerCarte(ctx, plan, piece, carteVisible(scene.chaine, piece));
  }
  for (const piece of rangees) {
    dessinerPiece(ctx, plan, piece);
  }

  dessinerEffets(ctx, plan, scene.effets);
  if (scene.vitrine) dessinerVitrine(ctx, plan, scene.vitrine);
}

/** L'aperçu d'un gâteau seul, pour l'atelier : même code, cadre différent. */
export function dessinerApercu(
  ctx: CanvasRenderingContext2D,
  gateau: Gateau,
  largeur: number,
  hauteur: number,
): void {
  ctx.clearRect(0, 0, largeur, hauteur);

  // Tout est découpé dans le rectangle arrondi : sans cela, le plan de travail
  // ressort en carré sous un cadre arrondi, et l'aperçu a l'air de deux images
  // superposées par erreur.
  ctx.save();
  cheminArrondi(ctx, 0, 0, largeur, hauteur, 16);
  ctx.clip();

  const fond = ctx.createLinearGradient(0, 0, 0, hauteur);
  fond.addColorStop(0, '#ffe9f1');
  fond.addColorStop(1, melanger(MAISON.creme, '#ffffff', 0.4));
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, largeur, hauteur);

  const comptoir = hauteur * 0.8;
  ctx.fillStyle = nuancer(MAISON.bois, 0.32);
  ctx.fillRect(0, comptoir, largeur, hauteur - comptoir);
  ctx.fillStyle = nuancer(MAISON.bois, 0.12);
  ctx.fillRect(0, comptoir, largeur, 3);

  // Le gâteau se pose *sur* le comptoir : le cadre de dessin s'arrête juste
  // en dessous de la ligne, et l'assiette vient à cheval.
  dessinerGateau(ctx, gateau, { x: 0, y: 0, largeur, hauteur: comptoir + hauteur * 0.08 }, {
    assiette: true,
    ombre: true,
    points: 110,
  });
  ctx.restore();
}

/**
 * Quel poste se trouve sous le doigt ?
 *
 * Les plaques du tapis sont des cibles comme les autres, et taper directement
 * le poste dont on s'occupe est le geste naturel — l'onglet en bas est la
 * solution de repli, pas l'inverse. La zone de touche est élargie vers le haut
 * jusqu'au tapis pour atteindre les 44 px de la maison même quand la plaque
 * est plus courte.
 */
export function posteAuPoint(
  chaine: Chaine,
  largeur: number,
  hauteur: number,
  px: number,
  py: number,
): string | null {
  const plan = planifier(largeur, hauteur);
  if (py < plan.tapisY - 6) return null;
  const ouverts = new Set(chaine.palier.postes);
  const l = plan.plaqueL;
  for (const repere of REPERES) {
    if (!ouverts.has(repere.poste)) continue;
    // Exactement le même recadrage que le dessin : une cible qui n'est pas là
    // où l'on voit la plaque est pire que pas de cible du tout.
    const x = Math.max(2, Math.min(plan.L - l - 2, xDe(plan, repere.position) - l / 2));
    if (px >= x - 2 && px <= x + l + 2) return repere.poste;
  }
  return null;
}

/** La couleur d'un décor, pour les pastilles des pupitres. */
export function couleurDecor(decor: keyof typeof DECOR_TEINTES): string {
  return DECOR_TEINTES[decor];
}
