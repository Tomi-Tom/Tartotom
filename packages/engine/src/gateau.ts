/**
 * Le gâteau, et le catalogue de tout ce dont il peut être fait.
 *
 * Un gâteau n'est qu'une petite structure de données : cinq champs, tous des
 * valeurs, aucune référence. C'est ce qui permet de le comparer, de le noter,
 * de l'écrire en huit caractères et de le redessiner à l'identique. Le dessin
 * n'en fait pas partie — il se déduit, il ne se stocke pas.
 *
 * Ils étaient six en v1 : la garniture, cachée entre les étages, et la finition,
 * invisible à cent pixels, en faisaient partie. Un critère qu'on ne voit pas sur
 * le gâteau fini ne se joue pas — on le subit. Les deux ont donc disparu, avec
 * les postes qui les servaient.
 *
 * L'ordre des catalogues est significatif : c'est celui des boutons à l'écran,
 * et c'est celui du codage binaire. On ajoute à la fin, on ne réordonne pas.
 */

export const FORMES = ['rond', 'carre', 'coeur', 'etoile', 'fleur', 'trefle', 'losange', 'lune'] as const;
export type Forme = (typeof FORMES)[number];

export const PARFUMS = [
  'vanille',
  'chocolat',
  'fraise',
  'pistache',
  'citron',
  'myrtille',
  'abricot',
  'framboise',
] as const;
export type Parfum = (typeof PARFUMS)[number];

/**
 * Un signe par parfum, pour qui ne distingue pas les couleurs.
 *
 * Le jeu repose entièrement sur la comparaison de teintes — fraise contre
 * framboise, pistache contre citron — ce qui le rend injouable à qui a une
 * vision des couleurs différente. Le réglage « motifs » fait apparaître ces
 * signes sur les pastilles des pupitres **et** sur le dessus des gâteaux, y
 * compris ceux de la carte de commande : c'est la seule façon que les deux
 * restent comparables.
 *
 * Ils sont choisis pour rester distincts à huit pixels, ce qui écarte tout ce
 * qui a un intérieur (◇, ○ pleins ou creux se confondent).
 */
export const MOTIF_PARFUM: Record<Parfum, string> = {
  vanille: '·',
  chocolat: '▲',
  fraise: '■',
  pistache: '✚',
  citron: '★',
  myrtille: '●',
  abricot: '◤',
  framboise: '✕',
};

/** `aucun` est un glaçage comme un autre : c'est une réponse possible à une commande. */
export const GLACAGES = ['aucun', ...PARFUMS] as const;
export type Glacage = (typeof GLACAGES)[number];

export const DECORS = [
  'vermicelles',
  'pepites',
  'cerise',
  'noisettes',
  'perles',
  'copeaux',
  'coeurs',
  'bougie',
] as const;
export type Decor = (typeof DECORS)[number];

/** Trois étages au maximum : au-delà, la vitrine ne sait plus le montrer en entier. */
export const ETAGES_MAX = 3;

/** Ce que le four a fait du gâteau. Ce n'est pas un choix, c'est un résultat. */
export const CUISSONS = ['cru', 'pale', 'dore', 'brule'] as const;
export type Cuisson = (typeof CUISSONS)[number];

export interface Gateau {
  forme: Forme;
  /** Du bas vers le haut. Longueur 0 quand le moule est sorti vide. */
  couches: Parfum[];
  cuisson: Cuisson;
  glacage: Glacage;
  /** Ensemble, pas liste : l'ordre n'est pas censé compter. Rangé et dédoublonné. */
  decors: Decor[];
}

/** Un moule vide qui vient d'entrer sur le tapis. */
export function gateauNu(forme: Forme = 'rond'): Gateau {
  return {
    forme,
    couches: [],
    cuisson: 'cru',
    glacage: 'aucun',
    decors: [],
  };
}

/** Range les décors dans l'ordre du catalogue et retire les doublons. */
export function rangerDecors(decors: readonly Decor[]): Decor[] {
  const vus = new Set(decors);
  return DECORS.filter((d) => vus.has(d));
}

/**
 * La forme canonique d'un gâteau : celle qu'on compare, qu'on code et qu'on
 * range au carnet.
 *
 * Elle borne les étages et range les décors, et c'est tout : il n'y a plus de
 * champ invisible à effacer, puisqu'il n'y a plus de champ invisible.
 */
export function canoniser(gateau: Gateau): Gateau {
  return {
    forme: gateau.forme,
    couches: gateau.couches.slice(0, ETAGES_MAX),
    cuisson: gateau.cuisson,
    glacage: gateau.glacage,
    decors: rangerDecors(gateau.decors),
  };
}

/** Deux gâteaux se valent-ils, une fois canonisés ? */
export function memeGateau(a: Gateau, b: Gateau): boolean {
  const x = canoniser(a);
  const y = canoniser(b);
  return (
    x.forme === y.forme &&
    x.couches.length === y.couches.length &&
    x.couches.every((parfum, i) => parfum === y.couches[i]) &&
    x.cuisson === y.cuisson &&
    x.glacage === y.glacage &&
    x.decors.length === y.decors.length &&
    x.decors.every((decor, i) => decor === y.decors[i])
  );
}

/**
 * La même chose sans la cuisson : c'est la question que pose le carnet de
 * recettes. Un fraisier trop cuit reste un fraisier, et rien ne servirait d'en
 * garder quatre versions.
 */
export function memeRecette(a: Gateau, b: Gateau): boolean {
  return memeGateau({ ...a, cuisson: 'dore' }, { ...b, cuisson: 'dore' });
}

/**
 * Combien de réglages distincts ce gâteau demande. Sert au barème : un gâteau
 * à trois étages garnis vaut plus cher qu'un moule nature, et le score doit le
 * dire tout seul plutôt que par une table écrite à la main.
 */
export function richesse(gateau: Gateau): number {
  const g = canoniser(gateau);
  let points = 1; // le moule
  points += g.couches.length;
  if (g.glacage !== 'aucun') points += 2;
  points += g.decors.length;
  return points;
}
