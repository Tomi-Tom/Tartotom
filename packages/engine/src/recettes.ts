/**
 * Douze recettes écrites à la main.
 *
 * Tout le reste du jeu tire ses commandes au hasard dans les catalogues, et
 * cela suffit à ne jamais se répéter — mais cela ne fait que des gâteaux
 * corrects, jamais un gâteau que quelqu'un a voulu. Ces douze-là ont un nom,
 * une raison d'exister et une combinaison qu'un tirage n'aurait pas trouvée.
 * Elles tombent une fois sur six environ, et seulement si le palier a de quoi
 * les fabriquer.
 *
 * C'est aussi le barème du carnet : les avoir toutes réussies est le seul
 * objectif du jeu qui ne soit pas un chiffre.
 */

import type { Gateau } from './gateau';
import { canoniser } from './gateau';

export interface Recette {
  cle: string;
  nom: string;
  /** Pourquoi elle existe. Lue au carnet, pas pendant la partie. */
  histoire: string;
  gateau: Gateau;
}

function recette(cle: string, nom: string, histoire: string, gateau: Omit<Gateau, 'cuisson'>): Recette {
  return { cle, nom, histoire, gateau: canoniser({ ...gateau, cuisson: 'dore' }) };
}

export const RECETTES: readonly Recette[] = [
  recette('tartopom', 'La Tartopom', 'La maison. Trois pommes n’y sont pour rien, c’est le nom qui a menti le premier.', {
    forme: 'rond',
    couches: ['vanille', 'citron', 'vanille'],
    garniture: 'confiture',
    glacage: 'citron',
    finition: 'gouttes',
    decors: ['perles'],
  }),
  recette('foret-noire', 'La Forêt du dimanche', 'Celle qu’on sort quand la famille vient sans prévenir.', {
    forme: 'rond',
    couches: ['chocolat', 'chocolat', 'chocolat'],
    garniture: 'creme',
    glacage: 'chocolat',
    finition: 'ondule',
    decors: ['cerise', 'copeaux'],
  }),
  recette('coeur-brise', 'Le Cœur brisé', 'Un cœur, une ganache, aucune décoration. On ne rit pas de tout.', {
    forme: 'coeur',
    couches: ['fraise', 'chocolat'],
    garniture: 'ganache',
    glacage: 'fraise',
    finition: 'lisse',
    decors: [],
  }),
  recette('etoile-filante', 'L’Étoile filante', 'Trois étages, un glaçage myrtille, et des perles qui traînent derrière.', {
    forme: 'etoile',
    couches: ['myrtille', 'vanille', 'myrtille'],
    garniture: 'creme',
    glacage: 'myrtille',
    finition: 'gouttes',
    decors: ['perles', 'coeurs'],
  }),
  recette('pistou', 'Le Pistou', 'Pistache sur pistache. Ceux qui n’aiment pas la pistache n’en commandent pas.', {
    forme: 'trefle',
    couches: ['pistache', 'pistache'],
    garniture: 'ganache',
    glacage: 'pistache',
    finition: 'lisse',
    decors: ['noisettes'],
  }),
  recette('anniversaire', 'L’Anniversaire', 'Une bougie, obligatoirement. C’est la seule recette où le décor est le sujet.', {
    forme: 'carre',
    couches: ['vanille', 'fraise'],
    garniture: 'confiture',
    glacage: 'vanille',
    finition: 'ondule',
    decors: ['vermicelles', 'bougie'],
  }),
  recette('marguerite', 'La Marguerite', 'Une fleur citron, glacée vanille. Elle s’effeuille mal, elle se mange bien.', {
    forme: 'fleur',
    couches: ['citron'],
    garniture: 'aucune',
    glacage: 'vanille',
    finition: 'gouttes',
    decors: ['pepites'],
  }),
  recette('caramel-au-beurre', 'Le Caramel du fond', 'Deux étages chocolat, du caramel entre, rien dessus. Ceux qui savent la commandent nue.', {
    forme: 'carre',
    couches: ['chocolat', 'chocolat'],
    garniture: 'caramel',
    glacage: 'aucun',
    finition: 'lisse',
    decors: [],
  }),
  recette('trois-couleurs', 'Le Tricolore', 'Vanille, fraise, pistache. Le seul gâteau du carnet qui se lise de bas en haut.', {
    forme: 'rond',
    couches: ['vanille', 'fraise', 'pistache'],
    garniture: 'creme',
    glacage: 'aucun',
    finition: 'lisse',
    decors: ['copeaux', 'noisettes'],
  }),
  recette('trefle-a-quatre', 'Le Trèfle à quatre', 'Un trèfle chargé jusqu’au plafond : trois décors, le maximum que la chaîne accepte.', {
    forme: 'trefle',
    couches: ['myrtille', 'citron'],
    garniture: 'confiture',
    glacage: 'citron',
    finition: 'ondule',
    decors: ['vermicelles', 'perles', 'coeurs'],
  }),
  recette('nuit-blanche', 'La Nuit blanche', 'Trois étages de vanille, glaçage vanille, finition lisse. Tout blanc, rien à cacher.', {
    forme: 'etoile',
    couches: ['vanille', 'vanille', 'vanille'],
    garniture: 'creme',
    glacage: 'vanille',
    finition: 'lisse',
    decors: ['perles'],
  }),
  recette('mont-noisette', 'Le Mont-Noisette', 'Chocolat, ganache, noisettes et copeaux. Le gâteau des jours de pluie.', {
    forme: 'coeur',
    couches: ['chocolat', 'vanille', 'chocolat'],
    garniture: 'ganache',
    glacage: 'chocolat',
    finition: 'gouttes',
    decors: ['noisettes', 'copeaux', 'pepites'],
  }),
];

const PAR_CLE = new Map(RECETTES.map((r) => [r.cle, r]));

export function recetteDe(cle: string): Recette | undefined {
  return PAR_CLE.get(cle);
}
