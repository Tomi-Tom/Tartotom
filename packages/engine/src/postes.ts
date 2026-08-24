/**
 * Les sept postes de la chaîne, et la distinction qui fait le jeu.
 *
 * Un poste de **réglage** se pré-règle : la molette garde sa position, et
 * chaque moule qui passe emporte celle qu'elle avait à cet instant-là. On peut
 * donc travailler d'avance, et c'est confortable — tant qu'il n'y a qu'un moule
 * sur le tapis. Dès qu'il y en a deux qui demandent des choses différentes, la
 * molette devient un objet qu'on se dispute, et c'est là que le jeu commence.
 *
 * Un poste d'**action** ne se pré-règle pas : il faut être là quand le moule
 * passe. Verser la pâte, défourner, poser les décors. Ces trois-là donnent son
 * tempo à la chaîne, et ce sont eux qu'on rate quand on regarde ailleurs.
 */

export const POSTES = [
  'moule',
  'pate',
  'garniture',
  'four',
  'glacage',
  'finition',
  'decor',
] as const;
export type Poste = (typeof POSTES)[number];

export type GenrePoste = 'reglage' | 'action';

export interface Repere {
  poste: Poste;
  /** Ce qu'on lit sur la pancarte au-dessus. */
  titre: string;
  /**
   * La version courte, pour la plaque peinte sous le tapis. À 390 px de large,
   * sept plaques laissent moins de cinquante pixels chacune : « Garniture » n'y
   * rentre pas, et un mot rogné au milieu ne se lit plus du tout.
   */
  court: string;
  /** Une ligne de mode d'emploi, affichée quand le poste vient d'ouvrir. */
  aide: string;
  genre: GenrePoste;
  /**
   * L'endroit du tapis où le poste agit, de 0 (entrée) à 1 (vitrine).
   * Pour un poste de réglage, c'est l'instant du prélèvement ; pour un poste
   * d'action, le centre de la zone.
   */
  position: number;
  /** Demi-largeur de la zone où le poste accepte une action. */
  rayon: number;
}

/**
 * Les positions ne sont pas régulières : le four est large parce qu'on y vise
 * un instant, la finition est étroite parce qu'elle ne demande qu'un appui, et
 * l'entrée garde de la marge pour qu'on ait le temps de lire la commande avant
 * que le moule ne soit sous le bec.
 */
export const REPERES: readonly Repere[] = [
  {
    poste: 'moule',
    titre: 'Moules',
    court: 'Moule',
    aide: 'Le moule choisi ici donne sa forme au prochain gâteau qui entre.',
    genre: 'reglage',
    position: 0.0,
    rayon: 0.06,
  },
  {
    poste: 'pate',
    titre: 'Pâte',
    court: 'Pâte',
    aide: 'Un appui, un étage. Trois au maximum, du bas vers le haut.',
    genre: 'action',
    position: 0.19,
    rayon: 0.075,
  },
  {
    poste: 'garniture',
    titre: 'Garniture',
    court: 'Garni.',
    aide: 'Ce qu’on met entre les étages. Sans effet sur un gâteau simple.',
    genre: 'reglage',
    position: 0.32,
    rayon: 0.05,
  },
  {
    poste: 'four',
    titre: 'Four',
    court: 'Four',
    aide: 'La bande dorée est peinte sur le tapis. Défournez quand le gâteau y est.',
    genre: 'action',
    position: 0.5,
    rayon: 0.11,
  },
  {
    poste: 'glacage',
    titre: 'Glaçage',
    court: 'Glaçage',
    aide: 'La couleur du dessus. « Sans » est une réponse comme une autre.',
    genre: 'reglage',
    position: 0.68,
    rayon: 0.05,
  },
  {
    poste: 'finition',
    titre: 'Finition',
    court: 'Finition',
    aide: 'La façon dont le glaçage retombe. Sans glaçage, sans effet.',
    genre: 'reglage',
    position: 0.79,
    rayon: 0.045,
  },
  {
    poste: 'decor',
    titre: 'Décor',
    court: 'Décor',
    aide: 'Chaque appui pose ou retire. La commande dit lesquels.',
    genre: 'action',
    position: 0.9,
    rayon: 0.065,
  },
];

const PAR_POSTE = new Map(REPERES.map((r) => [r.poste, r]));

export function repereDe(poste: Poste): Repere {
  const trouve = PAR_POSTE.get(poste);
  if (!trouve) throw new Error(`poste inconnu : ${poste}`);
  return trouve;
}

/** La pièce est-elle dans la zone où ce poste accepte une action ? */
export function dansLaZone(poste: Poste, x: number): boolean {
  const r = repereDe(poste);
  return x >= r.position - r.rayon && x <= r.position + r.rayon;
}

/** Où en est la pièce dans la zone du poste, de 0 (elle entre) à 1 (elle sort). */
export function avancementDansLaZone(poste: Poste, x: number): number {
  const r = repereDe(poste);
  const debut = r.position - r.rayon;
  const largeur = r.rayon * 2;
  return Math.min(1, Math.max(0, (x - debut) / largeur));
}
