/**
 * Un gâteau tient en huit caractères.
 *
 * C'est ce qui rend le mode Atelier utile : une recette se recopie dans un
 * message, se colle dans une adresse, se lit à voix haute au téléphone. On ne
 * transporte pas une image du gâteau, on transporte sa définition — et l'autre
 * bout la redessine.
 *
 * Sept signes en base 32 portent **trente-cinq** bits ; le codage en occupe
 * trente-trois, découpés ainsi, du poids fort au poids faible :
 *
 *     forme     3 bits   (8 valeurs)
 *     étages    2 bits   (0 à 3)
 *     couche 1  3 bits   parfum, 0 si l'étage n'existe pas
 *     couche 2  3 bits
 *     couche 3  3 bits
 *     garniture 3 bits   (5 valeurs)
 *     cuisson   2 bits   (4 valeurs)
 *     glaçage   4 bits   (9 valeurs, dont « aucun »)
 *     finition  2 bits   (3 valeurs)
 *     décors    8 bits   un bit par décor du catalogue
 *
 * Le glaçage a pris un bit de plus le jour où le catalogue est passé à huit
 * parfums : « aucun » et huit teintes font neuf valeurs, et neuf ne rentre pas
 * dans trois bits. Les deux bits qui restent libres sont la marge pour la
 * prochaine fois — mais **il n'y en a que deux**, et le jour où ils manqueront,
 * il faudra un huitième signe, pas un rognage.
 *
 * Ajouter une valeur à un catalogue reste possible tant qu'elle rentre dans son
 * champ ; un test refuse la construction sinon, parce qu'un dépassement
 * silencieux rendrait faux tous les codes déjà partagés.
 */

import type { Cuisson, Decor, Finition, Forme, Garniture, Gateau, Glacage, Parfum } from './gateau';
import { CUISSONS, DECORS, FINITIONS, FORMES, GARNITURES, GLACAGES, PARFUMS, canoniser } from './gateau';

/** Combien de bits chaque champ occupe, dans l'ordre de l'écriture. */
export const CHAMPS = [
  { nom: 'forme', bits: 3, valeurs: FORMES.length },
  { nom: 'etages', bits: 2, valeurs: 4 },
  { nom: 'couche1', bits: 3, valeurs: PARFUMS.length },
  { nom: 'couche2', bits: 3, valeurs: PARFUMS.length },
  { nom: 'couche3', bits: 3, valeurs: PARFUMS.length },
  { nom: 'garniture', bits: 3, valeurs: GARNITURES.length },
  { nom: 'cuisson', bits: 2, valeurs: CUISSONS.length },
  { nom: 'glacage', bits: 4, valeurs: GLACAGES.length },
  { nom: 'finition', bits: 2, valeurs: FINITIONS.length },
  { nom: 'decors', bits: 8, valeurs: 2 ** DECORS.length },
] as const;

/**
 * L'alphabet de Crockford : trente-deux signes sans I, L, O ni U. Les trois
 * premiers parce qu'ils se confondent avec 1 et 0 quand on recopie un code à la
 * main ; le U parce qu'il fabrique des gros mots par accident.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Ce qu'on accepte en entrée pour les signes ambigus. */
const INDULGENCE: Record<string, string> = { I: '1', L: '1', O: '0', U: 'V' };

function indexOuZero<T>(catalogue: readonly T[], valeur: T): number {
  const i = catalogue.indexOf(valeur);
  return i < 0 ? 0 : i;
}

/** Combien de signes en base 32 le codage occupe, et combien de bits ils portent. */
export const SIGNES = 7;
export const BITS_DISPONIBLES = SIGNES * 5;

/** Le nombre qui décrit ce gâteau. */
export function empaqueter(gateau: Gateau): number {
  const g = canoniser(gateau);
  const couches = [0, 1, 2].map((i) =>
    i < g.couches.length ? indexOuZero(PARFUMS, g.couches[i] as Parfum) : 0,
  );
  const masque = DECORS.reduce(
    (acc, decor, rang) => (g.decors.includes(decor) ? acc + 2 ** rang : acc),
    0,
  );

  const champs = [
    indexOuZero(FORMES, g.forme),
    g.couches.length,
    couches[0] as number,
    couches[1] as number,
    couches[2] as number,
    indexOuZero(GARNITURES, g.garniture),
    indexOuZero(CUISSONS, g.cuisson),
    indexOuZero(GLACAGES, g.glacage),
    indexOuZero(FINITIONS, g.finition),
    masque,
  ];

  // Multiplication plutôt que décalage : au-delà du trente-et-unième bit, les
  // opérateurs binaires de JavaScript passent en signé et rendent des négatifs.
  let n = 0;
  CHAMPS.forEach((champ, i) => {
    n = n * 2 ** champ.bits + (champs[i] as number);
  });
  return n;
}

/** L'inverse. Toute valeur hors catalogue retombe sur la première, jamais sur `undefined`. */
export function depaqueter(n: number): Gateau {
  const lus: number[] = [];
  let reste = Math.floor(n);
  for (let i = CHAMPS.length - 1; i >= 0; i -= 1) {
    const taille = 2 ** (CHAMPS[i] as { bits: number }).bits;
    lus[i] = reste % taille;
    reste = Math.floor(reste / taille);
  }

  const parfumDe = (index: number): Parfum => (PARFUMS[index] ?? PARFUMS[0]) as Parfum;
  const etages = Math.min(lus[1] as number, 3);
  const couches: Parfum[] = [];
  for (let i = 0; i < etages; i += 1) couches.push(parfumDe(lus[2 + i] as number));

  const masque = lus[9] as number;
  const decors: Decor[] = DECORS.filter((_, rang) => Math.floor(masque / 2 ** rang) % 2 === 1);

  return canoniser({
    forme: (FORMES[lus[0] as number] ?? FORMES[0]) as Forme,
    couches,
    garniture: (GARNITURES[lus[5] as number] ?? GARNITURES[0]) as Garniture,
    cuisson: (CUISSONS[lus[6] as number] ?? CUISSONS[0]) as Cuisson,
    glacage: (GLACAGES[lus[7] as number] ?? GLACAGES[0]) as Glacage,
    finition: (FINITIONS[lus[8] as number] ?? FINITIONS[0]) as Finition,
    decors,
  });
}

/** Somme de contrôle : un signe de plus, qui attrape la faute de recopie. */
function controle(sept: string): string {
  let somme = 0;
  for (let i = 0; i < sept.length; i += 1) {
    somme = (somme + ALPHABET.indexOf(sept[i] as string) * (i + 1)) % 32;
  }
  return ALPHABET[somme] as string;
}

/**
 * Le code d'un gâteau : sept signes de données, un de contrôle, présenté en
 * deux groupes de quatre parce qu'on le recopie moins mal ainsi.
 */
export function coder(gateau: Gateau): string {
  let n = empaqueter(gateau);
  let sept = '';
  for (let i = 0; i < SIGNES; i += 1) {
    sept = (ALPHABET[n % 32] as string) + sept;
    n = Math.floor(n / 32);
  }
  const huit = sept + controle(sept);
  return `${huit.slice(0, 4)}-${huit.slice(4)}`;
}

/**
 * Relit un code. Rend `null` plutôt que de lever : un code vient d'un humain
 * qui l'a recopié, se tromper est le cas nominal et l'écran doit pouvoir le
 * dire calmement.
 */
export function decoder(code: string): Gateau | null {
  const propre = code
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .split('')
    .map((c) => INDULGENCE[c] ?? c)
    .join('');
  if (propre.length !== SIGNES + 1) return null;
  const sept = propre.slice(0, SIGNES);
  if ([...sept].some((c) => ALPHABET.indexOf(c) < 0)) return null;
  if (propre[SIGNES] !== controle(sept)) return null;

  let n = 0;
  for (const c of sept) n = n * 32 + ALPHABET.indexOf(c);
  return depaqueter(n);
}

/** Le code est-il lisible ? Sert à griser un bouton sans décoder deux fois. */
export function codeValide(code: string): boolean {
  return decoder(code) !== null;
}
