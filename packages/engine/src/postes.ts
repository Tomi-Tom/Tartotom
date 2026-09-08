/**
 * Les cinq postes de la chaîne, et la distinction qui fait le jeu.
 *
 * Un poste de **réglage** se pré-règle : la molette garde sa position, et
 * chaque moule qui passe emporte celle qu'elle avait à cet instant-là. Dès
 * qu'il y en a deux qui demandent des choses différentes, la molette devient un
 * objet qu'on se dispute, et c'est là que le jeu commence.
 *
 * Un poste d'**action** ne se pré-règle pas : il faut être là quand le moule
 * passe. Verser la pâte, défourner, poser les décors. Ces trois-là donnent son
 * tempo à la chaîne.
 *
 * Les positions ne sont pas régulières, et c'est exactement pour cela que
 * `zoneDuPoste` existe : l'écran peint la zone **à sa vraie largeur**, à
 * l'aplomb du poste. Une étiquette qui n'est pas au-dessus de la chose qu'elle
 * nomme est pire que pas d'étiquette — l'audit de v1 a mesuré 426 px d'écart
 * sur 1 280 entre la plaque « FOUR » et le four.
 */

export const POSTES = ['moule', 'pate', 'four', 'glacage', 'decor'] as const;
export type Poste = (typeof POSTES)[number];

export type GenrePoste = 'reglage' | 'action';

export interface Repere {
  poste: Poste;
  /** Ce qu'on lit sur la pancarte au-dessus. */
  titre: string;
  /** La version courte, pour la plaque peinte sous le tapis. Huit signes au plus. */
  court: string;
  /** Une ligne de mode d'emploi, dite par la répétition. */
  aide: string;
  genre: GenrePoste;
  /**
   * Pour un réglage, l'instant du prélèvement. Pour une action, le centre de la
   * zone.
   */
  position: number;
  /**
   * La longueur de tapis pendant laquelle le poste est atteignable. Pour un
   * réglage, elle s'étend **avant** la position : c'est le temps qu'on a pour
   * tourner la molette. Pour une action, elle est symétrique.
   */
  rayon: number;
}

export const REPERES: readonly Repere[] = [
  {
    poste: 'moule',
    titre: 'Moule',
    court: 'Moule',
    aide: 'Tournez la molette sur la forme demandée avant que le moule ne quitte le distributeur.',
    genre: 'reglage',
    position: 0.12,
    rayon: 0.12,
  },
  {
    poste: 'pate',
    titre: 'Pâte',
    court: 'Pâte',
    aide: 'Un appui, un étage. Trois au maximum, du bas vers le haut.',
    genre: 'action',
    position: 0.3,
    rayon: 0.09,
  },
  {
    poste: 'four',
    titre: 'Four',
    court: 'Four',
    aide: 'La bande dorée est peinte sur le tapis. Défournez quand le gâteau y est.',
    genre: 'action',
    position: 0.55,
    rayon: 0.13,
  },
  {
    poste: 'glacage',
    titre: 'Glaçage',
    court: 'Glaçage',
    aide: 'La couleur du dessus. « Sans » est une réponse comme une autre.',
    genre: 'reglage',
    position: 0.8,
    rayon: 0.1,
  },
  {
    poste: 'decor',
    titre: 'Décor',
    court: 'Décor',
    aide: 'Chaque appui pose ou retire. La commande dit lesquels, et seulement ceux-là.',
    genre: 'action',
    position: 0.91,
    rayon: 0.07,
  },
];

const PAR_POSTE = new Map(REPERES.map((r) => [r.poste, r]));

export function repereDe(poste: Poste): Repere {
  const trouve = PAR_POSTE.get(poste);
  if (!trouve) throw new Error(`poste inconnu : ${poste}`);
  return trouve;
}

export interface Zone {
  debut: number;
  fin: number;
}

/**
 * Une soustraction de flottants rend 0,7000000000000001 là où le tapis vaut
 * 0,7. Deux zones voisines se chevauchent alors d'un milliardième, et le
 * contrôle qui vérifie qu'elles ne se touchent pas échoue pour une raison qui
 * n'a rien à voir avec le jeu. On arrondit au milliardième, une fois, ici.
 */
function net(valeur: number): number {
  return Math.round(valeur * 1e9) / 1e9;
}

/**
 * L'étendue du tapis où ce poste vit — celle qu'on peint, celle qu'on mesure.
 *
 * Un réglage se ferme à sa position : sa zone est donc l'approche. Peindre une
 * bande centrée sur le prélèvement laisserait croire qu'on peut encore tourner
 * la molette après le trait, ce qui est exactement le contraire de la règle.
 */
export function zoneDuPoste(poste: Poste): Zone {
  const r = repereDe(poste);
  return r.genre === 'reglage'
    ? { debut: net(r.position - r.rayon), fin: net(r.position) }
    : { debut: net(r.position - r.rayon), fin: net(r.position + r.rayon) };
}

/**
 * La pièce est-elle dans la zone où ce poste accepte une action ?
 *
 * Avec la même tolérance d'un milliardième : une pièce avancée par additions
 * successives de `dt` arrive à 0,12000000000000002 là où la zone se ferme à
 * 0,12, et refuser l'appui pour cet écart-là serait refuser pour rien.
 */
export function dansLaZone(poste: Poste, x: number): boolean {
  const z = zoneDuPoste(poste);
  return x >= z.debut - 1e-9 && x <= z.fin + 1e-9;
}

/** Où en est la pièce dans la zone du poste, de 0 (elle entre) à 1 (elle sort). */
export function avancementDansLaZone(poste: Poste, x: number): number {
  const z = zoneDuPoste(poste);
  return Math.min(1, Math.max(0, (x - z.debut) / (z.fin - z.debut)));
}
