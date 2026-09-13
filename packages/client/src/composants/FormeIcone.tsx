/**
 * La silhouette d'un moule, en SVG, tracée par la même équation que le gâteau.
 *
 * Rien n'aurait été plus simple que de dessiner six icônes à la main — et rien
 * n'aurait été plus sûr pour qu'un jour le bouton « étoile » montre une étoile
 * à six branches quand le moule en a cinq. Le bouton et le gâteau lisent le
 * même contour, donc ils ne peuvent pas diverger.
 */

import { useMemo } from 'react';
import type { Forme } from '@tartotom/engine';
import { contour } from '@tartotom/engine';

export function FormeIcone({ forme, couleur = 'currentColor' }: { forme: Forme; couleur?: string }) {
  const chemin = useMemo(() => {
    const points = contour(forme, 72);
    return `${points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${(p.x * 46).toFixed(2)} ${(p.y * 46).toFixed(2)}`)
      .join(' ')}Z`;
  }, [forme]);

  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <path d={chemin} fill={couleur} />
    </svg>
  );
}
