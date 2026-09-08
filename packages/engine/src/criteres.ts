/**
 * Ce sur quoi une commande peut être jugée.
 *
 * Quatre critères, un par poste qui laisse une trace visible sur le gâteau
 * fini. La garniture et la finition en faisaient partie ; elles n'y sont plus,
 * parce qu'un critère qu'on ne voit pas ne se joue pas — on le subit.
 *
 * Un critère n'existe que si le poste correspondant est ouvert. Reprocher un
 * glaçage manquant au premier service, alors que la molette n'est pas encore à
 * l'écran, serait une faute de conception déguisée en difficulté.
 *
 * La cuisson est à part et n'est jamais dans cette liste : personne ne commande
 * un gâteau brûlé. Elle pèse comme une qualité de fabrication, et le verdict la
 * nomme quand elle rate.
 */

import type { Palier } from './paliers';

export const CRITERES = ['forme', 'etages', 'glacage', 'decor'] as const;
export type Critere = (typeof CRITERES)[number];

export const LIBELLE_CRITERE: Record<Critere, string> = {
  forme: 'Forme',
  etages: 'Étages',
  glacage: 'Glaçage',
  decor: 'Décor',
};

/** Les critères que ce palier fait porter, dans l'ordre du tapis. */
export function criteresDuPalier(p: Palier): Critere[] {
  const ouverts = new Set(p.postes);
  const liste: Critere[] = [];
  if (ouverts.has('moule')) liste.push('forme');
  if (ouverts.has('pate')) liste.push('etages');
  if (ouverts.has('glacage')) liste.push('glacage');
  if (ouverts.has('decor')) liste.push('decor');
  return liste;
}
