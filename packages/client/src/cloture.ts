/**
 * La clôture d'une partie : ce que le carnet en retient, et si un service
 * vient de s'ouvrir. Pure, pour que l'écran de fin n'ait rien à recalculer.
 */

import type { Carnet, Partie } from '@tartotom/engine';
import { cloturer, coder, etoilesParService, objectifsDe, serviceOuvert } from '@tartotom/engine';

export function cloturerLaPartie(
  carnet: Carnet,
  partie: Partie,
  copies: number,
): { carnet: Carnet; etoiles: number; suivantOuvert: boolean } {
  const { etoiles } = objectifsDe(partie);
  const avant = etoilesParService(carnet);
  const apres = cloturer(carnet, {
    mode: partie.mode,
    score: partie.score,
    meilleureSerie: partie.meilleureSerie,
    ...(partie.mode === 'service' ? { service: { numero: partie.numeroPalier, etoiles } } : {}),
    ...(partie.mode === 'defi' && partie.cible ? { defi: { code: coder(partie.cible), copies } } : {}),
  });
  const suivant = partie.numeroPalier + 1;
  const suivantOuvert =
    partie.mode === 'service' &&
    !serviceOuvert(suivant, avant) &&
    serviceOuvert(suivant, etoilesParService(apres));
  return { carnet: apres, etoiles, suivantOuvert };
}
