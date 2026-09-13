/**
 * La reprise d'un service interrompu.
 *
 * P2 de l'audit : un F5 en pleine partie coûtait trois minutes sans un mot. Le
 * service écrit son état ici toutes les cinq secondes, l'efface quand il finit,
 * et au montage suivant, s'il retrouve un état du **même** service, il propose
 * de le reprendre plutôt que de repartir de zéro.
 *
 * Tout est enveloppé, comme dans `stockage.ts` : un stockage refusé ne doit
 * jamais empêcher de jouer.
 */

import type { Partie } from '@tartotom/engine';

export const CLE_REPRISE = 'tartotom.reprise.v2';

/** Toutes les combien de secondes le service écrit son état. */
export const CADENCE_REPRISE = 5;

/** Ce qu'on vérifie avant de croire un état relu : le strict nécessaire. */
function ressembleAUnePartie(brut: unknown): brut is Partie {
  if (typeof brut !== 'object' || brut === null) return false;
  const o = brut as Record<string, unknown>;
  const chaine = o.chaine as Record<string, unknown> | undefined;
  return (
    typeof o.mode === 'string' &&
    typeof o.numeroPalier === 'number' &&
    typeof o.finie === 'boolean' &&
    typeof chaine === 'object' &&
    chaine !== null &&
    Array.isArray(chaine.pieces) &&
    Array.isArray(chaine.file)
  );
}

/** L'état interrompu, s'il y en a un, qu'il soit ou non celui qu'on veut. */
export function lireReprise(): Partie | null {
  try {
    const brut = window.localStorage.getItem(CLE_REPRISE);
    if (brut === null) return null;
    const relu: unknown = JSON.parse(brut);
    return ressembleAUnePartie(relu) && !relu.finie ? relu : null;
  } catch {
    return null;
  }
}

/**
 * L'état interrompu **de ce service-là**, ou rien. Un état du service 3 ne se
 * propose pas quand on ouvre le service 1 : ce serait ramener le joueur là où
 * il n'a pas demandé d'aller.
 */
export function repriseDe(mode: Partie['mode'], numero: number | undefined): Partie | null {
  const p = lireReprise();
  if (!p || p.mode !== mode) return null;
  if (mode === 'service' && p.numeroPalier !== numero) return null;
  return p;
}

export function ecrireReprise(partie: Partie): void {
  try {
    window.localStorage.setItem(CLE_REPRISE, JSON.stringify(partie));
  } catch {
    // Un quota plein ne doit pas interrompre une partie en cours.
  }
}

export function effacerReprise(): void {
  try {
    window.localStorage.removeItem(CLE_REPRISE);
  } catch {
    // idem
  }
}
