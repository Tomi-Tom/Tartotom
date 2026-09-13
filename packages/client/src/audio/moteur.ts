/**
 * Le peu d'audio dont Tartotom a besoin, et il est entièrement fabriqué ici.
 *
 * Pas un fichier son : tout sort d'oscillateurs et de bruit filtré. Cela pèse
 * zéro octet livré, se règle au demi-ton près, et évite la question des
 * licences — qui, sur ce dépôt, a déjà coûté assez cher pour qu'on préfère
 * l'éviter par construction.
 *
 * Le contexte n'est créé qu'au premier geste du joueur : un navigateur refuse
 * de démarrer un `AudioContext` sans interaction, et le créer trop tôt le
 * laisse suspendu pour toute la partie.
 */

let contexte: AudioContext | null = null;
let sortie: GainNode | null = null;
let volumeVoulu = 0.7;
let actif = true;

type FabriqueContexte = typeof AudioContext;

function fabrique(): FabriqueContexte | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: FabriqueContexte; webkitAudioContext?: FabriqueContexte };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/** Rend le contexte, en le créant si besoin. `null` si le navigateur n'en a pas. */
export function reveiller(): AudioContext | null {
  if (contexte) {
    if (contexte.state === 'suspended') void contexte.resume();
    return contexte;
  }
  const Fabrique = fabrique();
  if (!Fabrique) return null;
  try {
    contexte = new Fabrique();
    sortie = contexte.createGain();
    sortie.gain.value = actif ? volumeVoulu : 0;
    sortie.connect(contexte.destination);
    return contexte;
  } catch {
    return null;
  }
}

export function bus(): GainNode | null {
  reveiller();
  return sortie;
}

export function reglerVolume(volume: number): void {
  volumeVoulu = Math.max(0, Math.min(1, volume));
  if (sortie && contexte) {
    sortie.gain.setTargetAtTime(actif ? volumeVoulu : 0, contexte.currentTime, 0.05);
  }
}

export function activerSon(oui: boolean): void {
  actif = oui;
  if (sortie && contexte) {
    sortie.gain.setTargetAtTime(oui ? volumeVoulu : 0, contexte.currentTime, 0.05);
  }
}

export function sonActif(): boolean {
  return actif;
}

/**
 * Une réserve de bruit blanc, fabriquée une fois.
 *
 * Chaque bruitage percussif en rejoue un extrait à une vitesse différente ;
 * refabriquer deux secondes de bruit à chaque appui coûterait plus cher que
 * tout le reste du rendu réuni.
 */
let reserveBruit: AudioBuffer | null = null;

export function bruitBlanc(ctx: AudioContext): AudioBuffer {
  if (reserveBruit && reserveBruit.sampleRate === ctx.sampleRate) return reserveBruit;
  const taille = Math.floor(ctx.sampleRate * 1.2);
  const tampon = ctx.createBuffer(1, taille, ctx.sampleRate);
  const donnees = tampon.getChannelData(0);
  // Un générateur à état, pour que le bruit soit le même d'une session à l'autre.
  let etat = 123456789;
  for (let i = 0; i < taille; i += 1) {
    etat = (Math.imul(etat, 1664525) + 1013904223) >>> 0;
    donnees[i] = (etat / 2147483648) - 1;
  }
  reserveBruit = tampon;
  return tampon;
}

/**
 * Attendre le premier geste du joueur avant de faire quoi que ce soit d'audible.
 *
 * Sans cela, Chrome refuse le contexte et écrit un avertissement dans la
 * console **par note programmée** — trente-trois lignes au chargement, pour une
 * musique que personne n'entend. Ce n'est pas seulement du bruit dans le
 * journal : c'est du travail fait pour rien, et un journal encombré est un
 * journal qu'on ne lit plus quand une vraie erreur y tombe.
 */
export function auPremierGeste(action: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  let fait = false;
  const declencher = () => {
    if (fait) return;
    fait = true;
    retirer();
    action();
  };
  const evenements = ['pointerdown', 'keydown', 'touchstart'] as const;
  const retirer = () => {
    for (const nom of evenements) window.removeEventListener(nom, declencher);
  };
  for (const nom of evenements) window.addEventListener(nom, declencher, { passive: true });
  return retirer;
}

/** Le joueur a-t-il déjà touché la page ? Un contexte ouvert le prouve. */
export function audioDebloque(): boolean {
  return contexte !== null && contexte.state === 'running';
}

/** Ferme tout. Appelé quand on quitte le jeu, pour ne pas laisser tourner un contexte. */
export function endormir(): void {
  if (!contexte) return;
  void contexte.close().catch(() => undefined);
  contexte = null;
  sortie = null;
  reserveBruit = null;
}
