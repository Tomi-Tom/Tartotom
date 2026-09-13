/**
 * Le décor et le tapis : le mur, le carrelage, la bande d'acier, ses galets,
 * et les zones des postes peintes dessus **à leur vraie largeur**.
 *
 * Plus de plaques réparties régulièrement, plus de trait de rattrapage entre la
 * plaque et le poste (P1 de l'audit : 426 px d'écart sur 1 280 entre la plaque
 * FOUR et le four). Chaque zone est un aplat clair sur le tapis, exactement là
 * où le moteur accepte le geste, avec son nom court dedans quand la place le
 * permet, et posé dessous sinon.
 */

import type { Chaine } from '@tartotom/engine';
import { MAISON, POSTES, repereDe } from '@tartotom/engine';
import { cheminArrondi } from './apercu';
import { nommer } from './marques';
import type { Plan } from './plan';
import { xDe, zonePeinte } from './plan';
import { POLICE_PLAQUE } from './polices';

/** Le mur, le carrelage et le plan de travail : ce qui ne bouge jamais. */
export function dessinerDecor(ctx: CanvasRenderingContext2D, plan: Plan): void {
  const { L, H } = plan;
  nommer(ctx, 'decor');
  const fond = ctx.createLinearGradient(0, 0, 0, H);
  fond.addColorStop(0, MAISON.meubleClair);
  fond.addColorStop(0.42, MAISON.vitrineSombre);
  fond.addColorStop(0.78, MAISON.vitrine);
  fond.addColorStop(1, MAISON.vitrineVive);
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, L, H);

  // Le halo de la lampe, posé au ras du tapis.
  const lampe = ctx.createRadialGradient(L / 2, plan.tapisY, 0, L / 2, plan.tapisY, Math.max(L, H) * 0.7);
  lampe.addColorStop(0, 'rgba(255,248,234,0.75)');
  lampe.addColorStop(0.5, 'rgba(255,248,234,0.16)');
  lampe.addColorStop(1, 'rgba(255,248,234,0)');
  ctx.fillStyle = lampe;
  ctx.fillRect(0, 0, L, H);

  // Un carrelage très pâle : il donne l'échelle sans attirer l'œil.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = 'rgba(42,33,28,0.055)';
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

  // Le comptoir, sous le tapis : le bois qu'on voit sous une vitrine.
  const front = plan.tapisY + plan.tapisH + Math.max(4, H * 0.012);
  if (front < H - 4) {
    ctx.fillStyle = MAISON.meuble;
    ctx.fillRect(0, front, L, H - front);
    ctx.fillStyle = MAISON.laitonSombre;
    ctx.fillRect(0, front, L, 2);
  }
}

/** Le nom tient-il dans la zone ? Mesuré, pas deviné. */
function tientDans(ctx: CanvasRenderingContext2D, texte: string, largeur: number): boolean {
  const mesure = ctx.measureText(texte).width;
  return mesure === 0 || mesure + 10 <= largeur;
}

/** Le tapis, ses galets qui défilent, et les zones des postes ouverts. */
export function dessinerTapis(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  chaine: Chaine,
  temps: number,
  calme: boolean,
): void {
  const x0 = xDe(plan, 0) - 6;
  const x1 = xDe(plan, 1) + 6;
  const largeur = x1 - x0;

  // Les zones d'abord : elles sont **sous** le tapis d'acier, comme des aplats
  // peints sur le plan de travail, et montent jusqu'à la hauteur d'un gâteau.
  const ouverts = new Set(chaine.palier.postes);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const poste of POSTES) {
    if (!ouverts.has(poste)) continue;
    const z = zonePeinte(plan, poste);
    const repere = repereDe(poste);
    nommer(ctx, `zone:${poste}`);
    ctx.fillStyle =
      poste === 'four'
        ? 'rgba(201, 162, 39, 0.16)'
        : repere.genre === 'reglage'
          ? 'rgba(60, 110, 143, 0.13)'
          : 'rgba(60, 110, 143, 0.2)';
    ctx.fillRect(z.x, z.y, z.largeur, z.hauteur);
    ctx.fillStyle = 'rgba(60, 110, 143, 0.35)';
    ctx.fillRect(z.x, z.y, 1, z.hauteur);
    ctx.fillRect(z.x + z.largeur - 1, z.y, 1, z.hauteur);

    // Le nom, dans la zone si la place le permet, posé dessous sinon.
    const taille = Math.max(10, Math.min(15, z.largeur / 4));
    ctx.font = `600 ${taille}px ${POLICE_PLAQUE}`;
    ctx.fillStyle = MAISON.encreDouce;
    nommer(ctx, `nom:${poste}`);
    const cx = z.x + z.largeur / 2;
    const y = tientDans(ctx, repere.court, z.largeur)
      ? z.y + taille
      : plan.tapisY + plan.tapisH + Math.max(8, taille);
    ctx.fillText(repere.court, cx, y);
  }
  ctx.restore();

  // La bande d'acier.
  nommer(ctx, 'tapis');
  ctx.fillStyle = MAISON.acierSombre;
  cheminArrondi(ctx, x0, plan.tapisY, largeur, plan.tapisH, plan.tapisH / 2);
  ctx.fill();
  ctx.fillStyle = MAISON.acierNoir;
  ctx.fillRect(x0 + 2, plan.tapisY + plan.tapisH * 0.72, largeur - 4, plan.tapisH * 0.28);

  // Les galets, qui défilent : c'est le seul indice de vitesse. En mode calme,
  // ils ne bougent pas.
  const pas = 22;
  const defile = calme ? 0 : (temps * 42) % pas;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, plan.tapisY, largeur, plan.tapisH * 0.72);
  ctx.clip();
  nommer(ctx, 'galets');
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = x0 - pas + defile; x < x1 + pas; x += pas) {
    // Rogné aux bords du tapis : le découpage le ferait aussi, mais ce qui ne
    // sort pas du cadre n'a pas besoin d'être découpé.
    const gx = Math.max(x0, x);
    const gl = Math.min(x1, x + 7) - gx;
    if (gl > 0) ctx.fillRect(gx, plan.tapisY + 2, gl, plan.tapisH * 0.72 - 4);
  }
  ctx.restore();

  // Les deux rouleaux.
  nommer(ctx, 'rouleaux');
  ctx.fillStyle = MAISON.acier;
  for (const cx of [x0 + 6, x1 - 6]) {
    ctx.beginPath();
    ctx.arc(cx, plan.tapisY + plan.tapisH / 2, plan.tapisH * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }
}
