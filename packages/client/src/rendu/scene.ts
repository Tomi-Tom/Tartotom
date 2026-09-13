/**
 * La scène : ce qui bouge, et rien d'autre — un orchestrateur.
 *
 * Le canvas ne porte que la bande du milieu. Il lit la chaîne et la vue depuis
 * la même référence mutable que l'écran, soixante fois par seconde, sans passer
 * par React, et appelle les cinq modules dans l'ordre : le décor, le tapis, le
 * four, les moules, la vitrine ; puis les particules et les effets, avec la
 * secousse autour. Le fichier de 1 326 lignes de v1 tient ici en moins de cent
 * vingt, et chaque module a son test.
 */

import type { Chaine, Gateau } from '@tartotom/engine';
import { pieceAuPoste } from '@tartotom/engine';
import type { Vue } from '../vue';
import { dessinerFour } from './four';
import { marquerCouche, nommer } from './marques';
import { dessinerMoules } from './moules';
import type { Nuee, Secousse } from './particules';
import type { Plan } from './plan';
import { planifier, xBorne } from './plan';
import { POLICE_CHIFFRES } from './polices';
import { dessinerDecor, dessinerTapis } from './tapis';
import { dessinerVitrine } from './vitrine';

/** Un mot qui monte du tapis : la valeur prélevée, les points gagnés. */
export interface Effet {
  x: number;
  texte: string;
  couleur: string;
  age: number;
  duree: number;
  gros: boolean;
}

export interface Scene {
  chaine: Chaine;
  vue: Vue;
  effets: readonly Effet[];
  vitrine: readonly Gateau[];
  /** L'instant d'entrée de chaque gâteau en vitrine, pour l'arc qui le pose. */
  entrees?: readonly number[];
  temps: number;
  calme: boolean;
  motifs: boolean;
  nuee: Nuee;
  secousse: Secousse;
  /** L'abscisse de chaque carte de la file, dans le repère du canvas. */
  ancres?: Readonly<Record<number, number>>;
  /** Les prélèvements en cours : l'obturateur qui passe sur le moule. */
  obturateurs?: Readonly<Record<number, { progression: number; couleur: string }>>;
}

/** Les mots qui montent et s'effacent, au-dessus du tapis. */
function dessinerEffets(ctx: CanvasRenderingContext2D, plan: Plan, effets: readonly Effet[]): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const e of effets) {
    const t = Math.min(1, e.age / e.duree);
    nommer(ctx, `effet:${e.texte}`);
    ctx.globalAlpha = 1 - t * t;
    ctx.fillStyle = e.couleur;
    ctx.font = `${e.gros ? 700 : 600} ${e.gros ? 22 : 15}px ${POLICE_CHIFFRES}`;
    ctx.fillText(e.texte, xBorne(plan, e.x, 80), plan.tapisY - plan.gateauH - 8 - t * 34);
  }
  ctx.restore();
}

export function dessinerScene(ctx: CanvasRenderingContext2D, scene: Scene, L: number, H: number): Plan {
  const plan = planifier(L, H);
  const decalage = scene.secousse.decalage(scene.calme);

  ctx.save();
  ctx.translate(decalage.x, decalage.y);

  marquerCouche(ctx, 'decor');
  dessinerDecor(ctx, plan);

  marquerCouche(ctx, 'tapis');
  dessinerTapis(ctx, plan, scene.chaine, scene.temps, scene.calme);

  marquerCouche(ctx, 'four');
  const auFour = pieceAuPoste(scene.chaine, 'four', (p) => p.defourneA !== null);
  dessinerFour(ctx, plan, auFour, scene.calme, scene.temps);

  marquerCouche(ctx, 'moules');
  dessinerMoules(ctx, plan, scene.vue, {
    motifs: scene.motifs,
    calme: scene.calme,
    ...(scene.ancres ? { ancres: scene.ancres } : {}),
    ...(scene.obturateurs ? { obturateurs: scene.obturateurs } : {}),
  });

  marquerCouche(ctx, 'vitrine');
  dessinerVitrine(ctx, plan, scene.vitrine, scene.temps, scene.motifs, scene.entrees);

  marquerCouche(ctx, 'particules');
  nommer(ctx, 'particules');
  scene.nuee.dessiner(ctx);

  marquerCouche(ctx, 'effets');
  dessinerEffets(ctx, plan, scene.effets);

  ctx.restore();
  return plan;
}
