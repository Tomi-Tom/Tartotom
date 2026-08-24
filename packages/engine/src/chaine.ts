/**
 * Le tapis.
 *
 * Toute la mécanique du jeu tient dans une règle : **la machine garde son
 * réglage, et chaque moule emporte celui qu'elle avait quand il est passé.**
 * Rien n'est attaché à un gâteau en particulier ; on règle un poste, pas un
 * gâteau. Tant qu'il n'y a qu'un moule sur le tapis, cela ne se remarque pas.
 * Dès qu'il y en a deux qui veulent des choses différentes, chaque molette
 * devient un objet qu'on se dispute avec soi-même, et c'est tout le sujet.
 *
 * Trois postes échappent à la règle et demandent d'être là au bon moment :
 * verser la pâte, défourner, poser les décors. Ils donnent le tempo.
 *
 * Ce module est pur : `avancer` rend un nouvel état et ne touche à rien. Le
 * temps y entre par `dt`, jamais par une horloge — sans quoi rien de tout ceci
 * ne serait testable.
 */

import { semer } from './alea';
import { tirerClient } from './clientele';
import type { Commande } from './commande';
import { tirerCommande } from './commande';
import type { Critere } from './criteres';
import { criteresDuPalier } from './criteres';
import type { Cuisson, Decor, Finition, Forme, Garniture, Gateau, Glacage, Parfum } from './gateau';
import { ETAGES_MAX, canoniser, gateauNu, rangerDecors } from './gateau';
import type { Bulletin } from './note';
import { critereJuste, noter } from './note';
import type { Palier } from './paliers';
import { palier } from './paliers';
import type { Poste } from './postes';
import { avancementDansLaZone, dansLaZone, repereDe } from './postes';

/** Ce que les molettes affichent en ce moment. */
export interface Reglages {
  moule: Forme;
  garniture: Garniture;
  glacage: Glacage;
  finition: Finition;
}

export interface Piece {
  id: number;
  commande: Commande;
  /** Le gâteau tel qu'il est à cet instant. Il se remplit poste après poste. */
  gateau: Gateau;
  /** Où il en est du tapis, de 0 (entrée) à 1 (vitrine). */
  x: number;
  /** Les postes déjà franchis : leur valeur ne bouge plus. */
  passes: Poste[];
  /** Où dans la zone du four il a été sorti. `null` tant qu'il n'a pas été défourné. */
  defourneA: number | null;
}

export interface Chaine {
  palier: Palier;
  /** Secondes écoulées depuis le début du palier. */
  temps: number;
  pieces: Piece[];
  reglages: Reglages;
  /** Les commandes qui attendent d'entrer, la plus proche en tête. */
  file: Commande[];
  prochainId: number;
  graine: number;
  /** Combien de commandes ont déjà été tirées : c'est ce qui rejoue le hasard. */
  tirages: number;
  /**
   * Combien de commandes ce service comporte en tout, `null` pour un mode sans
   * fin. Quand le compte y est, la file cesse de se remplir : le tapis se vide
   * de lui-même, et la journée se termine sans qu'on ait à couper quoi que ce
   * soit en plein milieu.
   */
  aServir: number | null;
  /** Combien ont été émises. Une commande jetée en fait émettre une de plus. */
  emises: number;
  /** La dernière commande tirée, pour ne pas la redemander tout de suite. */
  derniere?: Gateau;
  /**
   * En mode Défi, toutes les commandes demandent le même gâteau : celui que le
   * code partagé décrit. Le tirage est alors court-circuité, mais le reste de
   * la chaîne ne change pas d'un octet.
   */
  impose?: Gateau;
}

export interface Livraison {
  piece: Piece;
  bulletin: Bulletin;
}

/**
 * L'instant où un moule emporte le réglage d'une molette.
 *
 * C'était jusqu'ici le seul évènement important du jeu qui ne se voyait ni ne
 * s'entendait. Toute la règle fondatrice — *le réglage appartient à la machine*
 * — se joue à cette milliseconde-là, et le tapis n'en disait rien : le gâteau
 * changeait de couleur au passage d'un trait invisible, et le joueur découvrait
 * cinq secondes plus tard, dans la vitrine, que son glaçage était parti sur le
 * mauvais moule.
 *
 * Le rendre explicite ne change pas une ligne de la mécanique. Cela change
 * seulement qui la comprend.
 */
export interface Franchissement {
  /** La pièce telle qu'elle est **après** le prélèvement. */
  piece: Piece;
  poste: Poste;
  /** Ce qui vient d'être scellé, en clair. `null` quand le poste ne prélève rien. */
  valeur: string | null;
  /** Vrai si ce que la molette a donné est bien ce que la commande voulait. */
  juste: boolean;
}

/** Combien de commandes on montre d'avance. Trois : au-delà, on ne les lit plus. */
export const PREAVIS = 3;

/** La zone dorée du four, en fraction de la traversée de la zone. */
export const ZONE_DOREE = { debut: 0.48, fin: 0.82 } as const;
/**
 * Les deux autres seuils de la traversée du four, exportés parce que le tapis
 * n'est plus le seul à les peindre : l'arc de cuisson posé sur le gâteau doit
 * placer ses secteurs aux mêmes endroits exactement, sans quoi la jauge et la
 * bande se contrediraient d'un ou deux pixels — et c'est précisément le genre de
 * contradiction dont on accuse ensuite ses doigts.
 */
export const SEUIL_CRU = 0.28;
export const SEUIL_PALE = 0.48;

/** Ce que donne un défournement à cet instant de la cuisson. */
export function cuissonDe(avancement: number | null): Cuisson {
  if (avancement === null) return 'brule';
  if (avancement < SEUIL_CRU) return 'cru';
  if (avancement < SEUIL_PALE) return 'pale';
  if (avancement <= ZONE_DOREE.fin) return 'dore';
  return 'brule';
}

function aleaPour(chaine: Chaine): ReturnType<typeof semer> {
  return semer((chaine.graine + chaine.tirages * 0x9e3779b1) >>> 0);
}

/** Complète la file d'attente jusqu'au préavis. Pur : rend une nouvelle chaîne. */
function remplirLaFile(chaine: Chaine): Chaine {
  let etat = chaine;
  while (etat.file.length < PREAVIS) {
    if (etat.aServir !== null && etat.emises >= etat.aServir) break;
    const commande = etat.impose
      ? {
          id: etat.prochainId,
          gateau: canoniser(etat.impose),
          client: tirerClient(aleaPour(etat)),
          criteres: criteresDuPalier(etat.palier),
        }
      : tirerCommande(aleaPour(etat), etat.palier, etat.prochainId, etat.derniere);
    etat = {
      ...etat,
      file: [...etat.file, commande],
      prochainId: etat.prochainId + 1,
      tirages: etat.tirages + 1,
      emises: etat.emises + 1,
      derniere: commande.gateau,
    };
  }
  return etat;
}

export function nouvelleChaine(
  numeroPalier: number,
  graine: number,
  impose?: Gateau,
  aServir?: number,
): Chaine {
  const p = palier(numeroPalier);
  const depart: Chaine = {
    ...(impose ? { impose: canoniser(impose) } : {}),
    palier: p,
    temps: 0,
    pieces: [],
    reglages: {
      moule: (p.formes[0] ?? 'rond') as Forme,
      garniture: 'aucune',
      glacage: 'aucun',
      finition: 'lisse',
    },
    file: [],
    prochainId: 1,
    graine: graine >>> 0,
    tirages: 0,
    aServir: aServir ?? null,
    emises: 0,
  };
  return remplirLaFile(depart);
}

/** Change de palier sans vider le tapis : les moules en cours finissent leur route. */
export function changerDePalier(chaine: Chaine, numeroPalier: number): Chaine {
  const p = palier(numeroPalier);
  const reglages: Reglages = {
    moule: p.formes.includes(chaine.reglages.moule) ? chaine.reglages.moule : ((p.formes[0] ?? 'rond') as Forme),
    garniture: p.garnitures.includes(chaine.reglages.garniture) ? chaine.reglages.garniture : 'aucune',
    glacage: p.glacages.includes(chaine.reglages.glacage) ? chaine.reglages.glacage : 'aucun',
    finition: p.finitions.includes(chaine.reglages.finition) ? chaine.reglages.finition : 'lisse',
  };
  // La file est refaite : les commandes en attente ont été tirées avec l'ancien
  // catalogue, et demanderaient des choses que les nouveaux critères jugeraient
  // mal. Les moules déjà sur le tapis gardent la leur, eux : elle est en cours.
  return remplirLaFile({ ...chaine, palier: p, reglages, file: [] });
}

/**
 * Le poste qu'un joueur vise quand il agit : la pièce la plus avancée dans la
 * zone, celle qui va en sortir la première. `sauf` écarte les pièces qui n'ont
 * plus rien à recevoir — un gâteau déjà défourné reste plusieurs secondes dans
 * la zone du four, et sans cette réserve il volerait l'appui destiné au moule
 * qui le suit.
 */
export function pieceAuPoste(
  chaine: Chaine,
  poste: Poste,
  sauf: (piece: Piece) => boolean = () => false,
): Piece | undefined {
  let trouvee: Piece | undefined;
  for (const piece of chaine.pieces) {
    if (piece.passes.includes(poste)) continue;
    if (!dansLaZone(poste, piece.x)) continue;
    if (sauf(piece)) continue;
    if (!trouvee || piece.x > trouvee.x) trouvee = piece;
  }
  return trouvee;
}

function remplacer(chaine: Chaine, piece: Piece, gateau: Gateau, defourneA?: number | null): Chaine {
  return {
    ...chaine,
    pieces: chaine.pieces.map((p) =>
      p.id === piece.id
        ? { ...p, gateau, defourneA: defourneA === undefined ? p.defourneA : defourneA }
        : p,
    ),
  };
}

/** Tourner une molette. Sans effet immédiat : c'est le prochain moule qui l'emportera. */
export function regler<K extends keyof Reglages>(
  chaine: Chaine,
  poste: K,
  valeur: Reglages[K],
): Chaine {
  return { ...chaine, reglages: { ...chaine.reglages, [poste]: valeur } };
}

/**
 * Verser un étage de pâte. Un appui, un étage — c'est le nombre d'appuis qui
 * fait la hauteur du gâteau, et non une molette : il fallait au moins un poste
 * où le geste soit le réglage.
 */
export function verser(chaine: Chaine, parfum: Parfum): Chaine {
  const piece = pieceAuPoste(chaine, 'pate', (p) => p.gateau.couches.length >= ETAGES_MAX);
  if (!piece) return chaine;
  return remplacer(chaine, piece, {
    ...piece.gateau,
    couches: [...piece.gateau.couches, parfum],
  });
}

/** Sortir du four. Ce qu'on obtient dépend de l'instant, pas d'un choix. */
export function defourner(chaine: Chaine): Chaine {
  const piece = pieceAuPoste(chaine, 'four', (p) => p.defourneA !== null);
  if (!piece) return chaine;
  const avancement = avancementDansLaZone('four', piece.x);
  return remplacer(
    chaine,
    piece,
    { ...piece.gateau, cuisson: cuissonDe(avancement) },
    avancement,
  );
}

/** Poser ou retirer un décor. Le même appui fait les deux, comme un interrupteur. */
export function basculerDecor(chaine: Chaine, decor: Decor): Chaine {
  const piece = pieceAuPoste(chaine, 'decor');
  if (!piece) return chaine;
  const presents = piece.gateau.decors;
  const decors = presents.includes(decor)
    ? presents.filter((d) => d !== decor)
    : rangerDecors([...presents, decor]);
  return remplacer(chaine, piece, { ...piece.gateau, decors });
}

/**
 * À partir d'où l'on peut jeter un gâteau.
 *
 * Pas avant le milieu du tapis : plus tôt, on ne sait pas encore s'il est raté,
 * et la poubelle deviendrait un bouton « recommencer » qu'on presserait dès
 * qu'une molette a servi de travers.
 */
export const SEUIL_POUBELLE = 0.46;

/** Ce que jeter un gâteau coûte au score. */
export const PRIX_POUBELLE = 40;

/** Le gâteau que la poubelle prendrait : le plus avancé passé le milieu. */
export function pieceAJeter(chaine: Chaine): Piece | undefined {
  let trouvee: Piece | undefined;
  for (const piece of chaine.pieces) {
    if (piece.x < SEUIL_POUBELLE) continue;
    if (!trouvee || piece.x > trouvee.x) trouvee = piece;
  }
  return trouvee;
}

/**
 * Jeter le gâteau, et remettre la commande dans la file.
 *
 * C'est la seule décision du jeu qui ne soit pas un geste d'adresse : on sait
 * qu'on a raté, on choisit de perdre des points et une commande plutôt qu'un
 * client. Sans elle, l'objectif « personne ne repart fâché » ne serait qu'une
 * exigence de perfection ; avec elle, c'est une stratégie.
 *
 * La commande n'est pas perdue : `emises` recule d'un cran, donc la file en
 * tire une nouvelle. Un service se compte en **clients servis**, pas en moules
 * entrés.
 */
export function jeterDuTapis(chaine: Chaine): { chaine: Chaine; jetee: Piece | undefined } {
  const piece = pieceAJeter(chaine);
  if (!piece) return { chaine, jetee: undefined };
  const sansElle: Chaine = {
    ...chaine,
    pieces: chaine.pieces.filter((p) => p.id !== piece.id),
    emises: Math.max(0, chaine.emises - 1),
  };
  return { chaine: remplirLaFile(sansElle), jetee: piece };
}

/** Le service est-il allé à son terme : plus rien à émettre, plus rien sur le tapis. */
export function chaineVidee(chaine: Chaine): boolean {
  return (
    chaine.aServir !== null &&
    chaine.emises >= chaine.aServir &&
    chaine.pieces.length === 0 &&
    chaine.file.length === 0
  );
}

/** Un poste de réglage vient d'être franchi : le moule emporte la valeur affichée. */
function prelever(gateau: Gateau, poste: Poste, reglages: Reglages): Gateau {
  switch (poste) {
    case 'garniture':
      return { ...gateau, garniture: reglages.garniture };
    case 'glacage':
      return { ...gateau, glacage: reglages.glacage };
    case 'finition':
      return { ...gateau, finition: reglages.finition };
    default:
      return gateau;
  }
}

/** L'endroit du tapis où un poste cesse d'être atteignable. */
function sortieDe(poste: Poste): number {
  const r = repereDe(poste);
  return r.genre === 'reglage' ? r.position : r.position + r.rayon;
}

/** Le critère dont un poste répond, quand il en a un. */
const CRITERE_DU_POSTE: Partial<Record<Poste, Critere>> = {
  moule: 'forme',
  pate: 'etages',
  garniture: 'garniture',
  glacage: 'glacage',
  finition: 'finition',
  decor: 'decor',
};

/** Ce qu'un poste vient de sceller, en clair, pour l'annoncer à l'écran. */
function valeurScellee(gateau: Gateau, poste: Poste): string | null {
  switch (poste) {
    case 'garniture':
      return gateau.garniture === 'aucune' ? 'sans garniture' : gateau.garniture;
    case 'glacage':
      return gateau.glacage === 'aucun' ? 'sans glaçage' : gateau.glacage;
    case 'finition':
      return gateau.finition;
    default:
      return null;
  }
}

function unPas(
  chaine: Chaine,
  dt: number,
): { chaine: Chaine; livraisons: Livraison[]; franchissements: Franchissement[] } {
  const vitesse = 1 / chaine.palier.traversee;
  const ouverts = chaine.palier.postes;
  const livraisons: Livraison[] = [];
  const franchissements: Franchissement[] = [];
  const restantes: Piece[] = [];

  for (const piece of chaine.pieces) {
    const avant = piece.x;
    const apres = avant + vitesse * dt;
    let gateau = piece.gateau;
    let passes = piece.passes;
    const scelles: Poste[] = [];

    for (const poste of ouverts) {
      if (passes.includes(poste)) continue;
      const seuil = sortieDe(poste);
      if (avant < seuil && apres >= seuil) {
        if (poste === 'four' && piece.defourneA === null) {
          gateau = { ...gateau, cuisson: cuissonDe(null) };
        } else {
          gateau = prelever(gateau, poste, chaine.reglages);
        }
        passes = [...passes, poste];
        scelles.push(poste);
      }
    }

    const suivante: Piece = { ...piece, x: apres, gateau, passes };

    for (const poste of scelles) {
      const critere = CRITERE_DU_POSTE[poste];
      // Un critère hors du palier n'est pas jugé : l'annoncer faux reprocherait
      // au joueur une chose que la commande ne lui demande pas encore.
      const juste =
        critere === undefined || !piece.commande.criteres.includes(critere)
          ? true
          : critereJuste(critere, piece.commande.gateau, gateau);
      franchissements.push({ piece: suivante, poste, valeur: valeurScellee(gateau, poste), juste });
    }

    if (apres >= 1) {
      const fini = canoniser(suivante.gateau);
      livraisons.push({
        piece: { ...suivante, x: 1, gateau: fini },
        bulletin: noter(suivante.commande, fini),
      });
    } else {
      restantes.push(suivante);
    }
  }

  let etat: Chaine = { ...chaine, temps: chaine.temps + dt, pieces: restantes };

  // Une nouvelle entrée si la place est libre et si le moule précédent s'est
  // assez éloigné. L'écart vient du palier : c'est lui qui décide de la charge.
  const derniere = etat.pieces.reduce<number>((min, p) => Math.min(min, p.x), Number.POSITIVE_INFINITY);
  const placeLibre = etat.pieces.length < etat.palier.simultanes;
  const assezLoin = etat.pieces.length === 0 || derniere >= etat.palier.ecart;
  if (placeLibre && assezLoin && etat.file.length > 0) {
    const commande = etat.file[0] as Commande;
    const piece: Piece = {
      id: commande.id,
      commande,
      gateau: gateauNu(etat.reglages.moule),
      x: 0,
      passes: ['moule'],
      defourneA: null,
    };
    etat = remplirLaFile({ ...etat, pieces: [...etat.pieces, piece], file: etat.file.slice(1) });
  }

  return { chaine: etat, livraisons, franchissements };
}

/**
 * Fait avancer le tapis de `dt` secondes.
 *
 * Le pas est découpé : un onglet en arrière-plan rend des `dt` d'une seconde ou
 * plus, et un moule ferait alors un bond par-dessus un poste entier sans jamais
 * le franchir. Le découpage coûte quelques itérations et supprime la classe de
 * bogue en entier.
 */
export function avancer(
  chaine: Chaine,
  dt: number,
): { chaine: Chaine; livraisons: Livraison[]; franchissements: Franchissement[] } {
  const PAS_MAX = 1 / 90;
  let etat = chaine;
  const livraisons: Livraison[] = [];
  const franchissements: Franchissement[] = [];
  let reste = Math.max(0, Math.min(dt, 2));
  while (reste > 0) {
    const pas = Math.min(PAS_MAX, reste);
    const resultat = unPas(etat, pas);
    etat = resultat.chaine;
    livraisons.push(...resultat.livraisons);
    franchissements.push(...resultat.franchissements);
    reste -= pas;
  }
  return { chaine: etat, livraisons, franchissements };
}

/**
 * La carte de commande de cette pièce est-elle encore lisible ?
 * Au dernier palier elle se retourne à mi-tapis, et c'est la seule difficulté
 * du jeu qui ne se règle pas avec des doigts plus rapides.
 */
export function carteVisible(chaine: Chaine, piece: Piece): boolean {
  return piece.x < chaine.palier.memoire;
}
