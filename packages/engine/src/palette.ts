/**
 * Les couleurs, ici et nulle part ailleurs.
 *
 * Elles sont dans le moteur et non dans le client parce que trois écrans
 * différents dessinent le même gâteau — la vitrine, la carte de commande et le
 * carnet — et qu'un chocolat qui changerait de brun entre la commande et la
 * livraison ferait douter le joueur de ce qu'il a lu.
 *
 * Chaque parfum porte trois valeurs : la mie, la croûte (plus foncée, pour la
 * tranche de l'étage) et le glaçage (plus clair et plus saturé, parce qu'un
 * glaçage brille). Ce sont trois matières, pas une couleur et deux réglages
 * d'opacité — un chocolat éclairci vire au rose, et il fallait le peindre.
 */

import type { Cuisson, Decor, Glacage, Parfum } from './gateau';

export interface Teintes {
  mie: string;
  croute: string;
  glacage: string;
}

export const PARFUM_TEINTES: Record<Parfum, Teintes> = {
  vanille: { mie: '#f7e2ad', croute: '#e2c179', glacage: '#fff3d6' },
  chocolat: { mie: '#7a4a2d', croute: '#563220', glacage: '#8b5533' },
  fraise: { mie: '#f2909f', croute: '#d76a7c', glacage: '#ffa3bd' },
  pistache: { mie: '#b3d189', croute: '#8fb464', glacage: '#c9e79c' },
  citron: { mie: '#f6dc72', croute: '#dfc043', glacage: '#ffec86' },
  myrtille: { mie: '#9b8bd6', croute: '#7869ba', glacage: '#b3a4ef' },
  // Les deux derniers arrivés sont placés dans les trous de la roue : il n'y
  // avait ni orange franc ni rouge saturé, et c'est ce qui les rend
  // distinguables des six autres en vignette. La framboise reste volontairement
  // proche de la fraise — la confusion est le jeu, et le réglage « motifs » la
  // lève pour qui ne peut pas trancher à la couleur.
  abricot: { mie: '#f0a45c', croute: '#d4813a', glacage: '#ffb977' },
  framboise: { mie: '#d94a7a', croute: '#b53360', glacage: '#f36396' },
};

/**
 * La teinte qui représente un décor : celle de sa pastille et de ses particules.
 *
 * Elle avait dérivé du dessin — le rose des vermicelles n'était aucun des cinq
 * réellement peints, la cire de la bougie n'avait pas la bonne valeur — et
 * surtout quatre paires étaient des jumelles : pépites contre copeaux,
 * vermicelles contre cœurs, perles contre bougie, noisettes contre les deux
 * bruns. Un test exige maintenant un écart minimal entre les huit.
 */
export const DECOR_TEINTES: Record<Decor, string> = {
  vermicelles: '#ff5f92',
  pepites: '#33200f',
  cerise: '#cf1533',
  noisettes: '#e9c07c',
  perles: '#fdf6e6',
  copeaux: '#8a5636',
  coeurs: '#f5325f',
  bougie: '#f79b2e',
};

/**
 * L'écart perceptuel entre deux couleurs, en pondérant le vert comme l'œil.
 *
 * Une distance euclidienne brute dans l'espace rouge-vert-bleu déclarerait
 * distincts deux bruns qu'on confond, et confondus deux jaunes qu'on distingue.
 * La pondération 2/4/3 est l'approximation classique, et elle suffit à ce qu'on
 * lui demande : trancher si deux pastilles se ressemblent trop.
 */
export function ecartPercu(a: string, b: string): number {
  const x = versRvb(a);
  const y = versRvb(b);
  return Math.sqrt(
    2 * (x[0] - y[0]) ** 2 + 4 * (x[1] - y[1]) ** 2 + 3 * (x[2] - y[2]) ** 2,
  );
}

/** La luminance relative, pour calculer un rapport de contraste. */
export function luminance(couleur: string): number {
  const canal = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [r, v, b] = versRvb(couleur);
  return 0.2126 * canal(r) + 0.7152 * canal(v) + 0.0722 * canal(b);
}

/** Le rapport de contraste entre deux couleurs, de 1 à 21. */
export function contraste(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Ce que le four fait à une couleur.
 *
 * `melange` est un facteur vers une couleur de destination : le cru tire vers
 * la pâte crue et grise, le brûlé vers le charbon. Le doré ne touche à rien —
 * c'est la couleur nominale du parfum, et c'est ce qui doit rester la référence.
 */
export const CUISSON_EFFET: Record<Cuisson, { vers: string; melange: number }> = {
  cru: { vers: '#f0e6cf', melange: 0.5 },
  pale: { vers: '#f6ead0', melange: 0.22 },
  dore: { vers: '#000000', melange: 0 },
  brule: { vers: '#2a1a10', melange: 0.55 },
};

export function teintesDe(parfum: Parfum): Teintes {
  return PARFUM_TEINTES[parfum];
}

export function couleurGlacage(glacage: Glacage): string | null {
  return glacage === 'aucun' ? null : PARFUM_TEINTES[glacage].glacage;
}

/** Un `#rrggbb` en trois composantes. Rend du noir si la chaîne n'est pas lisible. */
export function versRvb(couleur: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(couleur.trim());
  if (!m) return [0, 0, 0];
  const n = parseInt(m[1] as string, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function versHexa(rvb: readonly [number, number, number]): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${((clamp(rvb[0]) << 16) | (clamp(rvb[1]) << 8) | clamp(rvb[2])).toString(16).padStart(6, '0')}`;
}

/** Mélange linéaire de deux couleurs. `t` vaut 0 pour la première, 1 pour la seconde. */
export function melanger(a: string, b: string, t: number): string {
  const x = versRvb(a);
  const y = versRvb(b);
  const k = Math.max(0, Math.min(1, t));
  return versHexa([
    x[0] + (y[0] - x[0]) * k,
    x[1] + (y[1] - x[1]) * k,
    x[2] + (y[2] - x[2]) * k,
  ]);
}

/** Éclaircit (`t` positif) ou assombrit (`t` négatif) une couleur. */
export function nuancer(couleur: string, t: number): string {
  return melanger(couleur, t >= 0 ? '#ffffff' : '#000000', Math.abs(t));
}

/** Les teintes d'un parfum une fois passées au four. */
export function teintesCuites(parfum: Parfum, cuisson: Cuisson): Teintes {
  const base = PARFUM_TEINTES[parfum];
  const effet = CUISSON_EFFET[cuisson];
  if (effet.melange === 0) return base;
  return {
    mie: melanger(base.mie, effet.vers, effet.melange),
    croute: melanger(base.croute, effet.vers, effet.melange),
    glacage: base.glacage,
  };
}

/**
 * Les couleurs de la maison — **et la loi qui les gouverne**.
 *
 * ## Les parfums possèdent la couleur, le décor possède la matière.
 *
 * Les huit parfums occupent déjà toute la roue : jaune vanille, brun chocolat,
 * rose fraise, vert pistache, jaune citron, violet myrtille, orange abricot,
 * magenta framboise. Il ne reste donc **aucune bande de teinte libre** pour
 * l'interface, et la première version en avait pris quatre quand même — un rose
 * qui était celui de la fraise, un or qui était celui de l'abricot, un rouge qui
 * était celui de la confiture. L'œil ne savait plus lequel des deux roses était
 * une information de jeu, et c'est la vraie cause du « ça ne ressemble à rien » :
 * rien ne se distinguait parce que tout partageait les mêmes teintes.
 *
 * Le décor n'a donc droit qu'à des **neutres chauds** — le noyer du meuble, la
 * crème de la vitrine, l'encre, la craie — et à **trois accents pris hors des
 * bandes de parfum** : le laiton, le vert du « c'est prêt », et l'alarme.
 *
 * ## « La vitrine du soir »
 *
 * La pâtisserie a fermé ; le meuble de noyer est dans la pénombre, la vitrine
 * est restée allumée. Tout ce qui **commande** est le meuble : sombre, filets de
 * laiton, boutons à lèvre dure. Tout ce qui **se regarde** est la vitrine :
 * crème chaude sous une lampe.
 *
 * Le contraste vit entre les deux zones et jamais à l'intérieur d'une zone.
 * C'est ainsi que « cosy » et « lisible sous pression » tiennent ensemble — et
 * c'est surtout ce qui règle d'un coup un défaut mesuré : sur l'ancien mur
 * crème, un gâteau vanille était à **1,07:1**, c'est-à-dire invisible. Sur le
 * noyer, il est à 10,8:1, sans qu'on ait touché à une seule couleur de gâteau.
 *
 * ## Une couleur ne s'écrit nulle part ailleurs qu'ici.
 *
 * Le canvas en peignait dix-huit en dur, si bien qu'un changement d'identité
 * appliqué à la feuille de style aurait laissé les deux tiers de l'écran dans
 * l'ancienne. Les noms disent un **rôle** et non une teinte, pour qu'on puisse
 * changer la seconde sans mentir sur le premier.
 */
export const MAISON = {
  /** Le fond de page, le plus sombre. */
  nuit: '#1a1412',
  /** Le meuble : barres, pupitres, panneaux. Le noyer nuit de l'identité. */
  meuble: '#241c18',
  meubleClair: '#362a23',
  /** La lèvre dure sous ce qui s'enfonce quand on appuie. */
  meubleLisere: '#0f0b0a',

  /** La vitrine : tout ce qui se regarde. Montée d'un demi-ton : c'est le matin. */
  vitrine: '#f7eedc',
  vitrineSombre: '#e9dcc2',
  vitrineVive: '#fffaee',

  /** Texte sur la vitrine. 12,9:1 et 5,6:1. */
  encre: '#2a211c',
  encreDouce: '#6b5a4e',
  /** Texte sur le meuble. 12,3:1 et 7,5:1. */
  craie: '#f2e6d2',
  craieDouce: '#c4b4a0',

  /** Le laiton : filets, étoiles, ce qui brille sans être un fruit. 6,3:1 sur noyer. */
  laiton: '#c9a227',
  /**
   * Le même laiton, mais **sur la crème**.
   *
   * Aucun accent ne s'emploie sur les deux fonds : `laiton` tombe à 2,1:1 sur la
   * vitrine, où il devient un jaune posé sur un beige. Ce ton-ci donne 5,3:1 et
   * sert partout où un filet, un curseur ou le secteur doré du four touche une
   * plaque émaillée. `laitonSombre` (4,2:1) reste aux aplats, où l'on ne mesure
   * pas un trait d'un pixel.
   */
  laitonVitrine: '#7a5f12',
  laitonSombre: '#8a6d17',
  /**
   * Le bleu de faïence : la couleur neuve du service du dimanche matin.
   *
   * Le carrelage, le tablier, la file. C'est la seule teinte froide de la
   * maison, et c'est ce qui la rend utile : elle ne recoupe aucune bande de
   * parfum, et elle dit « ceci n'est pas un gâteau ». 4,8:1 sur la vitrine,
   * et `faienceClaire` tient la même fonction sur le meuble.
   */
  faience: '#3c6e8f',
  faienceClaire: '#7fb0cd',
  /** « C'est bon, c'est prêt. » Le seul vert de l'interface. */
  ok: '#57b79a',
  okSombre: '#2f6b5a',
  /**
   * L'alarme, et rien d'autre.
   *
   * Réservée à trois usages : les dernières secondes de patience, la vie perdue,
   * la poubelle armée. L'urgence doit changer de **nature** et non de degré —
   * un rouge qui sert aussi à la confiture et à la cerise ne signale plus rien.
   */
  alerte: '#f04a2a',
  alerteSombre: '#7a2413',

  /** La machine : inox désaturé, pour ne pas être bleue en face des gâteaux. */
  acier: '#9aa3a6',
  acierSombre: '#5c6467',
  acierNoir: '#3a4042',
} as const;

/**
 * Le dégradé de la zone de cuisson, peint à même le tapis.
 *
 * Les points d'arrêt suivent exactement `ZONE_DOREE` du moteur : changer une
 * couleur ici ne change aucune règle, mais déplacer un arrêt mentirait au
 * joueur sur l'endroit où appuyer.
 */
export const CUISSON_BANDE = {
  froid: '#5c6467',
  pale: '#e8d9be',
  dore: '#c9a227',
  doreVif: '#e0b840',
  trop: '#6b3a18',
  brule: '#241108',
} as const;
