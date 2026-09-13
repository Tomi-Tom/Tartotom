/**
 * Le clavier, traduit en commandes.
 *
 * Une fonction pure : elle reçoit une touche et le palier, et rend ce que le
 * joueur demande — ou rien. L'écran n'a plus qu'à exécuter. Cela se teste sans
 * navigateur, et cela tient la seule règle de v2 sur Échap : **Échap ferme, il
 * ne gèle pas.** Un Échap de trop au service 9 a gelé la partie de l'automate
 * de v1 pendant 165 secondes ; ici il ferme ce qui est ouvert, et sinon rien.
 *
 *   1 à 4   verser ce parfum          A à D   poser ce décor
 *   Espace  défourner                 Retour  jeter le gâteau visé
 *   M / L   tourner la molette (moule, glaçage) d'un cran
 *   P       pause                     Échap   fermer ce qui est ouvert
 */

import type { Decor, Forme, Glacage, Palier, Parfum } from '@tartotom/engine';
import type { Actions } from './composants/Pupitre';

export type Commande =
  | { type: 'fermer' }
  | { type: 'pause' }
  | { type: 'defourner' }
  | { type: 'jeter' }
  | { type: 'verser'; parfum: Parfum }
  | { type: 'decorer'; decor: Decor }
  | { type: 'moule'; forme: Forme }
  | { type: 'glacage'; glacage: Glacage };

export interface Touche {
  key: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
}

/** La valeur suivante d'une liste, en boucle : c'est le cran d'une molette. */
function cranSuivant<T>(valeurs: readonly T[], courante: T): T | undefined {
  if (valeurs.length === 0) return undefined;
  const i = valeurs.indexOf(courante);
  return valeurs[(i + 1) % valeurs.length];
}

export function commandeDuClavier(
  touche: Touche,
  palier: Palier,
  reglages: { moule: Forme; glacage: Glacage },
): Commande | null {
  if (touche.metaKey || touche.ctrlKey || touche.altKey) return null;
  const k = touche.key;
  const bas = k.toLowerCase();

  if (k === 'Escape') return { type: 'fermer' };
  if (bas === 'p') return { type: 'pause' };
  if (k === ' ') return { type: 'defourner' };
  if (k === 'Backspace' || k === 'Delete') return { type: 'jeter' };

  if (bas === 'm' && palier.postes.includes('moule')) {
    const forme = cranSuivant(palier.formes, reglages.moule);
    return forme ? { type: 'moule', forme } : null;
  }
  if (bas === 'l' && palier.postes.includes('glacage')) {
    const glacage = cranSuivant(palier.glacages, reglages.glacage);
    return glacage ? { type: 'glacage', glacage } : null;
  }

  const rang = Number.parseInt(k, 10) - 1;
  if (!Number.isNaN(rang) && rang >= 0) {
    const parfum = palier.parfums[rang];
    return parfum ? { type: 'verser', parfum } : null;
  }

  const lettre = 'abcd'.indexOf(bas);
  if (lettre >= 0 && palier.postes.includes('decor')) {
    const decor = palier.decors[lettre];
    return decor ? { type: 'decorer', decor } : null;
  }

  return null;
}

/** Exécute une commande de poste sur les actions du pupitre. Les autres (fermer, pause, jeter) sont à l'écran. */
export function executer(c: Commande, actions: Actions): void {
  switch (c.type) {
    case 'defourner':
      return actions.defourner();
    case 'verser':
      return actions.verser(c.parfum);
    case 'decorer':
      return actions.decorer(c.decor);
    case 'moule':
      return actions.reglerMoule(c.forme);
    case 'glacage':
      return actions.reglerGlacage(c.glacage);
    default:
      return undefined;
  }
}
