/**
 * Un gâteau dans une case, partout où il en faut un qui ne bouge pas.
 *
 * Le canvas se redessine quand le gâteau change ou quand la case change de
 * taille, et pas à chaque image : une carte de commande immobile n'a aucune
 * raison de consommer soixante rendus par seconde, et une page de carnet en
 * affiche quarante à la fois.
 *
 * Le texte de remplacement est le nom engendré du gâteau : un lecteur d'écran
 * lit donc « L'étoile à trois étages vanille-chocolat-fraise, glacée pistache »
 * là où un `alt` écrit à la main aurait dit « gâteau ».
 */

import { useEffect, useRef } from 'react';
import type { Gateau } from '@tartotom/engine';
import { nommer } from '@tartotom/engine';
import { ajuster } from '../rendu/echelle';
import { dessinerGateau } from '../rendu/gateau';

interface Props {
  gateau: Gateau;
  assiette?: boolean;
  ombre?: boolean;
  /** Nombre de points du contour ; en dessous de 40 on voit les facettes. */
  points?: number;
  /** Écrire le signe des parfums, pour qui ne les distingue pas à la couleur. */
  motifs?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function VignetteGateau({ gateau, assiette, ombre, points, motifs, className, style }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const peindre = () => {
      const parent = canvas.parentElement;
      const largeur = parent?.clientWidth ?? canvas.clientWidth ?? 120;
      const hauteur = parent?.clientHeight ?? canvas.clientHeight ?? 120;
      const dim = ajuster(canvas, ctx, largeur, hauteur);
      ctx.clearRect(0, 0, dim.largeur, dim.hauteur);
      dessinerGateau(
        ctx,
        gateau,
        { x: 0, y: 0, largeur: dim.largeur, hauteur: dim.hauteur },
        {
          assiette: assiette ?? false,
          ombre: ombre ?? false,
          points: points ?? (Math.min(largeur, hauteur) < 90 ? 44 : 72),
          motifs: motifs ?? false,
        },
      );
    };

    peindre();

    const parent = canvas.parentElement;
    if (!parent || typeof ResizeObserver === 'undefined') return;
    const observateur = new ResizeObserver(peindre);
    observateur.observe(parent);
    return () => observateur.disconnect();
  }, [gateau, assiette, ombre, points, motifs]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%', ...style }}
      role="img"
      aria-label={nommer(gateau)}
    />
  );
}
