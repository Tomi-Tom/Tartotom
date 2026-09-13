/**
 * De l'état à ce que le joueur voit.
 *
 * Ce module est la réponse au défaut qui a coûté le plus cher à v1 : le moteur
 * était juste, ses deux cent vingt tests étaient verts, et le jeu était
 * strictement injouable parce que la **traduction** état → affichage était
 * fausse et que rien ne la regardait. La leçon (`signature-de-rerendu`) a été
 * apprise une fois et n'avait pas été généralisée.
 *
 * Elle l'est ici, dans la structure : la file et le pupitre ne sont pas
 * calculés dans un composant React, ils sont calculés par cette fonction pure,
 * sans navigateur, et testés comme le moteur. « Au tick 312, le bouton chocolat
 * est vivant et porte l'échéance 1,4 s » est une assertion, pas une impression.
 *
 * Rien ici ne connaît le DOM, le canvas, `window` ni React. Ce qui bouge à
 * soixante images par seconde — le tapis, les moules, les particules — n'y
 * passe pas : c'est l'affaire du canvas, qui lit la chaîne directement.
 */

import type {
  Bulletin,
  Critere,
  Cuisson,
  Gateau,
  Livraison,
  Partie,
  Piece,
  Poste,
} from '@tartotom/engine';
import {
  DECOR_COURT,
  DECOR_TEINTES,
  LIBELLE_CRITERE,
  MAISON,
  MOTIF_PARFUM,
  POSTES,
  ZONE_DOREE,
  avancementDansLaZone,
  bilanDeLaPiece,
  critereJuste,
  dansLaZone,
  desaccords,
  irrattrapable,
  libelleCritere,
  nomForme,
  nomParfum,
  noter,
  pieceAJeter,
  repartie,
  repereDe,
  teintesDe,
  zoneDuPoste,
} from '@tartotom/engine';

/**
 * Le fil de couleur qui relie une carte à son moule.
 *
 * Quatre teintes prises **hors des bandes de parfum** : le jeu demande déjà de
 * distinguer huit parfums à la teinte, et une cinquième famille de couleur qui
 * les recouperait ferait exactement le contraire de ce qu'on cherche. Ce sont
 * les quatre couleurs de la faïence, du tablier et du carrelage.
 *
 * Le fil est attribué par `piece.id`, pas par le rang dans la file : il doit
 * rester le même tant que le moule est sur le tapis, sinon les fils changent
 * de couleur sous l'œil à chaque livraison. Aucun palier ne met plus de trois
 * moules à la fois, et il y a quatre fils.
 */
export const FILS = ['#3c6e8f', '#b0563a', '#5d7f4e', '#7a5a8c'] as const;

/** Combien de cartes au plus. Au-delà, on ne les lit plus. */
export const CARTES_MAX = 3;

export interface LigneCritere {
  critere: Critere;
  /** Le libellé du poste : « Forme », « Étages », « Glaçage », « Décor ». */
  poste: string;
  /** Ce que le client veut, en toutes lettres : « cœur », « 2 étages chocolat ». */
  texte: string;
  etat: 'attente' | 'juste' | 'faux';
}

export interface CarteVue {
  pieceId: number;
  nom: string;
  /** La graine du visage. Le canvas s'en sert, la carte aussi. */
  visage: number;
  couleur: string;
  commande: Gateau;
  /** Ce que le moule porte en ce moment, pour le verdict de livraison. */
  enCours: Gateau;
  lignes: LigneCritere[];
  /** De 1 (il vient d'entrer) à 0 (il arrive au comptoir). */
  patience: number;
  /** La position du moule sur le tapis : sert à tracer le fil. */
  avancement: number;
  /** Vrai quand ce gâteau est déjà perdu et que la poubelle est une bonne idée. */
  compromis: boolean;
}

/** Ce que la carte écrit pour un critère. Jamais un identifiant d'énumération. */
export function phraseDuCritere(critere: Critere, voulu: Gateau): string {
  switch (critere) {
    case 'forme':
      return nomForme(voulu.forme);
    case 'etages': {
      const n = voulu.couches.length;
      const parfums = [...new Set(voulu.couches)].map(nomParfum);
      if (n === 0) return 'moule vide';
      if (parfums.length === 1) return `${n} étage${n > 1 ? 's' : ''} ${parfums[0]}`;
      return `${n} étages ${voulu.couches.map(nomParfum).join(', ')}`;
    }
    case 'glacage':
      return voulu.glacage === 'aucun' ? 'sans glaçage' : `glaçage ${nomParfum(voulu.glacage)}`;
    case 'decor':
      return voulu.decors.length === 0
        ? 'sans décor'
        : voulu.decors.map((d) => DECOR_COURT[d]).join(' + ');
  }
}

/** Le fil d'un moule, stable tant qu'il est sur le tapis. */
export function filDe(pieceId: number): string {
  return FILS[pieceId % FILS.length] as string;
}

function carteDe(piece: Piece): CarteVue {
  const cases = bilanDeLaPiece(piece);
  return {
    pieceId: piece.id,
    nom: piece.commande.client.nom,
    visage: piece.commande.client.graine,
    couleur: filDe(piece.id),
    commande: piece.commande.gateau,
    enCours: piece.gateau,
    lignes: cases.map((c) => ({
      critere: c.critere,
      poste: LIBELLE_CRITERE[c.critere],
      texte: phraseDuCritere(c.critere, piece.commande.gateau),
      etat: c.etat,
    })),
    patience: Math.max(0, Math.min(1, 1 - piece.x)),
    avancement: piece.x,
    compromis: irrattrapable(piece),
  };
}

/** La file : une carte par moule, le plus avancé en tête, trois au plus. */
function fileDe(partie: Partie): CarteVue[] {
  return [...partie.chaine.pieces]
    .sort((a, b) => b.x - a.x)
    .slice(0, CARTES_MAX)
    .map(carteDe);
}

/* ------------------------------------------------------------------ */
/* Le pupitre                                                          */
/* ------------------------------------------------------------------ */

export interface BoutonVue {
  /** L'identifiant de la valeur : un parfum, une forme, un décor, ou 'defourner'. */
  cle: string;
  libelle: string;
  /** Une molette est toujours vivante ; une action ne l'est qu'avec un moule sous la main. */
  vivant: boolean;
  /** Vrai pour la valeur que la molette porte, ou le décor déjà posé. */
  actif: boolean;
  couleur: string;
  /** Le signe du parfum, pour qui ne distingue pas les couleurs. */
  motif: string | null;
}

export interface GroupeVue {
  poste: Poste;
  titre: string;
  genre: 'reglage' | 'action';
  /** Ce que la molette porte, en toutes lettres. `null` pour une action. */
  valeur: string | null;
  /** Secondes avant que le poste ne se ferme pour son moule. `null` si rien à faire. */
  echeance: number | null;
  urgent: boolean;
  /**
   * Le moule que ce poste vise, s'il y en a un. L'écran s'en sert pour
   * n'avertir qu'une fois par moule et par poste : une alerte qui se répète à
   * chaque image n'avertit plus de rien.
   */
  cibleId: number | null;
  /** Ce que ce poste dit encore de son moule : « 1/2 · chocolat », « à défourner ». */
  etat: string;
  /** La valeur affichée et celle que le moule qui approche demande. */
  remede: { affiche: string; voulu: string } | null;
  boutons: BoutonVue[];
}

export interface OngletVue {
  poste: Poste;
  court: string;
  urgent: boolean;
}

/** En dessous, la barre du groupe passe au rouge et le son d'alerte part. */
export const URGENT = 1.5;

/** Ce que le groupe dit de son moule, à droite de son nom. */
function etatDuGroupe(poste: Poste, cible: Piece | undefined): string {
  if (!cible) return '—';
  switch (poste) {
    case 'pate': {
      const voulu = cible.commande.gateau.couches.length;
      const fait = cible.gateau.couches.length;
      const suivant = cible.commande.gateau.couches[fait];
      return suivant ? `${fait}/${voulu} · ${nomParfum(suivant)}` : `${fait}/${voulu}`;
    }
    case 'four':
      return cible.defourneA === null ? 'à défourner' : 'sorti';
    case 'decor': {
      const voulus = cible.commande.gateau.decors;
      const enTrop = cible.gateau.decors.filter((d) => !voulus.includes(d));
      if (enTrop.length > 0) return `${enTrop.length} en trop`;
      const manquent = voulus.filter((d) => !cible.gateau.decors.includes(d));
      return manquent.length === 0 ? 'complet' : `${manquent.length} à poser`;
    }
    default:
      return '—';
  }
}

/** Ce poste a-t-il encore quelque chose à donner à ce moule ? */
function reclamePour(piece: Piece, poste: Poste): boolean {
  switch (poste) {
    case 'pate':
      return piece.gateau.couches.length < piece.commande.gateau.couches.length;
    case 'four':
      return piece.defourneA === null;
    case 'decor': {
      const voulus = piece.commande.gateau.decors;
      const poses = piece.gateau.decors;
      return voulus.some((d) => !poses.includes(d)) || poses.some((d) => !voulus.includes(d));
    }
    default:
      return false;
  }
}

/** Le moule qu'un appui sur ce poste servirait : le plus avancé qui réclame encore. */
export function cibleDuPoste(partie: Partie, poste: Poste): Piece | undefined {
  let trouvee: Piece | undefined;
  for (const piece of partie.chaine.pieces) {
    if (piece.passes.includes(poste)) continue;
    if (!dansLaZone(poste, piece.x)) continue;
    if (!reclamePour(piece, poste)) continue;
    if (!trouvee || piece.x > trouvee.x) trouvee = piece;
  }
  return trouvee;
}

/**
 * Combien de secondes il reste avant que ce poste ne se ferme.
 *
 * En **secondes**, et non en fraction de tapis. C'est la seule unité que le
 * joueur comprenne sans conversion, et c'est celle qu'un test peut affirmer :
 * « le bouton chocolat porte l'échéance 1,4 s » se lit ; « la marge vaut
 * 0,38 » ne se lit pas.
 */
export function echeanceDuPoste(partie: Partie, poste: Poste): number | null {
  const cible = cibleDuPoste(partie, poste);
  if (!cible) return null;
  const z = zoneDuPoste(poste);
  const reste = z.fin - cible.x;
  return Math.max(0, reste * partie.chaine.palier.traversee);
}

/** Ce que la molette porte, en toutes lettres. */
function valeurDeLaMolette(partie: Partie, poste: Poste): string | null {
  const r = partie.chaine.reglages;
  switch (poste) {
    case 'moule':
      return nomForme(r.moule);
    case 'glacage':
      return r.glacage === 'aucun' ? 'sans' : nomParfum(r.glacage);
    default:
      return null;
  }
}

/** Les boutons d'un poste : les valeurs du catalogue du palier, dans son ordre. */
function boutonsDuPoste(
  partie: Partie,
  poste: Poste,
  cible: Piece | undefined,
  motifs: boolean,
): BoutonVue[] {
  const p = partie.chaine.palier;
  const r = partie.chaine.reglages;
  switch (poste) {
    case 'moule':
      return p.formes.map((forme) => ({
        cle: forme,
        libelle: nomForme(forme),
        vivant: true,
        actif: r.moule === forme,
        couleur: MAISON.vitrine,
        motif: null,
      }));
    case 'pate':
      return p.parfums.map((parfum) => ({
        cle: parfum,
        libelle: nomParfum(parfum),
        vivant: cible !== undefined,
        actif: false,
        couleur: teintesDe(parfum).mie,
        motif: motifs ? MOTIF_PARFUM[parfum] : null,
      }));
    case 'four':
      return [
        {
          cle: 'defourner',
          libelle: 'Défourner',
          vivant: cible !== undefined,
          actif: false,
          couleur: MAISON.laiton,
          motif: null,
        },
      ];
    case 'glacage':
      return p.glacages.map((glacage) => ({
        cle: glacage,
        libelle: glacage === 'aucun' ? 'sans' : nomParfum(glacage),
        vivant: true,
        actif: r.glacage === glacage,
        couleur: glacage === 'aucun' ? MAISON.vitrineSombre : teintesDe(glacage).glacage,
        motif: motifs && glacage !== 'aucun' ? MOTIF_PARFUM[glacage] : null,
      }));
    case 'decor':
      return p.decors.map((decor) => ({
        cle: decor,
        libelle: DECOR_COURT[decor],
        vivant: cible !== undefined,
        actif: cible?.gateau.decors.includes(decor) ?? false,
        couleur: DECOR_TEINTES[decor],
        motif: null,
      }));
  }
}

function groupeDe(partie: Partie, poste: Poste, motifs: boolean): GroupeVue {
  const repere = repereDe(poste);
  const cible = cibleDuPoste(partie, poste);
  const echeance = echeanceDuPoste(partie, poste);
  const desaccord = desaccords(partie.chaine).find((d) => d.poste === poste);
  return {
    poste,
    titre: repere.titre,
    genre: repere.genre,
    valeur: valeurDeLaMolette(partie, poste),
    echeance,
    urgent: echeance !== null && echeance < URGENT,
    cibleId: cible?.id ?? null,
    etat: etatDuGroupe(poste, cible),
    remede: desaccord ? { affiche: desaccord.affiche, voulu: desaccord.voulu } : null,
    boutons: boutonsDuPoste(partie, poste, cible, motifs),
  };
}

/** Les postes ouverts, dans l'ordre du tapis. */
function postesOuverts(partie: Partie): Poste[] {
  const ouverts = new Set(partie.chaine.palier.postes);
  return POSTES.filter((poste) => ouverts.has(poste));
}

/**
 * Le groupe que la machine conseille, et un seul.
 *
 * Celui dont l'échéance est la plus courte parmi ceux qui en ont une ; à
 * égalité, l'ordre du tapis tranche. Si aucun n'en a, c'est la molette en
 * désaccord ; si aucune ne l'est, le moule.
 */
function conseilDe(groupes: readonly GroupeVue[]): Poste {
  let choisi: GroupeVue | undefined;
  for (const g of groupes) {
    if (g.echeance === null) continue;
    if (!choisi || g.echeance < (choisi.echeance as number)) choisi = g;
  }
  if (choisi) return choisi.poste;
  const fautive = groupes.find((g) => g.remede !== null);
  return fautive ? fautive.poste : 'moule';
}

/* ------------------------------------------------------------------ */
/* Le verdict de livraison                                             */
/* ------------------------------------------------------------------ */

export interface LigneVerdict {
  critere: Critere | 'cuisson';
  juste: boolean;
  /** « glaçage : sans glaçage, il voulait fraise », ou « forme : cœur ». */
  texte: string;
}

export interface VerdictVue {
  /** Le moule qui vient de sortir : la file s'en sert pour faire partir sa carte. */
  pieceId: number;
  nom: string;
  visage: number;
  commande: Gateau;
  livre: Gateau;
  lignes: LigneVerdict[];
  parfait: boolean;
  /** Le client repart fâché : la porte claque, une bougie s'éteint. */
  fache: boolean;
  etoiles: number;
  points: number;
  /** Ce que le client dit en repartant, écrit à la main dans `clientele.ts`. */
  phrase: string;
  /** De 0 à 1 : l'âge du verdict, pour qu'il s'efface au bout de deux secondes. */
  age: number;
}

/**
 * La cuisson ratée, en un mot que le client dirait. `nomCuisson` du moteur
 * écrit « trop cuit » pour le carnet ; au comptoir, on dit « brûlé ».
 */
const CUISSON_RATEE: Record<Exclude<Cuisson, 'dore'>, string> = {
  cru: 'cru',
  pale: 'à peine cuit',
  brule: 'brûlé',
};

/**
 * Correction du P1 « le verdict ne dit jamais ce qui a raté » : `noter()` a
 * le détail depuis toujours, il n'était jamais montré. Les lignes se
 * recalculent depuis la pièce plutôt que d'être lues dans le bulletin, pour
 * que la vue reste juste même sur une livraison fabriquée à la main.
 */
function verdictDe(livraison: Livraison, age: number): VerdictVue {
  const { piece } = livraison;
  const commande = piece.commande.gateau;
  const livre = piece.gateau;
  const bulletin: Bulletin =
    (livraison.bulletin as Bulletin | undefined) ?? noter(piece.commande, livre);

  const lignes: LigneVerdict[] = piece.commande.criteres.map((critere) => {
    const juste = critereJuste(critere, commande, livre);
    const nom = LIBELLE_CRITERE[critere].toLowerCase();
    const attendu = libelleCritere(critere, commande);
    return {
      critere,
      juste,
      texte: juste
        ? `${nom} : ${attendu}`
        : `${nom} : ${libelleCritere(critere, livre)}, il voulait ${attendu}`,
    };
  });
  // La ligne de cuisson n'apparaît que si elle n'est pas dorée : personne ne
  // commande un gâteau brûlé, donc il n'y a rien à cocher quand il est bon.
  if (livre.cuisson !== 'dore') {
    lignes.push({ critere: 'cuisson', juste: false, texte: `cuisson : ${CUISSON_RATEE[livre.cuisson]}` });
  }

  return {
    pieceId: piece.id,
    nom: piece.commande.client.nom,
    visage: piece.commande.client.graine,
    commande,
    livre,
    lignes,
    parfait: lignes.every((l) => l.juste) && livre.cuisson === 'dore',
    fache: bulletin.fache,
    etoiles: bulletin.etoiles,
    points: bulletin.points,
    phrase: repartie(piece.commande.client, bulletin.etoiles, piece.id),
    age: Math.max(0, Math.min(1, age)),
  };
}

/** Le gâteau que la poubelle prendrait, et s'il vaut la peine d'être jeté. */
function aJeterDe(partie: Partie): Vue['aJeter'] {
  const piece = pieceAJeter(partie.chaine);
  if (!piece) return null;
  return { pieceId: piece.id, nom: piece.commande.client.nom, compromis: irrattrapable(piece) };
}

export interface EtatVue {
  partie: Partie;
  /** Les gâteaux parfaits déjà servis, dans l'ordre. */
  vitrine: Gateau[];
  verdict: { livraison: Livraison; age: number } | null;
  /** Vrai sous 720 px : un seul groupe de pupitre à la fois. */
  etroit: boolean;
  /** Écrire le signe de chaque parfum sur les pastilles et les gâteaux. */
  motifs?: boolean;
}

export interface Vue {
  file: CarteVue[];
  /** Les groupes rendus : tous les postes ouverts, ou un seul en mode étroit. */
  pupitre: GroupeVue[];
  /** Tous les groupes, toujours : ce qu'un onglet forcé va chercher en mode étroit. */
  groupes: GroupeVue[];
  etroit: boolean;
  /** Un onglet par poste ouvert, toujours : la machine conseille, elle n'impose pas. */
  onglets: OngletVue[];
  conseille: Poste;
  verdict: VerdictVue | null;
  vitrine: Gateau[];
  /** Ce que le bouton de poubelle vise, ou `null`. */
  aJeter: { pieceId: number; nom: string; compromis: boolean } | null;
  /** Vrai quand un moule non défourné est dans la zone dorée : le four compte, l'écran le sait. */
  auFour: boolean;
}

/** Un moule non défourné est-il dans la bande dorée ? */
export function auFourDe(partie: Partie): boolean {
  return partie.chaine.pieces.some((p) => {
    if (p.defourneA !== null || !dansLaZone('four', p.x)) return false;
    const t = avancementDansLaZone('four', p.x);
    return t >= ZONE_DOREE.debut && t <= ZONE_DOREE.fin;
  });
}

export function vue(etat: EtatVue): Vue {
  const { partie } = etat;
  const motifs = etat.motifs ?? false;
  const groupes = postesOuverts(partie).map((poste) => groupeDe(partie, poste, motifs));
  const conseille = conseilDe(groupes);
  return {
    file: fileDe(partie),
    pupitre: etat.etroit ? groupes.filter((g) => g.poste === conseille) : groupes,
    groupes,
    etroit: etat.etroit,
    onglets: groupes.map((g) => ({ poste: g.poste, court: repereDe(g.poste).court, urgent: g.urgent })),
    conseille,
    verdict: etat.verdict ? verdictDe(etat.verdict.livraison, etat.verdict.age) : null,
    vitrine: etat.vitrine,
    aJeter: aJeterDe(partie),
    auFour: auFourDe(partie),
  };
}

/* ------------------------------------------------------------------ */
/* La signature                                                        */
/* ------------------------------------------------------------------ */

/**
 * Ce qui, en changeant, justifie de refaire le DOM.
 *
 * La vue est recalculée à chaque image ; React ne l'est que lorsque cette
 * signature change. Elle est **calculée sur la vue**, pas sur l'état : c'est ce
 * qui la rend honnête par construction — tout ce que l'écran affiche en vient,
 * donc rien de ce que l'écran affiche ne peut changer sans qu'elle change.
 * (v1 signait l'état, oubliait les occupations, et le jeu était injouable avec
 * un moteur parfait.)
 *
 * L'échéance est arrondie au quart de seconde : une jauge qui avance par
 * quarts se lit, et cela coûte quatre rendus par seconde au lieu de soixante.
 */
export function signatureDeLaVue(v: Vue): string {
  const file = v.file
    .map(
      (c) =>
        `${c.pieceId}:${c.lignes.map((l) => l.etat[0]).join('')}:${c.compromis ? 1 : 0}:${Math.round(c.patience * 20)}`,
    )
    .join(';');
  const groupes = v.groupes
    .map(
      (g) =>
        `${g.poste}:${g.boutons.map((b) => (b.vivant ? 'v' : '-') + (b.actif ? 'a' : '-')).join('')}:${
          g.echeance === null ? '-' : Math.round(g.echeance * 4)
        }:${g.urgent ? 'u' : '-'}:${g.valeur ?? ''}:${g.etat}:${g.remede ? g.remede.voulu : ''}`,
    )
    .join(';');
  const verdict = v.verdict ? `${v.verdict.nom}:${Math.round(v.verdict.age * 10)}` : '';
  return [
    file,
    groupes,
    v.conseille,
    v.etroit ? 'e' : '-',
    verdict,
    v.vitrine.length,
    v.aJeter ? `${v.aJeter.pieceId}:${v.aJeter.compromis ? 1 : 0}` : '',
    v.auFour ? 'four' : '-',
  ].join('|');
}
