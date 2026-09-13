/**
 * Le hasard de Tartotom, et il est reproductible.
 *
 * Une commande doit pouvoir se rejouer à l'identique : c'est ce qui permet à un
 * défi de se partager par une graine, et à un test d'affirmer quelque chose de
 * précis sur la vingtième commande d'un palier. `Math.random` interdit les
 * deux, donc il n'est utilisé nulle part dans ce paquet — `check:purete` le
 * vérifie plutôt que de le promettre.
 */

/** Un tirage : appelé sans argument, il rend un flottant dans [0, 1[. */
export type Alea = () => number;

/**
 * Mulberry32. Trente-deux bits d'état, une passe de brassage, et une période
 * de 2^32 : très au-delà de ce qu'une partie consomme.
 */
export function semer(graine: number): Alea {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Un entier de `min` à `max`, bornes comprises. */
export function entier(alea: Alea, min: number, max: number): number {
  return min + Math.floor(alea() * (max - min + 1));
}

/**
 * Un élément au hasard. Le tableau doit être non vide : rendre `undefined`
 * obligerait tous les appelants à s'en défendre, alors que le cas ne se produit
 * jamais — les catalogues sont des constantes.
 */
export function parmi<T>(alea: Alea, choix: readonly T[]): T {
  if (choix.length === 0) throw new Error('parmi : tableau vide');
  return choix[Math.floor(alea() * choix.length)] as T;
}

/** `n` éléments distincts, dans l'ordre du catalogue et non dans celui du tirage. */
export function quelquesUns<T>(alea: Alea, choix: readonly T[], n: number): T[] {
  const restant = choix.map((valeur, rang) => ({ valeur, rang }));
  const pris: { valeur: T; rang: number }[] = [];
  const combien = Math.min(n, restant.length);
  for (let i = 0; i < combien; i += 1) {
    const tire = Math.floor(alea() * restant.length);
    pris.push(restant.splice(tire, 1)[0] as { valeur: T; rang: number });
  }
  pris.sort((a, b) => a.rang - b.rang);
  return pris.map((p) => p.valeur);
}

/** Vrai avec la probabilité donnée. */
export function chance(alea: Alea, probabilite: number): boolean {
  return alea() < probabilite;
}

/**
 * Une graine lisible à partir d'un texte — sert à transformer un code de défi
 * ou un nom de recette en point de départ stable.
 */
export function graineDe(texte: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < texte.length; i += 1) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
