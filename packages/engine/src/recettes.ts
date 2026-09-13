/**
 * Douze recettes écrites à la main.
 *
 * Tout le reste du jeu tire ses commandes au hasard dans les catalogues, et
 * cela suffit à ne jamais se répéter — mais cela ne fait que des gâteaux
 * corrects, jamais un gâteau que quelqu'un a voulu. Ces douze-là ont un nom,
 * une raison d'exister et une combinaison qu'un tirage n'aurait pas trouvée.
 * Elles tombent une fois sur six environ, et seulement si le palier a de quoi
 * les fabriquer. Toutes tiennent dans le catalogue du dernier service — quatre
 * formes, quatre parfums, quatre glaçages, quatre décors — sans quoi une
 * recette serait écrite pour n'être jamais servie.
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
  recette('tartotom', 'La Tartotom', 'La maison. Trois pommes n’y sont pour rien, c’est le nom qui a menti le premier.', {
    forme: 'rond',
    couches: ['vanille', 'fraise', 'vanille'],
    glacage: 'vanille',
    decors: ['perles'],
  }),
  recette('foret-noire', 'La Forêt du dimanche', 'Celle qu’on sort quand la famille vient sans prévenir.', {
    forme: 'rond',
    couches: ['chocolat', 'chocolat', 'chocolat'],
    glacage: 'chocolat',
    decors: ['cerise'],
  }),
  recette('coeur-brise', 'Le Cœur brisé', 'Un cœur, deux étages, aucune décoration. On ne rit pas de tout.', {
    forme: 'coeur',
    couches: ['fraise', 'chocolat'],
    glacage: 'fraise',
    decors: [],
  }),
  recette('etoile-filante', 'L’Étoile filante', 'Trois étages, un glaçage sombre, et des perles qui traînent derrière.', {
    forme: 'etoile',
    couches: ['chocolat', 'vanille', 'chocolat'],
    glacage: 'chocolat',
    decors: ['vermicelles', 'perles'],
  }),
  recette('pistou', 'Le Pistou', 'Pistache sur pistache, et rien dessus. Ceux qui n’aiment pas la pistache n’en commandent pas.', {
    forme: 'carre',
    couches: ['pistache', 'pistache'],
    glacage: 'aucun',
    decors: ['pepites'],
  }),
  recette('anniversaire', 'L’Anniversaire', 'Une cerise, obligatoirement. C’est la seule recette où le décor est le sujet.', {
    forme: 'carre',
    couches: ['vanille', 'fraise'],
    glacage: 'vanille',
    decors: ['cerise', 'vermicelles'],
  }),
  recette('marguerite', 'La Marguerite', 'Un seul étage vanille sous un glaçage fraise. Elle s’effeuille mal, elle se mange bien.', {
    forme: 'rond',
    couches: ['vanille'],
    glacage: 'fraise',
    decors: ['pepites'],
  }),
  recette('le-nature', 'Le Nature', 'Deux étages chocolat, rien dessus, rien dedans. Ceux qui savent le commandent nu.', {
    forme: 'carre',
    couches: ['chocolat', 'chocolat'],
    glacage: 'aucun',
    decors: [],
  }),
  recette('trois-couleurs', 'Le Tricolore', 'Vanille, fraise, pistache. Le seul gâteau du carnet qui se lise de bas en haut.', {
    forme: 'rond',
    couches: ['vanille', 'fraise', 'pistache'],
    glacage: 'aucun',
    decors: ['pepites', 'perles'],
  }),
  recette('quatre-heures', 'Le Quatre-heures', 'Pistache dessous, vanille dessus, et deux décors : celui qu’on sort à la sortie de l’école.', {
    forme: 'coeur',
    couches: ['pistache', 'vanille'],
    glacage: 'vanille',
    decors: ['vermicelles', 'perles'],
  }),
  recette('nuit-blanche', 'La Nuit blanche', 'Trois étages de vanille, glaçage vanille. Tout blanc, rien à cacher.', {
    forme: 'etoile',
    couches: ['vanille', 'vanille', 'vanille'],
    glacage: 'vanille',
    decors: ['perles'],
  }),
  recette('mont-pistache', 'Le Mont-Pistache', 'Chocolat, pistache, chocolat. Le gâteau des jours de pluie.', {
    forme: 'coeur',
    couches: ['chocolat', 'pistache', 'chocolat'],
    glacage: 'chocolat',
    decors: ['cerise', 'pepites'],
  }),
];

const PAR_CLE = new Map(RECETTES.map((r) => [r.cle, r]));

export function recetteDe(cle: string): Recette | undefined {
  return PAR_CLE.get(cle);
}
