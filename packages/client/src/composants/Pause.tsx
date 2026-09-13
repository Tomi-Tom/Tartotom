/**
 * La pause : une surcouche, jamais un écran.
 *
 * Le service reste monté derrière, tel quel — rien ne change de taille ni de
 * position. On y lit où l'on en est, les objectifs, le clavier, et l'on repart.
 * Le retour vers l'arcade n'existe qu'ici (règle de mise en page : « seulement
 * à la pause ») : en plein service, il n'y a rien d'autre à faire que servir.
 */

import type { Partie } from '@tartotom/engine';
import { objectifsDe, palier } from '@tartotom/engine';
import type { ReglagesJoueur } from '../stockage';
import { LienHub } from './LienHub';

interface Props {
  partie: Partie;
  reglages: ReglagesJoueur;
  majReglages: (r: ReglagesJoueur) => void;
  onReprendre: () => void;
  onRecommencer: () => void;
  onQuitter: () => void;
}

export function Pause({ partie, reglages, majReglages, onReprendre, onRecommencer, onQuitter }: Props) {
  const s = partie.service;
  const p = palier(partie.numeroPalier);
  return (
    <div className="voile" role="dialog" aria-modal="true" aria-label="Pause">
      <div className="panneau">
        <div className="barre" style={{ marginBottom: 6 }}>
          <LienHub discret />
        </div>
        <h2>Pause</h2>
        <p>{s ? `Service ${s.numero} — ${s.titre}. ${s.devise}` : `${p.titre}. ${p.devise}`}</p>
        {s && (
          <ul className="objectifs">
            {objectifsDe(partie).objectifs.map((o) => (
              <li key={o.cle} className={`objectif${o.atteint ? ' objectif--atteint' : ''}`}>
                <span className="objectif-marque" aria-hidden="true">
                  {o.atteint ? '✓' : '·'}
                </span>
                <span className="objectif-texte">
                  {o.texte}
                  {o.avancement && (
                    <em>
                      {' '}
                      — {o.avancement.fait} sur {o.avancement.sur}
                    </em>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p style={{ fontSize: '0.88rem', color: 'var(--encre-douce)' }}>
          Au clavier : <strong>espace</strong> défourne, <strong>1</strong> à <strong>4</strong>{' '}
          versent un parfum, <strong>A</strong> à <strong>D</strong> posent un décor,{' '}
          <strong>M</strong> et <strong>L</strong> tournent les molettes, <strong>retour arrière</strong>{' '}
          jette le gâteau visé, <strong>P</strong> met en pause.
        </p>
        <div className="panneau-actions">
          <button
            type="button"
            className="bouton bouton--fantome"
            aria-pressed={reglages.son}
            onClick={() => majReglages({ ...reglages, son: !reglages.son })}
          >
            {reglages.son ? '🔊 Couper le son' : '🔇 Remettre le son'}
          </button>
        </div>
        <div className="panneau-actions">
          <button type="button" className="bouton bouton--principal" onClick={onReprendre}>
            Reprendre
          </button>
          <button type="button" className="bouton bouton--fantome" onClick={onRecommencer}>
            Recommencer
          </button>
          <button type="button" className="bouton bouton--fantome" onClick={onQuitter}>
            Quitter
          </button>
        </div>
      </div>
    </div>
  );
}
