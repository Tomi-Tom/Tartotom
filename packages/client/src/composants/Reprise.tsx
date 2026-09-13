/**
 * La question posée après un rechargement en plein service : reprendre, ou
 * repartir. P2 de l'audit — F5 valait trois minutes perdues sans un mot.
 */

import type { Partie } from '@tartotom/engine';

interface Props {
  partie: Partie;
  onReprendre: () => void;
  onRepartir: () => void;
}

export function Reprise({ partie, onReprendre, onRepartir }: Props) {
  const n = partie.livrees;
  return (
    <div className="voile" role="dialog" aria-modal="true" aria-label="Reprendre le service">
      <div className="panneau">
        <h2>Un service vous attend</h2>
        <p>
          La page a été rechargée en plein service : {n} gâteau{n > 1 ? 'x' : ''} livré
          {n > 1 ? 's' : ''}, {partie.score.toLocaleString('fr-FR')} points.
        </p>
        <div className="panneau-actions">
          <button type="button" className="bouton bouton--principal" onClick={onReprendre}>
            Reprendre le service {partie.numeroPalier}
          </button>
          <button type="button" className="bouton bouton--fantome" onClick={onRepartir}>
            Repartir de zéro
          </button>
        </div>
      </div>
    </div>
  );
}
