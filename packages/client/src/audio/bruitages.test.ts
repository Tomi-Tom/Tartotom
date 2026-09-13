/**
 * Les bruitages, tenus par un faux contexte audio.
 *
 * jsdom n'a pas de Web Audio, et `node` encore moins : le contexte est donc
 * une maquette écrite ici, qui compte ce qu'on lui demande. Elle n'imite pas
 * le son — elle imite les **règles** du navigateur, et ce sont elles qui ont
 * coûté cher : un contexte créé sans geste du joueur reste suspendu, et Chrome
 * écrit un avertissement par note programmée.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  activerSon,
  audioDebloque,
  bus,
  endormir,
  reveiller,
} from './moteur';
import {
  alerte,
  clac,
  clochette,
  oublierAlertes,
  porteQuiClaque,
  poser,
} from './bruitages';

/* ------------------------------------------------------------------ */
/* Le faux contexte                                                    */
/* ------------------------------------------------------------------ */

class FauxParam {
  valeur = 0;
  readonly cibles: number[] = [];
  get value() {
    return this.valeur;
  }
  set value(v: number) {
    this.valeur = v;
  }
  setValueAtTime(v: number) {
    this.valeur = v;
    return this;
  }
  linearRampToValueAtTime(v: number) {
    this.valeur = v;
    return this;
  }
  exponentialRampToValueAtTime(v: number) {
    this.valeur = v;
    return this;
  }
  setTargetAtTime(v: number) {
    this.cibles.push(v);
    this.valeur = v;
    return this;
  }
}

class FauxNoeud {
  connect() {
    return this;
  }
  disconnect() {}
}

class FauxGain extends FauxNoeud {
  gain = new FauxParam();
}

let demarres = 0;

class FauxSource extends FauxNoeud {
  frequency = new FauxParam();
  detune = new FauxParam();
  type = 'triangle';
  buffer: unknown = null;
  loop = false;
  start() {
    demarres += 1;
  }
  stop() {}
}

class FauxFiltre extends FauxNoeud {
  type = 'bandpass';
  frequency = new FauxParam();
  Q = new FauxParam();
}

/**
 * Le joueur a-t-il touché la page ? Le faux contexte s'y tient comme un vrai :
 * sans geste, il naît suspendu **et il refuse de reprendre**. C'est la règle
 * exacte de Chrome, et c'est elle qu'on veut tenir — un faux complaisant qui
 * reprend tout seul ferait passer le test qui compte.
 */
let geste = false;

class FauxContexte {
  state: 'suspended' | 'running' | 'closed' = 'suspended';
  currentTime = 0;
  sampleRate = 48000;
  destination = new FauxNoeud();
  resume() {
    if (geste) this.state = 'running';
    return Promise.resolve();
  }
  close() {
    this.state = 'closed';
    return Promise.resolve();
  }
  createGain() {
    return new FauxGain();
  }
  createOscillator() {
    return new FauxSource();
  }
  createBufferSource() {
    return new FauxSource();
  }
  createBiquadFilter() {
    return new FauxFiltre();
  }
  createBuffer(_canaux: number, taille: number, frequence: number) {
    return {
      sampleRate: frequence,
      length: taille,
      getChannelData: () => new Float32Array(taille),
    };
  }
}

beforeEach(() => {
  demarres = 0;
  geste = false;
  vi.stubGlobal('window', { AudioContext: FauxContexte });
});

afterEach(() => {
  endormir();
  activerSon(true);
  oublierAlertes();
  vi.unstubAllGlobals();
});

/* ------------------------------------------------------------------ */

describe('les bruitages', () => {
  it('n’ouvrent jamais de contexte audio avant le premier geste', () => {
    // Un navigateur refuse un contexte créé sans interaction, et le refuse
    // bruyamment. C’est déjà la règle de v1 ; le test la tient.
    clochette();
    expect(audioDebloque()).toBe(false);
  });

  it('rendent chaque nouveau bruit sans lever, contexte ouvert', () => {
    geste = true;
    reveiller();
    reveiller();
    expect(audioDebloque()).toBe(true);
    for (const f of [clochette, clac, poser, porteQuiClaque]) expect(() => f()).not.toThrow();
    expect(demarres).toBeGreaterThan(0);
  });

  it('ne parlent pas quand le son est coupé', () => {
    geste = true;
    reveiller();
    const sortie = bus() as unknown as FauxGain;
    expect(sortie).toBeTruthy();
    activerSon(false);
    expect(sortie.gain.value).toBe(0);
    clochette();
    clac();
    // Les sources partent quand même : c'est le bus qui est à zéro, et c'est
    // ce qu'il faut — couper le son ne doit pas changer le rythme du jeu.
    expect(sortie.gain.cibles.at(-1)).toBe(0);
    activerSon(true);
    expect(sortie.gain.cibles.at(-1)).toBeGreaterThan(0);
  });

  it('n’avertissent qu’une fois par moule et par poste', () => {
    // Un avertissement permanent n’est pas un avertissement : il apprend à
    // ignorer le signal qui le porte.
    geste = true;
    reveiller();
    expect(alerte(7, 'four')).toBe(true);
    expect(alerte(7, 'four')).toBe(false);
    expect(alerte(7, 'four')).toBe(false);
    // Un autre poste du même moule a droit à sa note.
    expect(alerte(7, 'glacage')).toBe(true);
    // Un autre moule aussi.
    expect(alerte(8, 'four')).toBe(true);
  });

  it('oublient tout entre deux services, sinon le second serait muet', () => {
    geste = true;
    reveiller();
    expect(alerte(1, 'moule')).toBe(true);
    oublierAlertes();
    expect(alerte(1, 'moule')).toBe(true);
  });
});
