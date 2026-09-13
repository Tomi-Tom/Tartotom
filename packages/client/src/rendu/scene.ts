/**
 * La scène : ce qui bouge, et rien d'autre.
 *
 * Le canvas ne porte que la bande du milieu — le tapis, les moules, le four, la
 * vitrine, les particules. La file et le pupitre sont du DOM. Il lit la chaîne
 * et la vue depuis la même référence mutable que l'écran, soixante fois par
 * seconde, sans passer par React.
 *
 * **Provisoire (tâche 3.4).** La partie 4 du plan éclate ce fichier en cinq
 * modules (`plan`, `tapis`, `moules`, `four`, `vitrine`) et le ramène à un
 * orchestrateur de moins de 120 lignes. En attendant, il dessine le strict
 * nécessaire pour que le service se joue : le tapis, les zones à leur vraie
 * largeur, les moules avec leur fil, et les effets.
 */

import type { Chaine, Gateau } from '@tartotom/engine';
import { MAISON, POSTES, repereDe, zoneDuPoste } from '@tartotom/engine';
import type { Vue } from '../vue';
import { dessinerGateau } from './gateau';
import type { Nuee, Secousse } from './particules';
import { POLICE_CHIFFRES, POLICE_TITRE } from './polices';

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
  effets: Effet[];
  vitrine: Gateau[];
  temps: number;
  calme: boolean;
  motifs: boolean;
  nuee: Nuee;
  secousse: Secousse;
}

/** La marge de chaque côté, et la part réservée à la vitrine à droite. */
const MARGE = 8;
const PART_VITRINE = 0.14;

/** L'abscisse d'un avancement de tapis, en points. */
export function xDe(L: number, avancement: number): number {
  const largeurTapis = L * (1 - PART_VITRINE) - MARGE;
  return MARGE + avancement * (largeurTapis - MARGE);
}

/** Le point où un poste vit sur le tapis : les particules y naissent. */
export function pointDuPoste(L: number, H: number, position: number): { x: number; y: number } {
  return { x: xDe(L, position), y: H * 0.62 };
}

export function pointDeSortie(L: number, H: number): { x: number; y: number } {
  return { x: xDe(L, 1), y: H * 0.62 };
}

export function dessinerScene(ctx: CanvasRenderingContext2D, scene: Scene, L: number, H: number): void {
  const { chaine, vue } = scene;
  const decalage = scene.secousse.decalage(scene.calme);

  ctx.save();
  ctx.translate(decalage.x, decalage.y);

  // Le décor : la crème de la vitrine, un carrelage discret en bas.
  const fond = ctx.createLinearGradient(0, 0, 0, H);
  fond.addColorStop(0, MAISON.vitrineVive);
  fond.addColorStop(1, MAISON.vitrineSombre);
  ctx.fillStyle = fond;
  ctx.fillRect(-4, -4, L + 8, H + 8);

  // Le tapis : une bande sombre, aux deux tiers de la hauteur.
  const tapisY = H * 0.66;
  const tapisH = Math.max(14, H * 0.1);
  ctx.fillStyle = MAISON.meuble;
  ctx.fillRect(MARGE, tapisY, xDe(L, 1) - MARGE + 12, tapisH);
  ctx.fillStyle = MAISON.meubleClair;
  const pas = 28;
  const glisse = scene.calme ? 0 : (scene.temps * 40) % pas;
  for (let x = MARGE + glisse; x < xDe(L, 1) + 12; x += pas) {
    ctx.fillRect(x, tapisY + 2, 3, tapisH - 4);
  }

  // Les zones, peintes à leur vraie largeur, sous le poste qu'elles nomment.
  const ouverts = new Set(chaine.palier.postes);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const poste of POSTES) {
    if (!ouverts.has(poste)) continue;
    const z = zoneDuPoste(poste);
    const x0 = xDe(L, z.debut);
    const x1 = xDe(L, z.fin);
    ctx.fillStyle = poste === 'four' ? 'rgba(201, 162, 39, 0.22)' : 'rgba(60, 110, 143, 0.12)';
    ctx.fillRect(x0, tapisY - H * 0.34, x1 - x0, H * 0.34 + tapisH);
    ctx.fillStyle = MAISON.encreDouce;
    ctx.font = `600 ${Math.max(10, Math.min(14, (x1 - x0) / 4))}px ${POLICE_TITRE}`;
    ctx.fillText(repereDe(poste).court, (x0 + x1) / 2, tapisY + tapisH + 12);
  }

  // Les moules, du fond vers l'avant, chacun avec son fil vers le haut.
  const gateauH = Math.min(H * 0.42, 120);
  const pieces = [...chaine.pieces].sort((a, b) => a.x - b.x);
  for (const piece of pieces) {
    const carte = vue.file.find((c) => c.pieceId === piece.id);
    const cx = xDe(L, piece.x);
    if (carte) {
      ctx.strokeStyle = carte.couleur;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, tapisY - gateauH * 0.9);
      ctx.lineTo(cx, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      if (carte.compromis) {
        ctx.strokeStyle = MAISON.alerte;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, tapisY + 2, gateauH * 0.5, gateauH * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    dessinerGateau(
      ctx,
      piece.gateau,
      { x: cx - gateauH * 0.55, y: tapisY - gateauH, largeur: gateauH * 1.1, hauteur: gateauH + 6 },
      { assiette: true, ombre: true, points: 56, motifs: scene.motifs },
    );
  }

  // La vitrine, à droite : les parfaits, et ils restent.
  const vx = L * (1 - PART_VITRINE);
  ctx.fillStyle = 'rgba(46, 36, 32, 0.08)';
  ctx.fillRect(vx, 0, L - vx, H);
  const rangs = Math.max(1, Math.ceil(scene.vitrine.length / 3));
  const caseH = Math.min(52, (H - 16) / Math.max(rangs, 2));
  scene.vitrine.forEach((g, i) => {
    const col = i % 3;
    const rang = Math.floor(i / 3);
    const caseL = (L - vx - 8) / 3;
    dessinerGateau(
      ctx,
      g,
      { x: vx + 4 + col * caseL, y: 8 + rang * caseH, largeur: caseL, hauteur: caseH },
      { assiette: true, points: 40, motifs: scene.motifs },
    );
  });
  ctx.fillStyle = MAISON.laitonSombre;
  for (let r = 0; r < Math.max(rangs, 2); r += 1) {
    ctx.fillRect(vx + 2, 8 + (r + 1) * caseH - 2, L - vx - 4, 2);
  }

  scene.nuee.dessiner(ctx);

  // Les effets : un mot qui monte et s'efface.
  for (const e of scene.effets) {
    const t = e.age / e.duree;
    ctx.globalAlpha = 1 - t * t;
    ctx.fillStyle = e.couleur;
    ctx.font = `${e.gros ? 700 : 600} ${e.gros ? 22 : 15}px ${POLICE_CHIFFRES}`;
    ctx.fillText(e.texte, xDe(L, e.x), tapisY - gateauH - 8 - t * 34);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
