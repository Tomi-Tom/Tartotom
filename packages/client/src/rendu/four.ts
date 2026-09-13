/**
 * Le four : la bande dorée sur le tapis, et l'arc porté par le gâteau.
 *
 * L'arc de v1 est repris **sans le modifier** : la jauge et sa cible sont le
 * même objet, et juger qu'une aiguille est dans un secteur est la tâche
 * perceptive la plus simple qui soit. Ses secteurs sont aux seuils exacts du
 * moteur — sans quoi la jauge et la bande se contrediraient d'un ou deux
 * pixels, et c'est de ce genre de contradiction qu'on accuse ensuite ses
 * doigts. Seule la bande change : elle se cale sur `zonePeinte(plan, 'four')`.
 */

import type { Piece } from '@tartotom/engine';
import { CUISSON_BANDE, MAISON, SEUIL_CRU, SEUIL_PALE, ZONE_DOREE, avancementDansLaZone, dansLaZone } from '@tartotom/engine';
import { marquerPart, nommer } from './marques';
import { largeurDuMoule } from './moules';
import type { Plan } from './plan';
import { xBorne, zonePeinte } from './plan';

/** La bande de cuisson, peinte à même le tapis, à la vraie largeur de la zone. */
function dessinerBande(ctx: CanvasRenderingContext2D, plan: Plan, temps: number, calme: boolean): void {
  const z = zonePeinte(plan, 'four');
  const y = plan.tapisY;
  const h = plan.tapisH * 0.72;
  const bande = ctx.createLinearGradient(z.x, 0, z.x + z.largeur, 0);
  bande.addColorStop(0, CUISSON_BANDE.froid);
  bande.addColorStop(SEUIL_CRU, CUISSON_BANDE.pale);
  bande.addColorStop(ZONE_DOREE.debut, CUISSON_BANDE.dore);
  bande.addColorStop((ZONE_DOREE.debut + ZONE_DOREE.fin) / 2, CUISSON_BANDE.doreVif);
  bande.addColorStop(ZONE_DOREE.fin, CUISSON_BANDE.dore);
  bande.addColorStop(Math.min(0.99, ZONE_DOREE.fin + 0.04), CUISSON_BANDE.trop);
  bande.addColorStop(1, CUISSON_BANDE.brule);
  nommer(ctx, 'bande:four');
  ctx.fillStyle = bande;
  ctx.fillRect(z.x, y, z.largeur, h);

  // La braise : une lueur qui pulse sous la zone dorée. Immobile en mode calme.
  const battement = calme ? 0.5 : 0.5 + 0.5 * Math.sin(temps * 2.4);
  nommer(ctx, 'braise');
  ctx.save();
  ctx.globalAlpha = 0.18 + 0.22 * battement;
  ctx.fillStyle = CUISSON_BANDE.doreVif;
  const bx = z.x + z.largeur * ZONE_DOREE.debut;
  ctx.fillRect(bx, y - 3, z.largeur * (ZONE_DOREE.fin - ZONE_DOREE.debut), h + 6);
  ctx.restore();

  // Les bornes de la zone dorée, en clair : sans elles, le dégradé est joli
  // mais on ne sait pas exactement où appuyer.
  nommer(ctx, 'bornes:four');
  ctx.strokeStyle = MAISON.craie;
  ctx.lineWidth = 2;
  for (const borne of [ZONE_DOREE.debut, ZONE_DOREE.fin]) {
    const bx2 = z.x + z.largeur * borne;
    ctx.beginPath();
    ctx.moveTo(bx2, y);
    ctx.lineTo(bx2, y + h);
    ctx.stroke();
  }
}

/** L'arc de cuisson de v1, tel quel : quatre secteurs aux seuils du moteur, une aiguille. */
export function dessinerArcDuFour(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rayon: number,
  avancement: number,
): void {
  const DEPART = Math.PI * 0.82;
  const ETENDUE = Math.PI * 1.36;
  const angle = (t: number) => DEPART + ETENDUE * t;

  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineWidth = Math.max(3, rayon * 0.13);

  const bandes: [number, number, string][] = [
    [0, SEUIL_CRU, MAISON.acierSombre],
    [SEUIL_CRU, SEUIL_PALE, MAISON.vitrineSombre],
    [SEUIL_PALE, ZONE_DOREE.fin, MAISON.laitonVitrine],
    [ZONE_DOREE.fin, 1, MAISON.alerteSombre],
  ];
  nommer(ctx, 'arc:four');
  for (const [de, vers, couleur] of bandes) {
    ctx.strokeStyle = couleur;
    marquerPart(ctx, vers);
    ctx.beginPath();
    ctx.arc(cx, cy, rayon, angle(de), angle(vers));
    ctx.stroke();
  }

  // L'aiguille : un trait franc en travers de l'arc, pas une pastille posée
  // dessus — on doit voir de quel côté du seuil elle tombe, au pixel près.
  const a = angle(Math.min(1, Math.max(0, avancement)));
  const dedansLaBande = avancement >= SEUIL_PALE && avancement <= ZONE_DOREE.fin;
  nommer(ctx, 'aiguille:four');
  ctx.strokeStyle = dedansLaBande ? MAISON.okSombre : MAISON.encre;
  ctx.lineWidth = Math.max(2.5, rayon * 0.1);
  ctx.lineCap = 'round';
  const dedansR = rayon - Math.max(4, rayon * 0.17);
  const dehorsR = rayon + Math.max(4, rayon * 0.17);
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(a) * dedansR, cy + Math.sin(a) * dedansR);
  ctx.lineTo(cx + Math.cos(a) * dehorsR, cy + Math.sin(a) * dehorsR);
  ctx.stroke();
  ctx.restore();
}

/**
 * Le four : la bande, puis l'arc du gâteau qui cuit, s'il y en a un. Un gâteau
 * déjà défourné n'a plus d'arc — sa cuisson est jouée, on la voit à sa couleur.
 */
export function dessinerFour(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  piece: Piece | undefined,
  calme: boolean,
  temps = 0,
): void {
  dessinerBande(ctx, plan, temps, calme);
  if (!piece || piece.defourneA !== null || !dansLaZone('four', piece.x)) return;
  const largeur = largeurDuMoule(plan);
  const cx = xBorne(plan, piece.x, largeur);
  dessinerArcDuFour(
    ctx,
    cx,
    plan.tapisY - plan.gateauH * 0.5,
    Math.min(plan.gateauH * 0.46, largeur * 0.58),
    avancementDansLaZone('four', piece.x),
  );
}
