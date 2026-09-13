/**
 * La tête d'un client, dans une pastille.
 *
 * Le même code que la vitrine dessine ici une tête de trente-six pixels : la
 * graine du client suffit, et le visage de la carte est celui qu'on retrouve
 * au comptoir. Le canvas se redessine quand la graine ou l'humeur change, et
 * pas à chaque image : une tête immobile n'a rien à faire à soixante rendus
 * par seconde.
 */

import { useEffect, useRef } from 'react';
import { ajuster } from '../rendu/echelle';
import type { Humeur } from '../rendu/visage';
import { dessinerVisage } from '../rendu/visage';

interface Props {
  graine: number;
  humeur?: Humeur;
  /** Le côté de la pastille, en points CSS. */
  taille?: number;
}

export function VisageClient({ graine, humeur = 'attente', taille = 36 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dim = ajuster(canvas, ctx, taille, taille);
    ctx.clearRect(0, 0, dim.largeur, dim.hauteur);
    dessinerVisage(ctx, graine, dim.largeur / 2, dim.hauteur * 0.46, {
      rayon: dim.largeur * 0.3,
      humeur,
    });
  }, [graine, humeur, taille]);

  return (
    <canvas
      ref={ref}
      className="visage-client"
      style={{ width: taille, height: taille, display: 'block' }}
      aria-hidden="true"
    />
  );
}
