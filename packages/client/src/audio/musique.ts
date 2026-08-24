/**
 * La musique de l'atelier : seize mesures écrites à la main, jouées par un
 * synthétiseur écrit à la main.
 *
 * Ce n'est pas de la génération procédurale — aucun algorithme n'invente les
 * notes. C'est une partition, composée ici, que le code exécute ; la
 * différence est la même qu'entre un pianiste et un tirage au sort. Le résultat
 * pèse zéro octet livré, et ne pose aucune question de licence.
 *
 * La boucle est courte et volontairement en retrait : on l'entend pendant vingt
 * minutes d'affilée, et une mélodie qui se remarque devient une mélodie qu'on
 * coupe.
 */

import { bus, reveiller } from './moteur';

/**
 * La notation. Un degré, une octave, une durée en croches.
 * Les degrés sont ceux de la gamme majeure, 1 = tonique ; 0 est un silence.
 */
interface Evenement {
  degre: number;
  octave: number;
  duree: number;
}

const GAMME = [0, 2, 4, 5, 7, 9, 11]; // do ré mi fa sol la si

/** Fa majeur : plus doux que do, et l'accompagnement y sonne moins scolaire. */
const TONIQUE = 65.41 * 2 ** (5 / 12); // fa2

const TEMPO = 108; // à la noire
const CROCHE = 30 / TEMPO;

/**
 * La mélodie. Elle monte au premier tiers, se pose au second, et redescend —
 * la forme la plus banale qui soit, et c'est exactement ce qu'on veut d'une
 * boucle qu'on n'écoute pas.
 */
const MELODIE: Evenement[] = [
  { degre: 1, octave: 2, duree: 2 }, { degre: 3, octave: 2, duree: 2 },
  { degre: 5, octave: 2, duree: 3 }, { degre: 3, octave: 2, duree: 1 },
  { degre: 2, octave: 2, duree: 2 }, { degre: 0, octave: 2, duree: 2 },
  { degre: 4, octave: 2, duree: 2 }, { degre: 3, octave: 2, duree: 2 },

  { degre: 6, octave: 2, duree: 2 }, { degre: 5, octave: 2, duree: 2 },
  { degre: 3, octave: 2, duree: 3 }, { degre: 1, octave: 2, duree: 1 },
  { degre: 2, octave: 2, duree: 4 }, { degre: 0, octave: 2, duree: 4 },

  { degre: 5, octave: 2, duree: 2 }, { degre: 4, octave: 2, duree: 2 },
  { degre: 3, octave: 2, duree: 2 }, { degre: 2, octave: 2, duree: 2 },
  { degre: 1, octave: 2, duree: 3 }, { degre: 3, octave: 2, duree: 1 },
  { degre: 5, octave: 2, duree: 4 },

  { degre: 4, octave: 2, duree: 2 }, { degre: 2, octave: 2, duree: 2 },
  { degre: 3, octave: 2, duree: 2 }, { degre: 1, octave: 2, duree: 2 },
  { degre: 1, octave: 2, duree: 6 }, { degre: 0, octave: 2, duree: 2 },
];

/** La basse : une note par mesure, la fondamentale de l'accord. */
const BASSE: Evenement[] = [
  { degre: 1, octave: 0, duree: 8 }, { degre: 6, octave: 0, duree: 8 },
  { degre: 4, octave: 0, duree: 8 }, { degre: 5, octave: 0, duree: 8 },
  { degre: 1, octave: 0, duree: 8 }, { degre: 6, octave: 0, duree: 8 },
  { degre: 2, octave: 0, duree: 8 }, { degre: 5, octave: 0, duree: 8 },
];

function hauteur(degre: number, octave: number): number {
  const index = ((degre - 1) % 7 + 7) % 7;
  const demiTons = (GAMME[index] as number) + 12 * (octave + Math.floor((degre - 1) / 7));
  return TONIQUE * 2 ** (demiTons / 12);
}

let boucle: number | null = null;
let prochaine = 0;
let joue = false;

/** Programme une note à l'avance. `douce` sert à la basse : moins d'attaque. */
function programmer(
  ctx: AudioContext,
  sortie: GainNode,
  hz: number,
  debut: number,
  duree: number,
  volume: number,
  douce: boolean,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filtre = ctx.createBiquadFilter();
  filtre.type = 'lowpass';
  filtre.frequency.value = douce ? 700 : 2400;

  osc.type = douce ? 'sine' : 'triangle';
  osc.frequency.value = hz;

  const attaque = douce ? 0.05 : 0.012;
  gain.gain.setValueAtTime(0, debut);
  gain.gain.linearRampToValueAtTime(volume, debut + attaque);
  gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);

  osc.connect(filtre);
  filtre.connect(gain);
  gain.connect(sortie);
  osc.start(debut);
  osc.stop(debut + duree + 0.05);
}

function programmerUnTour(ctx: AudioContext, sortie: GainNode, depart: number): number {
  let t = depart;
  for (const note of MELODIE) {
    if (note.degre !== 0) {
      programmer(ctx, sortie, hauteur(note.degre, note.octave), t, note.duree * CROCHE * 0.92, 0.045, false);
    }
    t += note.duree * CROCHE;
  }
  const fin = t;

  t = depart;
  for (const note of BASSE) {
    if (note.degre !== 0) {
      programmer(ctx, sortie, hauteur(note.degre, note.octave), t, note.duree * CROCHE * 0.95, 0.06, true);
    }
    t += note.duree * CROCHE;
  }

  return Math.max(fin, t);
}

/**
 * Démarre la boucle. Le remplissage se fait par avance, dans un minuteur : le
 * programmateur de l'`AudioContext` est exact à l'échantillon près, mais il
 * faut lui donner les notes avant qu'il n'en ait besoin, sinon on entend le
 * trou.
 */
export function demarrerMusique(): void {
  if (joue) return;
  const ctx = reveiller();
  const sortie = bus();
  if (!ctx || !sortie) return;
  joue = true;
  prochaine = ctx.currentTime + 0.15;

  const remplir = () => {
    const maintenant = ctx.currentTime;
    while (prochaine < maintenant + 2.5) {
      prochaine = programmerUnTour(ctx, sortie, Math.max(prochaine, maintenant + 0.05));
    }
  };

  remplir();
  boucle = window.setInterval(remplir, 900);
}

export function arreterMusique(): void {
  joue = false;
  if (boucle !== null) {
    window.clearInterval(boucle);
    boucle = null;
  }
}

export function musiqueEnCours(): boolean {
  return joue;
}

/** La durée d'un tour de boucle, en secondes. Sert à la vérifier plutôt qu'à la croire. */
export function dureeDeLaBoucle(): number {
  const croches = MELODIE.reduce((total, n) => total + n.duree, 0);
  return croches * CROCHE;
}

/** La longueur de la mélodie et celle de la basse doivent tomber juste. */
export function bouclesAlignees(): boolean {
  const melodie = MELODIE.reduce((total, n) => total + n.duree, 0);
  const basse = BASSE.reduce((total, n) => total + n.duree, 0);
  return melodie === basse;
}
