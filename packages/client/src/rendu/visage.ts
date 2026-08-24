/**
 * Les visages, tirés d'un entier.
 *
 * Le modèle du client porte une graine depuis le premier jour et personne ne la
 * dessinait : les commandes n'avaient qu'un prénom, et une pâtisserie sans
 * personne dedans se joue comme un tableur. Un visage tient ici en six
 * décisions — teint, coiffure, couleur de cheveux, yeux, accessoire,
 * vêtement — soit un peu plus de dix mille têtes différentes, pour zéro octet
 * livré.
 *
 * La bouche, elle, ne vient pas de la graine mais de l'**humeur** : c'est la
 * seule partie du visage qui change entre le moment où le client commande et
 * celui où il repart, et c'est donc la seule chose qu'on regarde vraiment.
 */

export type Humeur = 'attente' | 'ravi' | 'content' | 'fache';

const TEINTS = ['#f6d9c0', '#eec39a', '#d9a276', '#b57a4d', '#8d5524', '#5c3a1e'] as const;
const CHEVEUX = ['#2b2118', '#5a3a22', '#a8632c', '#d9b166', '#8a8f96', '#7b4a8c'] as const;
const VETEMENTS = ['#ef8fb4', '#6ed6b0', '#f2b544', '#8fb8ff', '#d9455c', '#a89bd6'] as const;

/** Six bits extraits de la graine, à partir du rang demandé. */
function tranche(graine: number, rang: number, combien: number): number {
  return Math.floor(graine / 2 ** rang) % combien;
}

export interface OptionsVisage {
  /** Rayon de la tête, en points CSS. */
  rayon: number;
  humeur: Humeur;
  /** Dessiner les épaules et le col sous la tête. */
  buste?: boolean;
}

/**
 * Peint un visage centré en (cx, cy).
 *
 * Tout est proportionnel au rayon : la même fonction sert pour la pastille de
 * seize pixels d'une carte de commande et pour les soixante pixels de la
 * vitrine, sans qu'aucune épaisseur ne soit écrite en dur.
 */
export function dessinerVisage(
  ctx: CanvasRenderingContext2D,
  graine: number,
  cx: number,
  cy: number,
  options: OptionsVisage,
): void {
  const r = options.rayon;
  const g = Math.abs(Math.floor(graine)) || 1;

  const teint = TEINTS[tranche(g, 0, TEINTS.length)] as string;
  const coiffure = tranche(g, 3, 6);
  const cheveux = CHEVEUX[tranche(g, 6, CHEVEUX.length)] as string;
  const yeux = tranche(g, 9, 4);
  const accessoire = tranche(g, 11, 5); // 0 et 1 : rien ; 2 : lunettes ; 3 : toque ; 4 : nœud
  const vetement = VETEMENTS[tranche(g, 14, VETEMENTS.length)] as string;

  ctx.save();

  if (options.buste) {
    ctx.fillStyle = vetement;
    ctx.beginPath();
    ctx.moveTo(cx - r * 1.45, cy + r * 2.1);
    ctx.quadraticCurveTo(cx, cy + r * 0.55, cx + r * 1.45, cy + r * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.95, r * 0.42, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Le cou, puis la tête. Un ovale légèrement plus haut que large : un cercle
  // parfait se lit comme un ballon, pas comme quelqu'un.
  ctx.fillStyle = teint;
  ctx.fillRect(cx - r * 0.26, cy + r * 0.5, r * 0.52, r * 0.55);
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.86, r, 0, 0, Math.PI * 2);
  ctx.fill();

  // Les oreilles, sauf sous une coiffure qui les couvre.
  if (coiffure !== 2) {
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.86, cy + r * 0.08, r * 0.14, r * 0.2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + r * 0.86, cy + r * 0.08, r * 0.14, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Les cheveux : six silhouettes franches, parce qu'à seize pixels une mèche
  // ne se voit pas mais une masse, si.
  ctx.fillStyle = cheveux;
  switch (coiffure) {
    case 0: // en brosse
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.55, r * 0.88, r * 0.5, 0, Math.PI, 0);
      ctx.fill();
      break;
    case 1: // raie sur le côté
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.4, r * 0.9, r * 0.66, 0, Math.PI, 0);
      ctx.lineTo(cx + r * 0.9, cy - r * 0.1);
      ctx.quadraticCurveTo(cx + r * 0.2, cy - r * 0.32, cx - r * 0.9, cy - r * 0.05);
      ctx.closePath();
      ctx.fill();
      break;
    case 2: // carré long
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.25, r * 1.02, r * 0.95, 0, Math.PI, 0);
      ctx.rect(cx - r * 1.02, cy - r * 0.25, r * 0.34, r * 1.2);
      ctx.rect(cx + r * 0.68, cy - r * 0.25, r * 0.34, r * 1.2);
      ctx.fill();
      ctx.fillStyle = teint;
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.02, r * 0.66, r * 0.7, 0, Math.PI, 0);
      ctx.fill();
      break;
    case 3: // chignon
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.45, r * 0.9, r * 0.58, 0, Math.PI, 0);
      ctx.ellipse(cx, cy - r * 1.15, r * 0.36, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 4: // frisé
      for (const [dx, dy, rr] of [
        [-0.68, -0.6, 0.36],
        [-0.24, -0.86, 0.4],
        [0.24, -0.86, 0.4],
        [0.68, -0.6, 0.36],
        [0, -0.62, 0.42],
      ] as const) {
        ctx.beginPath();
        ctx.arc(cx + r * dx, cy + r * dy, r * rr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    default: // dégarni : deux touffes sur les côtés
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.62, cy - r * 0.3, r * 0.3, r * 0.34, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + r * 0.62, cy - r * 0.3, r * 0.3, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  // Les yeux. Le regard suit l'humeur : levé quand on attend, plissé quand on
  // est ravi, baissé quand on est fâché.
  const oeilY = cy + (options.humeur === 'fache' ? r * 0.08 : 0);
  ctx.fillStyle = '#33251f';
  if (options.humeur === 'ravi' || yeux === 3) {
    ctx.strokeStyle = '#33251f';
    ctx.lineWidth = Math.max(1, r * 0.11);
    ctx.lineCap = 'round';
    for (const dx of [-0.34, 0.34]) {
      ctx.beginPath();
      ctx.arc(cx + r * dx, oeilY + r * 0.06, r * 0.19, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else {
    const large = yeux === 1 ? 0.15 : 0.12;
    for (const dx of [-0.34, 0.34]) {
      ctx.beginPath();
      ctx.ellipse(cx + r * dx, oeilY, r * large, r * (yeux === 2 ? 0.1 : 0.16), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const dx of [-0.38, 0.3]) {
      ctx.beginPath();
      ctx.arc(cx + r * dx, oeilY - r * 0.05, r * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Les sourcils, seulement quand ils disent quelque chose.
  if (options.humeur === 'fache') {
    ctx.strokeStyle = cheveux;
    ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.52, cy - r * 0.3);
    ctx.lineTo(cx - r * 0.16, cy - r * 0.14);
    ctx.moveTo(cx + r * 0.52, cy - r * 0.3);
    ctx.lineTo(cx + r * 0.16, cy - r * 0.14);
    ctx.stroke();
  }

  // La bouche : quatre humeurs, quatre courbures.
  ctx.strokeStyle = '#8d4b52';
  ctx.lineWidth = Math.max(1, r * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath();
  const bY = cy + r * 0.45;
  if (options.humeur === 'ravi') {
    ctx.moveTo(cx - r * 0.3, bY - r * 0.05);
    ctx.quadraticCurveTo(cx, bY + r * 0.4, cx + r * 0.3, bY - r * 0.05);
  } else if (options.humeur === 'content') {
    ctx.moveTo(cx - r * 0.24, bY);
    ctx.quadraticCurveTo(cx, bY + r * 0.2, cx + r * 0.24, bY);
  } else if (options.humeur === 'fache') {
    ctx.moveTo(cx - r * 0.26, bY + r * 0.16);
    ctx.quadraticCurveTo(cx, bY - r * 0.2, cx + r * 0.26, bY + r * 0.16);
  } else {
    ctx.moveTo(cx - r * 0.2, bY + r * 0.04);
    ctx.lineTo(cx + r * 0.2, bY + r * 0.04);
  }
  ctx.stroke();

  // Les joues, quand on est content : c'est ce qui fait la différence entre un
  // sourire et une bouche courbée.
  if (options.humeur === 'ravi' || options.humeur === 'content') {
    ctx.fillStyle = 'rgba(239,143,180,0.45)';
    for (const dx of [-0.55, 0.55]) {
      ctx.beginPath();
      ctx.ellipse(cx + r * dx, cy + r * 0.34, r * 0.19, r * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (accessoire === 2) {
    ctx.strokeStyle = 'rgba(60,45,40,0.85)';
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.34, cy, r * 0.26, r * 0.24, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + r * 0.34, cy, r * 0.26, r * 0.24, 0, 0, Math.PI * 2);
    ctx.moveTo(cx - r * 0.08, cy);
    ctx.lineTo(cx + r * 0.08, cy);
    ctx.stroke();
  } else if (accessoire === 3) {
    ctx.fillStyle = '#fdf6ea';
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 1.02, r * 0.62, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - r * 0.66, cy - r * 0.98, r * 1.32, r * 0.26);
  } else if (accessoire === 4) {
    ctx.fillStyle = '#ef8fb4';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.68, cy - r * 0.72, r * 0.2, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx - r * 0.34, cy - r * 0.84, r * 0.2, r * 0.14, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** L'humeur que donne une note : c'est ce que le client montre en repartant. */
export function humeurDeLaNote(etoiles: number, parfait: boolean): Humeur {
  if (parfait) return 'ravi';
  if (etoiles >= 3) return 'content';
  if (etoiles >= 2) return 'attente';
  return 'fache';
}
