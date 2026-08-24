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
  SEUIL_POUBELLE,
  ZONE_DOREE,
  carteVisible,
  contour,
  couleurGlacage,
  melanger,
  nuancer,
  repartie,
  repereDe,
} from '@tartopom/engine';
import { dessinerGateau } from './gateau';
import type { Nuee, Secousse } from './particules';
import { dessinerVisage, humeurDeLaNote } from './visage';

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
  nuee: Nuee;
  secousse: Secousse;
  /** Écrire le signe des parfums sur les gâteaux. */
  motifs: boolean;
  /** L'identifiant du moule que la poubelle prendrait, souligné sur le tapis. */
  aJeter: number | null;
  /** Le poste que le didacticiel désigne, entouré tant que la bulle est là. */
  posteMontre: string | null;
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

/**
 * Les plaques sous le tapis : le nom du poste, sa zone, et son réglage.
 *
 * Elles sont réparties **régulièrement**, et non posées à l'aplomb de leur
 * poste. Deux raisons, toutes deux découvertes en regardant l'écran :
 *
 * — les postes du tapis ne sont pas régulièrement espacés (le four est large,
 *   la finition étroite), si bien que « Glaçage » et « Finition » se
 *   chevauchaient de neuf pixels sur un écran de 390. La seconde plaque
 *   recouvrait la fin du mot de la première, et l'on lisait « Glaçag » ;
 *
 * — la plaque du moule, à l'entrée exacte du tapis, sortait à moitié de
 *   l'écran : ni lisible, ni touchable.
 *
 * Un trait relie chaque plaque à l'endroit où son poste agit vraiment, et la
 * zone est en plus marquée sur le tapis lui-même. Ce qui décide reste donc à sa
 * place ; seule l'étiquette se range.
 */
function placeDeLaPlaque(plan: Plan, rang: number, combien: number): { x: number; l: number } {
  const disponible = plan.L - 4;
  const pas = disponible / combien;
  const l = Math.max(38, pas - 4);
  return { x: 2 + rang * pas + (pas - l) / 2, l };
}

function dessinerPlaques(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  chaine: Chaine,
  posteActif: string | null,
  posteMontre: string | null,
): void {
  const ouverts = REPERES.filter((r) => chaine.palier.postes.includes(r.poste));

  ouverts.forEach((repere, rang) => {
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

    const { x, l } = placeDeLaPlaque(plan, rang, ouverts.length);
    const h = plan.plaqueH;
    const y = plan.plaqueY;
    const cxPlaque = x + l / 2;

    const montre = posteMontre === repere.poste;
    ctx.fillStyle = occupe ? MAISON.menthe : actif ? '#ffffff' : 'rgba(255,255,255,0.72)';
    cheminArrondi(ctx, x, y, l, h, 10);
    ctx.fill();
    if (occupe || actif || montre) {
      ctx.strokeStyle = montre ? MAISON.or : occupe ? MAISON.menthe : 'rgba(74,33,48,0.25)';
      ctx.lineWidth = montre ? 3 : 2;
      ctx.stroke();
    }

    ctx.fillStyle = MAISON.encre;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(h * 0.34)}px "Baloo 2", sans-serif`;
    ctx.fillText(ICONES[repere.poste] ?? '•', cxPlaque, y + h * 0.32);

    // Le libellé rétrécit jusqu'à tenir dans sa plaque plutôt que d'être rogné.
    let taille = Math.max(9, Math.round(h * 0.26));
    ctx.font = `600 ${taille}px "Baloo 2", sans-serif`;
    while (taille > 7 && ctx.measureText(repere.court).width > l - 8) {
      taille -= 1;
      ctx.font = `600 ${taille}px "Baloo 2", sans-serif`;
    }
    ctx.fillText(repere.court, cxPlaque, y + h * 0.75);

    // Le trait qui rattache la plaque à l'endroit réel du tapis.
    if (Math.abs(cxPlaque - cx) > 3) {
      ctx.strokeStyle = 'rgba(74,33,48,0.24)';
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
  });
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
  motifs: boolean,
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

  // Le petit onglet du haut : la tête du client et son prénom. Le visage vient
  // de la graine que le modèle porte depuis toujours — sans lui, une commande
  // n'est qu'un prénom, et l'on ne se souvient pas de qui attend quoi.
  ctx.fillStyle = MAISON.rose;
  cheminArrondi(ctx, x + l * 0.1, y - 7, l * 0.8, 18, 9);
  ctx.fill();

  const rTete = 7;
  dessinerVisage(ctx, piece.commande.client.graine, x + l * 0.1 + rTete + 3, y + 2, {
    rayon: rTete,
    humeur: 'attente',
  });

  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(9, Math.round(l * 0.14))}px "Baloo 2", sans-serif`;
  ctx.fillText(piece.commande.client.nom, x + l * 0.1 + rTete * 2 + 6, y + 2);
  ctx.textAlign = 'center';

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
  dessinerGateau(ctx, piece.commande.gateau, zoneGateau, { points: 44, motifs });

  if (piece.commande.gateau.garniture !== 'aucune') {
    const teinte = GARNITURE_TEINTES[piece.commande.gateau.garniture];
    const by = y + h - 12;
    ctx.fillStyle = teinte;
    cheminArrondi(ctx, cx - l * 0.3, by - 5, l * 0.6, 10, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.font = `700 ${Math.max(8, Math.round(l * 0.13))}px "Baloo 2", sans-serif`;
    ctx.fillText(piece.commande.gateau.garniture, cx, by);
  }
}

/** Le gâteau en cours, posé sur le tapis, avec ce qui lui manque encore. */
function dessinerPiece(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  piece: Piece,
  motifs: boolean,
  vise: boolean,
): void {
  const largeur = Math.min(plan.gateauH * 1.05, (plan.L - plan.marge * 2) / 4);
  // Borné comme la carte : à la toute fin du tapis, un gâteau centré sur sa
  // position réelle sort à moitié de l'écran, et le dernier geste — poser les
  // décors — se ferait sur un objet qu'on ne voit plus.
  const cx = xBorne(plan, piece.x, largeur);

  // Le moule que la poubelle prendrait porte un halo rouge sous lui : le bouton
  // « Jeter » nomme déjà le client, mais on ne lit pas un bouton quand trois
  // moules avancent — on regarde le tapis.
  if (vise) {
    // Un anneau, pas une flaque : la première version peignait une ellipse
    // pleine sous le gâteau, qui se lisait comme une tache de coulis et non
    // comme une visée.
    ctx.save();
    ctx.strokeStyle = 'rgba(217,69,92,0.85)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, plan.tapisY - 3, largeur * 0.42, plan.tapisH * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  dessinerGateau(
    ctx,
    piece.gateau,
    { x: cx - largeur / 2, y: plan.tapisY - plan.gateauH, largeur, hauteur: plan.gateauH },
    { ombre: true, points: 64, motifs },
  );
}

/**
 * La vitrine : le dernier gâteau servi, la tête du client, et ce qu'il en dit.
 *
 * C'est le seul endroit du jeu où l'on voit quelqu'un en entier, et le seul
 * moment où cela compte : la note chiffrée dit *combien*, le visage dit *quoi*,
 * et c'est le visage qu'on retient.
 *
 * Elle a d'abord été un grand panneau au milieu de l'écran — et au neuvième
 * service, avec trois moules sur le tapis, elle couvrait deux cartes de
 * commande pendant deux secondes et demie. Une récompense qui coûte de
 * l'information n'est pas une récompense. C'est donc un bandeau court, calé
 * au-dessus de la bande des cartes : il ne mange que le mur.
 */
function dessinerVitrine(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  vitrine: EtatVitrine,
  motifs: boolean,
): void {
  const { livraison, age } = vitrine;
  const duree = 2.2;
  if (age > duree) return;
  const sortie = Math.max(0, (age - (duree - 0.4)) / 0.4);
  const entree = Math.min(1, age / 0.18);

  const h = Math.min(100, Math.max(72, plan.carteY - 14));
  const l = Math.min(plan.L - plan.marge * 2, 310);
  const x = (plan.L - l) / 2;
  const y = 6 - sortie * 22;

  ctx.save();
  ctx.globalAlpha = entree * (1 - sortie);
  ctx.shadowColor = 'rgba(74,33,48,0.28)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#fffaf2';
  cheminArrondi(ctx, x, y, l, h, 14);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = entree * (1 - sortie);
  ctx.beginPath();
  cheminArrondi(ctx, x, y, l, h, 14);
  ctx.clip();

  const b = livraison.bulletin;
  const bandeau = b.parfait ? MAISON.menthe : b.fache ? MAISON.rouge : MAISON.or;
  ctx.fillStyle = bandeau;
  ctx.fillRect(x, y, l, 20);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 12px "Baloo 2", sans-serif';
  ctx.fillText(b.parfait ? 'Parfait !' : b.fache ? 'Raté…' : 'Ça ira', x + l / 2, y + 10);

  // Le client à gauche, le gâteau au milieu, la note à droite : c'est l'ordre
  // dans lequel on regarde.
  const corps = y + 20;
  const rTete = Math.min(19, (h - 30) * 0.32);
  dessinerVisage(ctx, livraison.piece.commande.client.graine, x + rTete + 12, corps + rTete + 6, {
    rayon: rTete,
    humeur: humeurDeLaNote(b.etoiles, b.parfait),
  });
  ctx.fillStyle = MAISON.encre;
  ctx.font = '700 10px "Baloo 2", sans-serif';
  ctx.fillText(livraison.piece.commande.client.nom, x + rTete + 12, y + h - 9);

  const largeurGateau = Math.min(96, l * 0.34);
  dessinerGateau(
    ctx,
    livraison.piece.gateau,
    { x: x + rTete * 2 + 20, y: corps + 2, largeur: largeurGateau, hauteur: h - 26 },
    { assiette: true, points: 64, motifs },
  );

  // La note et la repartie, à droite.
  const droite = x + rTete * 2 + 24 + largeurGateau;
  const largeurDroite = x + l - droite - 10;
  const taille = 11;
  const depart = droite + largeurDroite / 2 - ((5 - 1) * (taille + 3)) / 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i < b.etoiles ? MAISON.or : 'rgba(74,33,48,0.16)';
    etoile(ctx, depart + i * (taille + 3), corps + 18, taille * 0.5);
  }
  ctx.fillStyle = 'rgba(74,33,48,0.72)';
  ctx.font = 'italic 500 10px "Nunito", sans-serif';
  const phrase = repartie(livraison.piece.commande.client, b.etoiles, livraison.piece.id);
  const mots = phrase.split(' ');
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of mots) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ctx.measureText(essai).width > largeurDroite && ligne) {
      lignes.push(ligne);
      ligne = mot;
    } else {
      ligne = essai;
    }
  }
  if (ligne) lignes.push(ligne);
  lignes.slice(0, 3).forEach((texte, i) => {
    ctx.fillText(texte, droite + largeurDroite / 2, corps + 38 + i * 12);
  });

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

  // La secousse déplace tout sauf la vitrine : un panneau qui tremble se lit
  // mal, et c'est précisément le moment où l'on veut lire.
  const tremblement = scene.secousse.decalage(scene.calme);
  ctx.save();
  ctx.translate(tremblement.x, tremblement.y);

  dessinerDecor(ctx, plan);
  dessinerFile(ctx, plan, scene.chaine);
  dessinerEntree(ctx, plan, scene.chaine);
  dessinerTapis(ctx, plan, scene.temps, scene.calme);
  dessinerPlaques(ctx, plan, scene.chaine, scene.posteActif, scene.posteMontre);

  // Du fond vers l'avant : le moule le plus avancé passe devant les autres.
  const rangees = [...scene.chaine.pieces].sort((a, b) => a.x - b.x);
  for (const piece of rangees) {
    dessinerCarte(ctx, plan, piece, carteVisible(scene.chaine, piece), scene.motifs);
  }
  for (const piece of rangees) {
    dessinerPiece(ctx, plan, piece, scene.motifs, piece.id === scene.aJeter);
  }

  scene.nuee.dessiner(ctx);
  dessinerEffets(ctx, plan, scene.effets);
  ctx.restore();

  if (scene.vitrine) dessinerVitrine(ctx, plan, scene.vitrine, scene.motifs);
}

/**
 * Où se trouve un poste à l'écran, pour y faire jaillir de la farine ou de la
 * vapeur. Les particules doivent sortir de l'endroit où le geste a lieu, sinon
 * elles décorent au lieu d'informer.
 */
export function pointDuPoste(
  largeur: number,
  hauteur: number,
  position: number,
): { x: number; y: number } {
  const plan = planifier(largeur, hauteur);
  return { x: xDe(plan, position), y: plan.tapisY - plan.gateauH * 0.45 };
}

/** Le point où un gâteau livré quitte le tapis. */
export function pointDeSortie(largeur: number, hauteur: number): { x: number; y: number } {
  return pointDuPoste(largeur, hauteur, 0.97);
}

/** Le seuil de la poubelle, exposé pour que l'écran sache quand allumer le bouton. */
export { SEUIL_POUBELLE };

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
  const ouverts = REPERES.filter((r) => chaine.palier.postes.includes(r.poste));
  for (let rang = 0; rang < ouverts.length; rang += 1) {
    // Exactement la même répartition que le dessin : une cible qui n'est pas là
    // où l'on voit la plaque est pire que pas de cible du tout.
    const { x, l } = placeDeLaPlaque(plan, rang, ouverts.length);
    if (px >= x - 2 && px <= x + l + 2) return ouverts[rang]?.poste ?? null;
  }
  return null;
}

/** La couleur d'un décor, pour les pastilles des pupitres. */
export function couleurDecor(decor: keyof typeof DECOR_TEINTES): string {
  return DECOR_TEINTES[decor];
}

/**
 * L'aperçu d'un gâteau seul, pour l'atelier : même code, cadre différent.
 *
 * Tout est découpé dans le rectangle arrondi. Sans cela, le plan de travail
 * ressort en carré sous un cadre arrondi, et l'aperçu a l'air de deux images
 * superposées par erreur.
 */
export function dessinerApercu(
  ctx: CanvasRenderingContext2D,
  gateau: Gateau,
  largeur: number,
  hauteur: number,
  motifs = false,
): void {
  ctx.clearRect(0, 0, largeur, hauteur);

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
    motifs,
  });
  ctx.restore();
}
