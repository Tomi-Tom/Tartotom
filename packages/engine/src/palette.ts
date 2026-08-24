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

import type { Cuisson, Decor, Garniture, Glacage, Parfum } from './gateau';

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

export const GARNITURE_TEINTES: Record<Garniture, string> = {
  aucune: 'transparent',
  confiture: '#d2435c',
  creme: '#fff5e2',
  ganache: '#4a2b1b',
  caramel: '#dc9c3f',
};

export const DECOR_TEINTES: Record<Decor, string> = {
  vermicelles: '#ff7aa2',
  pepites: '#4a2b1b',
  cerise: '#d9203c',
  noisettes: '#a9713c',
  perles: '#fdf6e6',
  copeaux: '#5c3520',
  coeurs: '#ff5f8d',
  bougie: '#f4f0e6',
};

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

/** Le décor du fond de l'atelier : la maison a ses couleurs, et elles servent partout. */
export const MAISON = {
  creme: '#fdf3e3',
  pate: '#f6e3ca',
  bois: '#b8845a',
  boisSombre: '#8c5f3c',
  acier: '#c9d2d8',
  acierSombre: '#8e9aa3',
  encre: '#4a2130',
  rose: '#ef8fb4',
  roseClair: '#ffd8e6',
  menthe: '#6ed6b0',
  or: '#f2b544',
  rouge: '#d9455c',
} as const;
