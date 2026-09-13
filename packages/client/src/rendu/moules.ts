/**
 * Les moules sur le tapis, et leur fil de couleur.
 *
 * Chaque moule est dessiné par `dessinerGateau` (inchangé), du fond vers
 * l'avant : le plus avancé passe devant. Le fil est la seule chose neuve, et il
 * coûte deux lignes : un trait de la couleur de la carte, qui remonte du moule
 * jusqu'au bord haut du canvas, à l'abscisse de sa carte dans la file. C'est
 * lui qui rattache la référence fixe (la carte, loi 1) à l'objet qui bouge.
 *
 * L'anneau d'alerte n'entoure que le moule **vraiment compromis** : v1
 * l'allumait sur le moule le plus avancé passé le milieu, c'est-à-dire en
 * permanence à trois moules — un signal permanent n'est pas un signal.
 */

import { MAISON } from '@tartotom/engine';
import type { CarteVue, Vue } from '../vue';
import { dessinerGateau } from './gateau';
import { marquerAnneau, marquerGateau, nommer } from './marques';
import type { Plan } from './plan';
import { xBorne } from './plan';

export interface OptionsMoules {
  motifs?: boolean;
  calme?: boolean;
  /** L'abscisse, dans le canvas, de la carte de chaque moule : le haut de son fil. */
  ancres?: Readonly<Record<number, number>>;
  /** Les prélèvements en cours : la progression (0 à 1) de l'obturateur, et sa couleur. */
  obturateurs?: Readonly<Record<number, { progression: number; couleur: string }>>;
}

/** Le bout de tapis pendant lequel le moule tombe : 180 ms à trente secondes de traversée. */
export const CHUTE = 0.02;
/** D'où il tombe, en points. */
export const HAUTEUR_DE_CHUTE = 22;

/**
 * Geste signature 2 : le moule tombe au lieu d'apparaître. Une chute depuis
 * vingt-deux points, puis un rebond amorti (`|sin|` décroissant), le tout sur
 * les deux premiers centièmes de tapis. En mode calme, il est déjà posé.
 */
export function chuteDe(avancement: number, calme = false): number {
  if (calme || avancement >= CHUTE || avancement < 0) return 0;
  const t = avancement / CHUTE;
  if (t < 0.55) {
    const c = t / 0.55;
    return HAUTEUR_DE_CHUTE * (1 - c * c);
  }
  const r = (t - 0.55) / 0.45;
  return 3 * Math.abs(Math.sin(r * Math.PI)) * (1 - r);
}

/** La largeur d'un moule sur le tapis, bornée par la place entre deux postes. */
export function largeurDuMoule(plan: Plan): number {
  return Math.min(plan.gateauH * 1.05, plan.tapisL / 4);
}

function dessinerFil(ctx: CanvasRenderingContext2D, plan: Plan, carte: CarteVue, cx: number, ancre: number) {
  nommer(ctx, `fil:${carte.pieceId}`);
  ctx.save();
  ctx.strokeStyle = carte.couleur;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.moveTo(cx, plan.tapisY - plan.gateauH * 0.95);
  ctx.lineTo(ancre, 0);
  ctx.stroke();
  ctx.restore();
}

/**
 * Geste signature 4 : l'obturateur du prélèvement. Une lame de la couleur du
 * verdict passe sur le moule de haut en bas puis se retire — la couleur tombe
 * dedans comme un tampon.
 */
function dessinerObturateur(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  cx: number,
  largeur: number,
  o: { progression: number; couleur: string },
): void {
  const ouverture = 1 - Math.abs(2 * o.progression - 1);
  const haut = plan.tapisY - plan.gateauH;
  nommer(ctx, 'obturateur');
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = o.couleur;
  ctx.fillRect(cx - largeur / 2, haut, largeur, plan.gateauH * ouverture);
  ctx.restore();
}

function dessinerAnneau(ctx: CanvasRenderingContext2D, plan: Plan, cx: number, largeur: number) {
  nommer(ctx, 'anneau');
  marquerAnneau(ctx, cx, plan.tapisY);
  ctx.save();
  ctx.strokeStyle = MAISON.alerte;
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, plan.tapisY - 3, largeur * 0.42, plan.tapisH * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function dessinerMoules(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  vue: Vue,
  options: OptionsMoules = {},
): void {
  const largeur = largeurDuMoule(plan);
  const cartes = [...vue.file].sort((a, b) => a.avancement - b.avancement);

  for (const carte of cartes) {
    const cx = xBorne(plan, carte.avancement, largeur);
    dessinerFil(ctx, plan, carte, cx, options.ancres?.[carte.pieceId] ?? cx);
    if (carte.compromis) dessinerAnneau(ctx, plan, cx, largeur);

    const chute = chuteDe(carte.avancement, options.calme ?? false);
    nommer(ctx, `moule:${carte.pieceId}`);
    marquerGateau(ctx, cx, plan.tapisY - chute);
    dessinerGateau(
      ctx,
      carte.enCours,
      { x: cx - largeur / 2, y: plan.tapisY - plan.gateauH - chute, largeur, hauteur: plan.gateauH },
      { ombre: true, points: 64, motifs: options.motifs ?? false },
    );
    const obturateur = options.obturateurs?.[carte.pieceId];
    if (obturateur) dessinerObturateur(ctx, plan, cx, largeur, obturateur);
  }
}
