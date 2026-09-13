/**
 * Les bruits de l'atelier.
 *
 * Chacun est décrit par ce qu'il imite, pas par ses réglages : « la louche qui
 * verse » est du bruit filtré qui s'ouvre puis se referme, « la sonnerie du
 * four » est une cloche à deux partiels. C'est ce qui permet de les régler à
 * l'oreille sans relire la moitié du fichier.
 *
 * Aucun ne dépasse une seconde. Un bruitage long dans un jeu où l'on appuie
 * trois fois par seconde devient une bouillie au bout de dix secondes.
 */

import type { Poste } from '@tartotom/engine';
import { bruitBlanc, bus, reveiller } from './moteur';

interface Note {
  /** Hauteur en hertz. */
  hz: number;
  /** Retard avant l'attaque, en secondes. */
  quand: number;
  duree: number;
  volume: number;
  forme?: OscillatorType;
}

function jouerNotes(notes: readonly Note[]): void {
  const ctx = reveiller();
  const sortie = bus();
  if (!ctx || !sortie) return;
  const t0 = ctx.currentTime;

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.forme ?? 'triangle';
    osc.frequency.setValueAtTime(note.hz, t0 + note.quand);
    gain.gain.setValueAtTime(0, t0 + note.quand);
    gain.gain.linearRampToValueAtTime(note.volume, t0 + note.quand + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.quand + note.duree);
    osc.connect(gain);
    gain.connect(sortie);
    osc.start(t0 + note.quand);
    osc.stop(t0 + note.quand + note.duree + 0.02);
  }
}

interface Souffle {
  quand: number;
  duree: number;
  volume: number;
  /** Fréquence de coupure au départ et à l'arrivée. */
  de: number;
  vers: number;
  q?: number;
}

function jouerSouffle(s: Souffle): void {
  const ctx = reveiller();
  const sortie = bus();
  if (!ctx || !sortie) return;
  const t0 = ctx.currentTime + s.quand;

  const source = ctx.createBufferSource();
  source.buffer = bruitBlanc(ctx);
  source.loop = true;

  const filtre = ctx.createBiquadFilter();
  filtre.type = 'bandpass';
  filtre.frequency.setValueAtTime(s.de, t0);
  filtre.frequency.exponentialRampToValueAtTime(Math.max(40, s.vers), t0 + s.duree);
  filtre.Q.value = s.q ?? 1.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(s.volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + s.duree);

  source.connect(filtre);
  filtre.connect(gain);
  gain.connect(sortie);
  source.start(t0);
  source.stop(t0 + s.duree + 0.05);
}

/** La molette qu'on tourne : un clic sec, rien de plus. */
export function clic(): void {
  jouerNotes([{ hz: 880, quand: 0, duree: 0.05, volume: 0.1, forme: 'square' }]);
  jouerSouffle({ quand: 0, duree: 0.05, volume: 0.05, de: 2600, vers: 1200 });
}

/** La louche : le bruit s'ouvre, puis se referme quand la pâte a fini de couler. */
export function verser(etage: number): void {
  jouerSouffle({ quand: 0, duree: 0.28, volume: 0.16, de: 500, vers: 180, q: 0.9 });
  jouerNotes([{ hz: 180 + etage * 45, quand: 0.02, duree: 0.22, volume: 0.14, forme: 'sine' }]);
}

/** La sonnerie du four : deux partiels, comme une vraie cloche. */
export function defourner(bon: boolean): void {
  const base = bon ? 1046 : 740;
  jouerNotes([
    { hz: base, quand: 0, duree: 0.55, volume: 0.16, forme: 'sine' },
    { hz: base * 2.76, quand: 0, duree: 0.32, volume: 0.06, forme: 'sine' },
    { hz: base * 1.5, quand: 0.02, duree: 0.4, volume: 0.05, forme: 'sine' },
  ]);
  jouerSouffle({ quand: 0, duree: 0.35, volume: 0.06, de: 900, vers: 300, q: 0.8 });
}

/** Un décor qu'on saupoudre. */
export function decorer(pose: boolean): void {
  jouerSouffle({ quand: 0, duree: 0.16, volume: 0.1, de: pose ? 3200 : 1600, vers: pose ? 5200 : 900, q: 2.2 });
  jouerNotes([{ hz: pose ? 1568 : 784, quand: 0, duree: 0.1, volume: 0.07, forme: 'sine' }]);
}

/** Le glaçage qui nappe. */
export function napper(): void {
  jouerSouffle({ quand: 0, duree: 0.34, volume: 0.12, de: 700, vers: 260, q: 1.1 });
}

/**
 * Le prélèvement : un moule vient d'emporter le réglage d'une molette.
 *
 * C'est l'instant où se joue toute la règle du jeu, et il était jusqu'ici
 * parfaitement muet — le gâteau changeait de couleur au passage d'un trait
 * invisible. Deux notes brèves : elles montent quand la valeur emportée est la
 * bonne, elles descendent d'un demi-ton quand elle est fausse. La quarte
 * descendante ne fait pas sursauter comme une alarme ; elle informe, et l'on
 * apprend à l'entendre en trois services.
 */
export function prelever(juste: boolean): void {
  jouerSouffle({ quand: 0, duree: 0.09, volume: 0.07, de: 1800, vers: 600, q: 1.6 });
  if (juste) {
    jouerNotes([
      { hz: 784, quand: 0, duree: 0.09, volume: 0.09, forme: 'triangle' },
      { hz: 1046, quand: 0.06, duree: 0.12, volume: 0.08, forme: 'triangle' },
    ]);
  } else {
    jouerNotes([
      { hz: 622, quand: 0, duree: 0.1, volume: 0.1, forme: 'triangle' },
      { hz: 466, quand: 0.07, duree: 0.16, volume: 0.09, forme: 'triangle' },
    ]);
  }
}

/** Le client repart content, ou pas du tout. */
export function livrer(etoiles: number, parfait: boolean): void {
  if (parfait) {
    // Un arpège majeur qui monte : c'est le seul son du jeu qui grimpe.
    jouerNotes([
      { hz: 523, quand: 0, duree: 0.16, volume: 0.13 },
      { hz: 659, quand: 0.08, duree: 0.16, volume: 0.13 },
      { hz: 784, quand: 0.16, duree: 0.18, volume: 0.13 },
      { hz: 1046, quand: 0.24, duree: 0.34, volume: 0.15 },
    ]);
    return;
  }
  if (etoiles >= 3) {
    jouerNotes([
      { hz: 523, quand: 0, duree: 0.14, volume: 0.11 },
      { hz: 698, quand: 0.09, duree: 0.22, volume: 0.11 },
    ]);
    return;
  }
  jouerNotes([
    { hz: 233, quand: 0, duree: 0.2, volume: 0.13, forme: 'sawtooth' },
    { hz: 196, quand: 0.11, duree: 0.3, volume: 0.13, forme: 'sawtooth' },
  ]);
}

/** Une vie perdue : un coup sourd, plus bas que tout le reste. */
export function perdreUneVie(): void {
  jouerNotes([
    { hz: 147, quand: 0, duree: 0.45, volume: 0.18, forme: 'sine' },
    { hz: 110, quand: 0.06, duree: 0.5, volume: 0.12, forme: 'sine' },
  ]);
  jouerSouffle({ quand: 0, duree: 0.4, volume: 0.09, de: 400, vers: 90, q: 0.7 });
}

/** Le palier suivant : une petite fanfare de trois notes. */
export function monterDePalier(): void {
  jouerNotes([
    { hz: 587, quand: 0, duree: 0.18, volume: 0.13 },
    { hz: 784, quand: 0.12, duree: 0.18, volume: 0.13 },
    { hz: 988, quand: 0.24, duree: 0.16, volume: 0.13 },
    { hz: 1175, quand: 0.34, duree: 0.42, volume: 0.16 },
  ]);
}

/** La fin de la partie : la même fanfare, retournée. */
export function finir(): void {
  jouerNotes([
    { hz: 659, quand: 0, duree: 0.24, volume: 0.13 },
    { hz: 523, quand: 0.18, duree: 0.24, volume: 0.13 },
    { hz: 415, quand: 0.36, duree: 0.28, volume: 0.13 },
    { hz: 311, quand: 0.54, duree: 0.7, volume: 0.14, forme: 'sine' },
  ]);
}

/** La poubelle : un couvercle de métal, sec et sans appel. */
export function jeter(): void {
  jouerSouffle({ quand: 0, duree: 0.22, volume: 0.14, de: 2400, vers: 380, q: 1.8 });
  jouerNotes([
    { hz: 320, quand: 0, duree: 0.14, volume: 0.1, forme: 'square' },
    { hz: 196, quand: 0.05, duree: 0.22, volume: 0.09, forme: 'triangle' },
  ]);
}

/**
 * La fin d'un service réussi : une note par étoile, qui monte.
 *
 * Le nombre d'étoiles s'entend donc avant qu'on ne le voie, et c'est
 * délibéré — trois notes, c'est déjà une petite victoire ; une seule, on sait
 * qu'il faudra revenir.
 */
export function reussite(etoiles: number): void {
  const echelle = [523, 659, 784, 1046];
  const notes: Note[] = [];
  for (let i = 0; i < Math.max(1, Math.min(3, etoiles)); i += 1) {
    notes.push({ hz: echelle[i] as number, quand: i * 0.22, duree: 0.3, volume: 0.14 });
  }
  if (etoiles >= 3) {
    notes.push({ hz: echelle[3] as number, quand: 0.66, duree: 0.6, volume: 0.16 });
  }
  jouerNotes(notes);
}

/** Le dernier quart d'heure du chrono : un tic par seconde. */
export function tic(urgent: boolean): void {
  jouerNotes([
    { hz: urgent ? 1400 : 1000, quand: 0, duree: 0.05, volume: urgent ? 0.11 : 0.07, forme: 'square' },
  ]);
}

/* ------------------------------------------------------------------ */
/* Les bruits des gestes signature (v2, ajouts seulement)              */
/* ------------------------------------------------------------------ */

/** La clochette de la porte : un client entre. Deux partiels, comme une vraie. */
export function clochette(): void {
  jouerNotes([
    { hz: 1320, quand: 0, duree: 0.38, volume: 0.09, forme: 'sine' },
    { hz: 1980, quand: 0.012, duree: 0.3, volume: 0.05, forme: 'sine' },
  ]);
}

/**
 * Le moule qui tombe sur le tapis : un « clac » d'acier — du bruit blanc
 * filtré à 2,4 kHz, soixante millisecondes, et un clic basse fréquence
 * dessous, sur le modèle exact de la sonnerie du four. Il part au moment où
 * le moule touche le tapis, au bout de sa chute.
 */
export function clac(): void {
  const chute = 0.17;
  jouerSouffle({ quand: chute, duree: 0.06, volume: 0.13, de: 2400, vers: 2200, q: 3.2 });
  jouerNotes([{ hz: 140, quand: chute, duree: 0.07, volume: 0.1, forme: 'square' }]);
}

/** Le gâteau posé sur l'étagère de la vitrine : un tintement de porcelaine. */
export function poser(): void {
  jouerNotes([
    { hz: 2640, quand: 0, duree: 0.16, volume: 0.06, forme: 'sine' },
    { hz: 3960, quand: 0.01, duree: 0.1, volume: 0.03, forme: 'sine' },
  ]);
  jouerSouffle({ quand: 0, duree: 0.04, volume: 0.04, de: 5200, vers: 3800, q: 2.5 });
}

/**
 * Le client fâché sort : la porte claque, et la clochette qui l'accompagne
 * sonne faux. Le claquement est un coup sourd de bruit filtré qui tombe de
 * 320 à 70 Hz, doublé d'un carré grave ; la clochette reprend les partiels
 * de `clochette()` mais désaccordés d'une seconde mineure — c'est la même
 * porte, et on l'entend mal claquer.
 */
export function porteQuiClaque(): void {
  jouerSouffle({ quand: 0, duree: 0.2, volume: 0.16, de: 320, vers: 70, q: 0.8 });
  jouerNotes([
    { hz: 92, quand: 0, duree: 0.14, volume: 0.12, forme: 'square' },
    { hz: 1320, quand: 0.05, duree: 0.3, volume: 0.06, forme: 'sine' },
    { hz: 1397, quand: 0.06, duree: 0.28, volume: 0.06, forme: 'sine' },
  ]);
}

/**
 * L'avertissement : une échéance vient de passer sous 1,5 s.
 *
 * Deux notes très brèves, à la quinte, dont la hauteur dit **quel poste** :
 * le moule est grave, le décor est aigu, dans l'ordre du tapis. On apprend
 * donc où regarder sans lire, ce qui est tout l'objet d'un avertissement.
 *
 * Et il ne part **qu'une fois par moule et par poste**. C'est la règle qui
 * compte, et elle est tenue ici plutôt que dans l'écran : un avertissement
 * permanent n'est pas un avertissement, il apprend à ignorer le signal qui le
 * porte. Le plan rangeait cette mémoire dans `Service.tsx` ; elle est ici pour
 * que le test la voie.
 *
 * Rend `true` quand la note est effectivement partie.
 */
const HAUTEUR_DU_POSTE: Record<Poste, number> = {
  moule: 740,
  pate: 831,
  four: 932,
  glacage: 1047,
  decor: 1175,
};

const dejaAverti = new Set<string>();

export function alerte(pieceId: number, poste: Poste): boolean {
  const cle = `${pieceId}:${poste}`;
  if (dejaAverti.has(cle)) return false;
  dejaAverti.add(cle);
  const hz = HAUTEUR_DU_POSTE[poste];
  jouerNotes([
    { hz, quand: 0, duree: 0.07, volume: 0.08, forme: 'triangle' },
    { hz: hz * 1.5, quand: 0.07, duree: 0.09, volume: 0.07, forme: 'triangle' },
  ]);
  return true;
}

/** Entre deux services, on oublie : sinon le second serait muet. */
export function oublierAlertes(): void {
  dejaAverti.clear();
}
