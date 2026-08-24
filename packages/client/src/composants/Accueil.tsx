/**
 * La devanture.
 *
 * Le gâteau de l'accueil n'est pas une illustration : c'est une des douze
 * recettes de la maison, tirée à l'ouverture de la page et redessinée par le
 * même code que la vitrine. On voit donc tout de suite ce que le jeu sait
 * faire, et l'on n'a rien à charger pour cela.
 */

import { useMemo, useState } from 'react';
import type { Carnet } from '@tartopom/engine';
import { RECETTES, scoreBadges } from '@tartopom/engine';
import type { Ecran } from '../ecrans';
import { LienHub } from './LienHub';
import { VignetteGateau } from './VignetteGateau';

interface Props {
  carnet: Carnet;
  aller: (ecran: Ecran) => void;
}

export function Accueil({ carnet, aller }: Props) {
  const [rang, setRang] = useState(() => Math.floor(Math.random() * RECETTES.length));
  const recette = RECETTES[rang % RECETTES.length] ?? RECETTES[0];
  const badges = useMemo(() => scoreBadges(carnet), [carnet]);

  return (
    <div className="page">
      <div className="barre">
        <LienHub />
        <span className="pastille pastille--or">
          {badges.obtenus}/{badges.total} badges
        </span>
      </div>

      <div className="accueil">
        <div className="enseigne">
          <h1>Tartopom</h1>
          <p>La chaîne de pâtisserie où le gâteau ne vous attend pas</p>
        </div>

        <button
          type="button"
          className="vitrine-accueil"
          onClick={() => setRang((r) => r + 1)}
          title="Voir une autre recette de la maison"
          style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}
        >
          {recette && <VignetteGateau gateau={recette.gateau} assiette ombre points={96} />}
        </button>
        {recette && (
          <p className="bandeau-record" style={{ marginTop: -8 }}>
            <strong style={{ fontFamily: 'var(--titre)' }}>{recette.nom}</strong> — {recette.histoire}
          </p>
        )}

        <nav className="menu" aria-label="Modes de jeu">
          <button
            type="button"
            className="bouton bouton--rose mode-carte"
            onClick={() => aller({ nom: 'jeu', mode: 'carriere' })}
          >
            <span className="mode-icone" aria-hidden="true">
              <IconeChaine />
            </span>
            <span>
              <span className="mode-titre">La chaîne</span>
              <span className="mode-detail">
                Dix paliers, trois vies. Le métier s’apprend un poste à la fois.
              </span>
            </span>
          </button>

          <button
            type="button"
            className="bouton bouton--menthe mode-carte"
            onClick={() => aller({ nom: 'jeu', mode: 'service' })}
          >
            <span className="mode-icone" aria-hidden="true">
              <IconeChrono />
            </span>
            <span>
              <span className="mode-titre">Le coup de feu</span>
              <span className="mode-detail">
                Trois minutes, tout ouvert, aucune vie. Servez le plus possible.
              </span>
            </span>
          </button>

          <button
            type="button"
            className="bouton bouton--or mode-carte"
            onClick={() => aller({ nom: 'atelier' })}
          >
            <span className="mode-icone" aria-hidden="true">
              <IconeAtelier />
            </span>
            <span>
              <span className="mode-titre">L’atelier</span>
              <span className="mode-detail">
                Composez un gâteau sans chrono, et défiez quelqu’un de le refaire.
              </span>
            </span>
          </button>
        </nav>

        <div className="menu-secondaire">
          <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'carnet' })}>
            Le carnet ({carnet.codes.length})
          </button>
          <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'regles' })}>
            Comment on joue
          </button>
        </div>

        {carnet.meilleurScore > 0 && (
          <p className="bandeau-record">
            Meilleure carrière : <strong>{carnet.meilleurScore.toLocaleString('fr-FR')}</strong> points,
            palier {carnet.palierMax}
            {carnet.meilleurService > 0 && (
              <> · coup de feu : <strong>{carnet.meilleurService.toLocaleString('fr-FR')}</strong></>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

function IconeChaine() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40">
      <rect x="2" y="26" width="36" height="8" rx="4" fill="rgba(255,255,255,0.5)" />
      <circle cx="9" cy="30" r="2.4" fill="rgba(74,33,48,0.35)" />
      <circle cx="20" cy="30" r="2.4" fill="rgba(74,33,48,0.35)" />
      <circle cx="31" cy="30" r="2.4" fill="rgba(74,33,48,0.35)" />
      <rect x="11" y="14" width="18" height="10" rx="3" fill="#fff" />
      <rect x="13" y="9" width="14" height="7" rx="3" fill="rgba(255,255,255,0.85)" />
      <circle cx="20" cy="8" r="3" fill="#d9203c" />
    </svg>
  );
}

function IconeChrono() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40">
      <circle cx="20" cy="22" r="13" fill="rgba(255,255,255,0.6)" />
      <rect x="16" y="4" width="8" height="4" rx="2" fill="rgba(16,64,47,0.6)" />
      <path d="M20 13v9l6 4" stroke="rgba(16,64,47,0.85)" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function IconeAtelier() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40">
      <path d="M8 30h24l-2-9H10z" fill="rgba(255,255,255,0.7)" />
      <path d="M12 21c0-5 3-8 8-8s8 3 8 8" fill="rgba(255,255,255,0.9)" />
      <circle cx="20" cy="9" r="3.2" fill="#d9203c" />
      <rect x="6" y="30" width="28" height="4" rx="2" fill="rgba(74,48,5,0.35)" />
    </svg>
  );
}
