/**
 * D'où viennent les commandes.
 *
 * Une commande est un gâteau que quelqu'un veut, plus la liste de ce sur quoi
 * on sera jugé. Elle ne demande jamais rien qu'un poste fermé pourrait
 * fabriquer : un tirage qui sortirait du catalogue du palier serait une
 * commande impossible, et une commande impossible est un bogue, pas un défi.
 *
 * Une fois sur six environ, ce n'est pas un tirage mais une des douze recettes
 * écrites à la main — quand le palier a de quoi la faire. Le reste du temps,
 * c'est du hasard borné, et la seule règle qu'on lui impose est de ne pas
 * redemander exactement le gâteau précédent : deux commandes identiques de
 * suite se lisent comme un écran figé.
 */

import type { Alea } from './alea';
import { chance, entier, parmi, quelquesUns } from './alea';
import type { Client } from './clientele';
import { tirerClient } from './clientele';
import type { Critere } from './criteres';
import { criteresDuPalier } from './criteres';
import type { Gateau } from './gateau';
import { canoniser, memeRecette } from './gateau';
import type { Palier } from './paliers';
import type { Recette } from './recettes';
import { RECETTES } from './recettes';

export interface Commande {
  id: number;
  /** Le gâteau demandé. Sa cuisson vaut toujours `dore` : personne ne commande un raté. */
  gateau: Gateau;
  client: Client;
  criteres: Critere[];
  /** Renseigné quand la commande est une des recettes du carnet. */
  recette?: Recette;
}

/** Une recette est servable si tout ce qu'elle demande est ouvert à ce palier. */
export function recetteFaisable(recette: Recette, p: Palier): boolean {
  const g = recette.gateau;
  const ouverts = new Set(p.postes);
  if (!p.formes.includes(g.forme)) return false;
  if (g.couches.length < p.etagesMin || g.couches.length > p.etagesMax) return false;
  if (!g.couches.every((parfum) => p.parfums.includes(parfum))) return false;
  if (g.garniture !== 'aucune' && (!ouverts.has('garniture') || !p.garnitures.includes(g.garniture)))
    return false;
  if (g.glacage !== 'aucun' && (!ouverts.has('glacage') || !p.glacages.includes(g.glacage)))
    return false;
  if (g.glacage === 'aucun' && !p.glacages.includes('aucun')) return false;
  if (g.finition !== 'lisse' && (!ouverts.has('finition') || !p.finitions.includes(g.finition)))
    return false;
  if (g.decors.length > 0 && !ouverts.has('decor')) return false;
  // Le plancher de décors du palier ne s'applique pas ici, seulement le
  // plafond. `decorsMin` existe pour que les tirages au hasard soient exigeants
  // aux derniers paliers ; une recette qu'on a écrite nue — le Cœur brisé, le
  // Caramel du fond — l'est délibérément, et rien ne justifie de la bannir.
  if (g.decors.length > p.decorsMax) return false;
  if (!g.decors.every((d) => p.decors.includes(d))) return false;
  return true;
}

/** Un gâteau tiré au hasard dans ce que le palier autorise. */
export function tirerGateau(alea: Alea, p: Palier): Gateau {
  const etages = entier(alea, p.etagesMin, p.etagesMax);
  const couches = Array.from({ length: etages }, () => parmi(alea, p.parfums));
  const nbDecors = entier(alea, p.decorsMin, Math.min(p.decorsMax, p.decors.length));
  return canoniser({
    forme: parmi(alea, p.formes),
    couches,
    garniture: etages >= 2 ? parmi(alea, p.garnitures) : 'aucune',
    cuisson: 'dore',
    glacage: parmi(alea, p.glacages),
    finition: parmi(alea, p.finitions),
    decors: quelquesUns(alea, p.decors, nbDecors),
  });
}

/**
 * La commande suivante. `precedente` sert uniquement à éviter la répétition
 * immédiate ; on ne tente que quelques fois, parce qu'aux premiers paliers le
 * catalogue est si petit qu'insister boucherait le générateur.
 */
export function tirerCommande(
  alea: Alea,
  p: Palier,
  id: number,
  precedente?: Gateau,
): Commande {
  const criteres = criteresDuPalier(p);
  const client = tirerClient(alea);

  const faisables = RECETTES.filter((r) => recetteFaisable(r, p));
  if (faisables.length > 0 && chance(alea, 0.17)) {
    const choisie = parmi(alea, faisables);
    if (!precedente || !memeRecette(choisie.gateau, precedente)) {
      return { id, gateau: choisie.gateau, client, criteres, recette: choisie };
    }
  }

  let gateau = tirerGateau(alea, p);
  for (let essai = 0; essai < 6 && precedente && memeRecette(gateau, precedente); essai += 1) {
    gateau = tirerGateau(alea, p);
  }
  return { id, gateau, client, criteres };
}
