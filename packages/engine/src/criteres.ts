/**
 * Ce sur quoi une commande peut être jugée.
 *
 * Un critère n'existe que si le poste correspondant est ouvert. Reprocher à
 * quelqu'un un glaçage manquant au premier palier, alors que le pupitre à
 * glaçage n'est pas encore sur son écran, serait une faute de conception
 * déguisée en difficulté — la liste des critères se déduit donc du palier, et
 * jamais de la commande seule.
 *
 * La cuisson est à part et n'est jamais dans cette liste : elle ne se compare
 * pas à ce que le client a demandé, personne ne commande un gâteau brûlé. Elle
 * pèse sur la note comme une qualité de fabrication, ce qui n'est pas la même
 * chose et ne se compte pas au même endroit.
 */

import type { Palier } from './paliers';

export const CRITERES = ['forme', 'etages', 'garniture', 'glacage', 'finition', 'decor'] as const;
export type Critere = (typeof CRITERES)[number];

export const LIBELLE_CRITERE: Record<Critere, string> = {
  forme: 'Forme',
  etages: 'Étages',
  garniture: 'Garniture',
  glacage: 'Glaçage',
  finition: 'Finition',
  decor: 'Décor',
};

/**
 * Les critères que ce palier fait porter, dans l'ordre du tapis.
 *
 * La garniture ne compte que si le palier autorise deux étages : sur un gâteau
 * simple elle est invisible, et `canoniser` l'efface de toute façon.
 */
export function criteresDuPalier(p: Palier): Critere[] {
  const ouverts = new Set(p.postes);
  const liste: Critere[] = [];
  if (ouverts.has('moule')) liste.push('forme');
  if (ouverts.has('pate')) liste.push('etages');
  if (ouverts.has('garniture') && p.etagesMax >= 2) liste.push('garniture');
  if (ouverts.has('glacage')) liste.push('glacage');
  if (ouverts.has('finition')) liste.push('finition');
  if (ouverts.has('decor')) liste.push('decor');
  return liste;
}
