/**
 * La répétition : trente secondes qui remplacent 1 122 mots d'aide.
 *
 * Tapis à l'arrêt, un client, une flèche qui désigne le bouton à presser, et
 * qui recommence quand on se trompe. Obligatoire la première fois, un bouton
 * ensuite.
 *
 * **Le scénario est une donnée, pas du code d'écran.** Cinq étapes, chacune
 * avec sa consigne, le geste attendu et l'état de tapis dans lequel la poser.
 * C'est ce qui le rend testable sans navigateur — « l'étape 3 désigne un
 * bouton qui existe vraiment dans la vue de son état » est une assertion — et
 * modifiable sans toucher au composant.
 *
 * Les états sont **fabriqués par le moteur**, jamais écrits à la main : les
 * commandes viennent de la file d'un vrai service, avec de vrais clients et de
 * vrais visages. Ce que la répétition se permet, c'est de **poser les moules
 * où elle veut** sur le tapis et d'imposer la forme demandée, parce qu'un
 * scénario dont on ne choisit pas la situation n'enseigne rien : l'étape 4 a
 * besoin de deux moules qui veulent des choses différentes, et l'attendre du
 * hasard reviendrait à espérer la leçon.
 */

import type { Commande, Forme, Gateau, Parfum, Partie, Piece, Poste } from '@tartotom/engine';
import {
  ZONE_DOREE,
  canoniser,
  gateauNu,
  nouvellePartie,
  repereDe,
  verser,
  zoneDuPoste,
} from '@tartotom/engine';

/**
 * Une étape du scénario.
 *
 * `etat()` rend un état neuf à chaque appel : une étape qu'on recommence doit
 * repartir de la même situation, et pas de celle qu'on vient d'abîmer.
 */
export interface Etape {
  /** Le titre court, pour les tests et pour le fil de la répétition. */
  titre: string;
  /** La phrase qu'on lit, et elle tient en une phrase. */
  consigne: string;
  /** Ce qu'on apprend, dit après le geste. */
  apres: string;
  /** Combien de secondes on y passe, en visant le geste du premier coup. */
  secondes: number;
  /** Le poste concerné. `null` à la dernière, qui n'en désigne aucun. */
  poste: Poste | null;
  /** La clé du bouton que la flèche désigne. `null` = aucune flèche. */
  cle: string | null;
  /** Le tapis avance-t-il ? Il ne bouge qu'à la cinquième. */
  tapisAvance: boolean;
  /** La situation de départ, neuve à chaque appel. */
  etat: () => Partie;
  /** Le geste attendu a-t-il été fait ? */
  reussi: (partie: Partie) => boolean;
  /** Un état où l'étape est réussie. Sert aux tests, et à personne d'autre. */
  exemple: () => Partie;
}

/**
 * La graine du scénario.
 *
 * Fixe, évidemment : deux joueurs qui font leur répétition doivent voir la
 * même chose, et une capture d'écran doit rester valable d'un jour à l'autre.
 */
const GRAINE = 611;

/** Le centre de la fenêtre d'un poste : là où le moule attend, bien visible. */
function milieuDe(poste: Poste): number {
  const z = zoneDuPoste(poste);
  return (z.debut + z.fin) / 2;
}

/**
 * Le point du tapis où l'aiguille du four est au milieu du doré.
 *
 * `ZONE_DOREE` ne se lit pas sur le tapis : c'est une fraction de la traversée
 * de la **zone du four**, et c'est ce que `defourner` mesure. Poser le moule à
 * `x = 0,65` le mettrait au pâle, la troisième étape se solderait par un
 * gâteau cru et la consigne se répéterait sans que rien ne dise pourquoi.
 */
function milieuDuDore(): number {
  const z = zoneDuPoste('four');
  const avancement = (ZONE_DOREE.debut + ZONE_DOREE.fin) / 2;
  return z.debut + avancement * (z.fin - z.debut);
}

interface Place {
  /** Où le moule est posé sur le tapis. */
  x: number;
  /** Ce que le client veut, imposé au scénario. */
  veut: Partial<Gateau>;
  /** Ce que le moule porte déjà. */
  porte?: Partial<Gateau>;
  /** Les postes déjà franchis. */
  passes?: Poste[];
}

/**
 * Une situation de tapis : le service 1, avec les moules posés où l'on veut.
 *
 * Le service 1 n'ouvre que trois postes — moule, pâte, four — et c'est
 * exactement ce que la répétition enseigne. Y ajouter le glaçage et le décor
 * ferait apprendre cinq postes à quelqu'un qui n'en verra que trois dans sa
 * première partie.
 */
function scene(places: readonly Place[], reglages?: { moule?: Forme }): Partie {
  const base = nouvellePartie('service', GRAINE, { numeroService: 1 });
  const file = base.chaine.file;
  const pieces: Piece[] = places.map((place, i) => {
    const commande = file[i] as Commande;
    return {
      id: commande.id,
      commande: { ...commande, gateau: canoniser({ ...commande.gateau, ...place.veut }) },
      gateau: canoniser({ ...gateauNu(place.veut.forme ?? 'rond'), ...place.porte }),
      x: place.x,
      passes: place.passes ?? [],
      defourneA: null,
    };
  });
  return {
    ...base,
    chaine: {
      ...base.chaine,
      pieces,
      file: file.slice(places.length),
      reglages: {
        ...base.chaine.reglages,
        ...(reglages?.moule ? { moule: reglages.moule } : {}),
      },
    },
  };
}

/** Le premier moule de la scène, celui dont on parle. */
function premier(partie: Partie): Piece | undefined {
  return partie.chaine.pieces[0];
}

/* ------------------------------------------------------------------ */
/* Les cinq étapes                                                     */
/* ------------------------------------------------------------------ */

const MOULE_VOULU: Forme = 'coeur';
const PARFUM_VOULU: Parfum = 'chocolat';

/** L'étape 1 : le moule attend dans sa fenêtre, et le client veut un cœur. */
function etatMoule(): Partie {
  return scene([{ x: milieuDe('moule'), veut: { forme: MOULE_VOULU, couches: ['chocolat', 'chocolat'] } }], {
    moule: 'rond',
  });
}

/** L'étape 2 : le moule est sous le bec à pâte, vide, et il veut deux étages. */
function etatPate(): Partie {
  return scene([
    {
      x: milieuDe('pate'),
      veut: { forme: MOULE_VOULU, couches: [PARFUM_VOULU, PARFUM_VOULU] },
      porte: { forme: MOULE_VOULU },
      passes: ['moule'],
    },
  ]);
}

/** L'étape 3 : le moule est au four, au beau milieu du doré. */
function etatFour(): Partie {
  return scene([
    {
      x: milieuDuDore(),
      veut: { forme: MOULE_VOULU, couches: [PARFUM_VOULU, PARFUM_VOULU] },
      porte: { forme: MOULE_VOULU, couches: [PARFUM_VOULU, PARFUM_VOULU] },
      passes: ['moule', 'pate'],
    },
  ]);
}

/**
 * L'étape 4 : deux moules, l'un veut un rond, l'autre un cœur.
 *
 * C'est l'étape qui compte. Le premier moule, celui qui arrive d'abord au
 * poste, veut un **rond** ; la molette est sur cœur pour le second. Régler
 * pour celui qui arrive d'abord est le geste juste, et découvrir qu'il faudra
 * la retourner ensuite est toute la leçon.
 */
function etatRegle(): Partie {
  return scene(
    [
      { x: milieuDe('moule'), veut: { forme: 'rond', couches: ['vanille'] } },
      { x: 0.02, veut: { forme: 'coeur', couches: ['vanille'] } },
    ],
    { moule: 'coeur' },
  );
}

/** L'étape 5 : le tapis repart pour de bon, un moule tout neuf, sans consigne. */
function etatService(): Partie {
  return nouvellePartie('service', GRAINE, { numeroService: 1 });
}

export const ETAPES: readonly Etape[] = [
  {
    titre: 'Le moule',
    consigne: 'Il veut un cœur. Tournez la molette du moule avant qu’il ne sorte du distributeur.',
    apres: 'La molette ne fabrique rien : elle attend. Le moule emporte ce qu’elle porte au moment où il passe.',
    secondes: 7,
    poste: 'moule',
    cle: MOULE_VOULU,
    tapisAvance: false,
    etat: etatMoule,
    reussi: (p) => p.chaine.reglages.moule === MOULE_VOULU,
    exemple: () => {
      const p = etatMoule();
      return { ...p, chaine: { ...p.chaine, reglages: { ...p.chaine.reglages, moule: MOULE_VOULU } } };
    },
  },
  {
    titre: 'La pâte',
    consigne: 'Un appui, un étage. Il en veut deux, au chocolat.',
    apres: 'Le bec à pâte ne se pré-règle pas : il faut être là quand le moule passe dessous.',
    secondes: 8,
    poste: 'pate',
    cle: PARFUM_VOULU,
    tapisAvance: false,
    etat: etatPate,
    reussi: (p) => {
      const couches = premier(p)?.gateau.couches ?? [];
      return couches.length > 0 && couches.every((c) => c === PARFUM_VOULU);
    },
    exemple: () => {
      const p = etatPate();
      return { ...p, chaine: verser(p.chaine, PARFUM_VOULU) };
    },
  },
  {
    titre: 'Le four',
    consigne: 'Défournez quand l’aiguille est dans le doré. Ni avant, ni après.',
    apres: 'Personne ne commande un gâteau brûlé : la cuisson ne se lit pas sur la carte, elle se voit.',
    secondes: 7,
    poste: 'four',
    cle: 'defourner',
    tapisAvance: false,
    etat: etatFour,
    reussi: (p) => premier(p)?.defourneA !== null && premier(p)?.gateau.cuisson === 'dore',
    exemple: () => {
      const p = etatFour();
      const piece = premier(p) as Piece;
      return {
        ...p,
        chaine: {
          ...p.chaine,
          pieces: [{ ...piece, defourneA: 0.5, gateau: { ...piece.gateau, cuisson: 'dore' } }],
        },
      };
    },
  },
  {
    titre: 'La règle',
    consigne: 'Deux moules, deux formes. La molette appartient à la machine : réglez-la pour celui qui arrive d’abord.',
    apres: 'Vous n’avez pas donné sa forme à ce gâteau-là : vous avez réglé le poste. Il faudra la retourner pour le suivant.',
    secondes: 9,
    poste: 'moule',
    cle: 'rond',
    tapisAvance: false,
    etat: etatRegle,
    reussi: (p) => p.chaine.reglages.moule === 'rond',
    exemple: () => {
      const p = etatRegle();
      return { ...p, chaine: { ...p.chaine, reglages: { ...p.chaine.reglages, moule: 'rond' } } };
    },
  },
  {
    titre: 'Le service',
    consigne: 'À vous. Un gâteau complet, à vitesse réelle, et personne ne vous dira quoi faire.',
    apres: 'Vous savez jouer.',
    secondes: 4,
    poste: null,
    cle: null,
    tapisAvance: true,
    etat: etatService,
    reussi: (p) => p.livrees > 0,
    exemple: etatService,
  },
];

/* ------------------------------------------------------------------ */
/* L'avancement                                                        */
/* ------------------------------------------------------------------ */

export interface EtatRepetition {
  /** L'index de l'étape en cours, de 0 à 4. */
  etape: number;
  /** Le numéro de l'essai en cours sur cette étape. Commence à 1. */
  essais: number;
  /** Vrai quand la cinquième est passée. */
  termine: boolean;
}

export function demarrer(): EtatRepetition {
  return { etape: 0, essais: 1, termine: false };
}

/**
 * Juge l'état du jeu après un geste.
 *
 * Le geste juste fait passer à l'étape suivante ; tout autre **recommence la
 * même**, en comptant un essai de plus. On ne saute jamais une étape ratée :
 * une répétition qui avance quand on se trompe n'apprend rien et fait croire
 * qu'on a appris, ce qui est pire.
 */
export function avancerRepetition(etat: EtatRepetition, partie: Partie): EtatRepetition {
  if (etat.termine) return etat;
  const etape = ETAPES[etat.etape];
  if (!etape) return etat;
  if (!etape.reussi(partie)) return { ...etat, essais: etat.essais + 1 };
  const suivante = etat.etape + 1;
  if (suivante >= ETAPES.length) return { etape: etat.etape, essais: 1, termine: true };
  return { etape: suivante, essais: 1, termine: false };
}

export function finie(etat: EtatRepetition): boolean {
  return etat.termine;
}

/** Le libellé du poste désigné, pour l'annonce aux lecteurs d'écran. */
export function posteDesigne(etat: EtatRepetition): string | null {
  const etape = ETAPES[etat.etape];
  return etape?.poste ? repereDe(etape.poste).titre : null;
}
