/**
 * Le bandeau du haut : ce qu'il faut savoir sans quitter le tapis des yeux.
 *
 * Quatre choses au maximum, et jamais plus : le score, ce qui reste (des vies
 * ou du temps), les clients encore à servir, et la série quand elle existe.
 * Tout le reste — la moyenne d'étoiles, le nombre de gâteaux, les points du
 * dernier — attend l'écran de fin. Un bandeau qui déborde vole la place du jeu,
 * et l'on ne regarde de toute façon que la première chose qui clignote.
 *
 * La poubelle est ici et non dans un pupitre, pour deux raisons : elle ne
 * dépend d'aucun poste, et c'est la seule commande du jeu qu'on veut pouvoir
 * atteindre sans changer d'onglet.
 */

import type { Partie } from '@tartopom/engine';
import { resteAServir } from '@tartopom/engine';

interface Props {
  partie: Partie;
  onPause: () => void;
  son: boolean;
  onSon: () => void;
  /** Le prénom du client dont le gâteau partirait à la poubelle, ou `null`. */
  aJeter: string | null;
  onJeter: () => void;
}

function minutes(secondes: number): string {
  const s = Math.max(0, Math.ceil(secondes));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function Hud({ partie, onPause, son, onSon, aJeter, onJeter }: Props) {
  const urgent = partie.chrono !== null && partie.chrono <= 15;
  const reste = resteAServir(partie);

  return (
    <>
      <div className="hud">
        <div className="hud-bloc">
          <span className="valeur">{partie.score.toLocaleString('fr-FR')}</span>
          <span className="etiquette">pts</span>
        </div>

        {partie.mode === 'service' ? (
          <>
            <div className="hud-bloc">
              <span className="hud-vies" aria-label={`${partie.vies} clients à ne pas fâcher`}>
                {[0, 1, 2].map((i) => (
                  <span key={i} aria-hidden="true" style={{ opacity: i < partie.vies ? 1 : 0.22 }}>
                    {i < partie.vies ? '🎂' : '·'}
                  </span>
                ))}
              </span>
            </div>
            <div className="hud-bloc">
              <span className="valeur">{reste}</span>
              <span className="etiquette">à servir</span>
            </div>
          </>
        ) : (
          <div className={`hud-bloc${urgent ? ' hud-urgent' : ''}`}>
            <span className="valeur">{minutes(partie.chrono ?? 0)}</span>
          </div>
        )}

        {partie.serie >= 2 && (
          <div className="hud-bloc hud-serie">
            <span className="valeur">×{(1 + 0.2 * Math.min(partie.serie, 10)).toFixed(1)}</span>
            <span className="etiquette">série {partie.serie}</span>
          </div>
        )}

        <span className="hud-espace" />

        <button
          type="button"
          className={`bouton-jeter${aJeter ? '' : ' bouton-jeter--eteint'}`}
          onClick={onJeter}
          disabled={!aJeter}
          title={aJeter ? `Jeter le gâteau de ${aJeter} — 40 points` : 'Rien à jeter pour l’instant'}
        >
          <span aria-hidden="true">🗑</span>
          <span className="bouton-jeter-nom">{aJeter ?? 'Jeter'}</span>
        </button>

        <button
          type="button"
          className="bouton-icone"
          onClick={onSon}
          aria-label={son ? 'Couper le son' : 'Remettre le son'}
        >
          {son ? '🔊' : '🔇'}
        </button>
        <button type="button" className="bouton-icone" onClick={onPause} aria-label="Pause">
          ⏸
        </button>
      </div>

      {partie.service && (
        <div
          className="progression"
          role="progressbar"
          aria-valuenow={partie.livrees}
          aria-valuemin={0}
          aria-valuemax={partie.service.commandes}
          aria-label={`Service ${partie.service.numero}, ${partie.service.titre}`}
        >
          <i style={{ width: `${Math.min(100, (partie.livrees / partie.service.commandes) * 100)}%` }} />
        </div>
      )}
    </>
  );
}
