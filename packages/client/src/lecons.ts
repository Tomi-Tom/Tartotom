/**
 * Ce qu'on apprend en jouant, et pas dans un écran d'aide.
 *
 * Le jeu tient à une règle contre-intuitive — un réglage appartient à la
 * machine, pas au gâteau — et personne ne la lit dans un menu. Elle s'explique
 * **au moment exact où elle se joue** : la bulle apparaît quand la situation
 * existe, disparaît quand le geste est fait, et ne revient jamais.
 *
 * Chaque leçon a une condition et un geste qui la clôt. Une leçon qu'on ne peut
 * pas clore par une action serait un panneau ; ici, on ferme une bulle en
 * faisant ce qu'elle dit.
 */

import type { Chaine, Partie } from '@tartopom/engine';
import { ETAGES_MAX, dansLaZone, pieceAuPoste, repereDe } from '@tartopom/engine';
import { SEUIL_POUBELLE } from '@tartopom/engine';

export interface Lecon {
  cle: string;
  titre: string;
  texte: string;
  /** Le service au-delà duquel on cesse de l'expliquer. */
  jusquAuService: number;
  /** La situation est-elle là ? */
  apropos: (partie: Partie) => boolean;
  /** Le joueur vient-il de faire ce qu'elle demandait ? */
  close: (partie: Partie) => boolean;
}

function tapisVide(chaine: Chaine): boolean {
  return chaine.pieces.length === 0;
}

export const LECONS: readonly Lecon[] = [
  {
    cle: 'moule',
    titre: 'Le moule d’abord',
    texte:
      'La carte du prochain client est en haut à gauche. Réglez le moule sur sa forme **avant** que le tapis ne l’emporte : une fois entré, il ne changera plus.',
    jusquAuService: 2,
    apropos: (p) => tapisVide(p.chaine) && p.livrees === 0,
    close: (p) => !tapisVide(p.chaine),
  },
  {
    cle: 'pate',
    titre: 'Un appui, un étage',
    texte:
      'Le bec à pâte ne se pré-règle pas : il faut être là. Chaque appui verse un étage du parfum choisi, du bas vers le haut.',
    jusquAuService: 2,
    apropos: (p) =>
      pieceAuPoste(p.chaine, 'pate', (x) => x.gateau.couches.length >= ETAGES_MAX) !== undefined,
    close: (p) => p.chaine.pieces.some((x) => x.gateau.couches.length > 0),
  },
  {
    cle: 'four',
    titre: 'La bande dorée est sur le tapis',
    texte:
      'Le four n’a pas de cadran. Regardez le tapis : pâle à gauche, doré au milieu, brûlé à droite. Défournez quand le gâteau est sur le doré.',
    jusquAuService: 2,
    apropos: (p) => pieceAuPoste(p.chaine, 'four', (x) => x.defourneA !== null) !== undefined,
    close: (p) => p.chaine.pieces.some((x) => x.defourneA !== null),
  },
  {
    cle: 'molette',
    titre: 'La molette est à la machine',
    texte:
      'Vous n’avez pas glacé ce gâteau-là : vous avez réglé le **poste**. Chaque moule qui passera devant emportera ce qui y est affiché à cet instant — d’où l’intérêt de regarder qui arrive derrière.',
    jusquAuService: 3,
    apropos: (p) =>
      p.chaine.palier.postes.includes('glacage') &&
      p.chaine.pieces.some((x) => !x.passes.includes('glacage') && x.x > 0.3),
    close: (p) => p.chaine.pieces.some((x) => x.passes.includes('glacage')),
  },
  {
    cle: 'poubelle',
    titre: 'Un gâteau raté peut se jeter',
    texte:
      'Passé le milieu du tapis, le bouton **Jeter** retire le gâteau : il coûte quarante points et une commande de plus, mais personne ne repart fâché. C’est ce qui rend la troisième étoile jouable.',
    jusquAuService: 4,
    apropos: (p) =>
      p.livrees >= 1 &&
      p.faches >= 1 &&
      p.chaine.pieces.some((x) => x.x >= SEUIL_POUBELLE),
    close: (p) => p.jetes > 0,
  },
  {
    cle: 'decor',
    titre: 'Les décors se posent et se retirent',
    texte:
      'Chaque appui pose ou enlève. La commande dit lesquels — et seulement ceux-là : un décor en trop est une faute autant qu’un décor manquant.',
    jusquAuService: 7,
    apropos: (p) =>
      p.chaine.palier.postes.includes('decor') && pieceAuPoste(p.chaine, 'decor') !== undefined,
    close: (p) => p.chaine.pieces.some((x) => x.gateau.decors.length > 0),
  },
];

/**
 * La leçon à montrer, s'il y en a une.
 *
 * Une seule à la fois, la première de la liste qui soit à propos et non encore
 * apprise. Deux bulles en même temps sur un jeu qui avance tout seul, et l'on
 * ne lit ni l'une ni l'autre.
 */
export function leconAMontrer(partie: Partie, apprises: readonly string[]): Lecon | null {
  if (partie.mode !== 'service') return null;
  for (const lecon of LECONS) {
    if (apprises.includes(lecon.cle)) continue;
    if (partie.numeroPalier > lecon.jusquAuService) continue;
    if (lecon.apropos(partie)) return lecon;
  }
  return null;
}

/** Le poste que la leçon désigne, pour souligner la bonne plaque du tapis. */
export function posteDeLaLecon(cle: string): string | null {
  switch (cle) {
    case 'moule':
      return 'moule';
    case 'pate':
      return 'pate';
    case 'four':
      return 'four';
    case 'molette':
      return 'glacage';
    case 'decor':
      return 'decor';
    default:
      return null;
  }
}

/** Vrai quand la pièce est dans la zone du poste que la leçon désigne. */
export function leconEnPlace(chaine: Chaine, cle: string): boolean {
  const poste = posteDeLaLecon(cle);
  if (!poste) return false;
  const repere = repereDe(poste as never);
  return chaine.pieces.some((p) => dansLaZone(repere.poste, p.x));
}
