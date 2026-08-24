/**
 * La devanture.
 *
 * Le gâteau de l'accueil n'est pas une illustration : c'est une des douze
 * recettes de la maison, tirée à l'ouverture de la page et redessinée par le
 * même code que la vitrine. On voit donc tout de suite ce que le jeu sait
 * faire, et l'on n'a rien à charger pour cela.
 *
 * Le bouton principal dit toujours **où l'on en est** — « Prendre le service 4 »
 * plutôt que « Jouer ». Un menu qui ne se souvient pas de la partie précédente
 * oblige à retrouver son niveau à chaque fois, et c'est la première chose qui
 * décourage de revenir.
 */

import { useMemo, useState } from 'react';
import type { Carnet } from '@tartopom/engine';
import {
  DERNIER_SERVICE,
  RECETTES,
  etoilesParService,
  nuitJouable,
  scoreBadges,
  service,
  serviceJouable,
  totalEtoiles,
} from '@tartopom/engine';
import type { Ecran } from '../ecrans';
import type { ReglagesJoueur } from '../stockage';
import { LienHub } from './LienHub';
import { VignetteGateau } from './VignetteGateau';

interface Props {
  carnet: Carnet;
  reglages: ReglagesJoueur;
  aller: (ecran: Ecran) => void;
}

/** Le service à proposer : le premier ouvert qui n'a pas encore ses trois étoiles. */
function serviceAProposer(carnet: Carnet): number {
  const etoiles = etoilesParService(carnet);
  for (let n = 1; n <= DERNIER_SERVICE; n += 1) {
    if (!serviceJouable(carnet, n)) break;
    if ((etoiles[n] ?? 0) < 3) return n;
  }
  return DERNIER_SERVICE;
}

export function Accueil({ carnet, reglages, aller }: Props) {
  const [rang, setRang] = useState(() => Math.floor(Math.random() * RECETTES.length));
  const recette = RECETTES[rang % RECETTES.length] ?? RECETTES[0];
  const badges = useMemo(() => scoreBadges(carnet), [carnet]);
  const etoiles = useMemo(() => totalEtoiles(etoilesParService(carnet)), [carnet]);
  const prochain = useMemo(() => serviceAProposer(carnet), [carnet]);
  const nuit = nuitJouable(carnet);
  const debutant = carnet.livrees === 0;

  return (
    <div className="page">
      <div className="barre">
        <LienHub />
        <span style={{ display: 'flex', gap: 6 }}>
          <span className="pastille pastille--or">
            ★ {etoiles.obtenues}/{etoiles.sur}
          </span>
          <span className="pastille">
            {badges.obtenus}/{badges.total} badges
          </span>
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
          {recette && (
            <VignetteGateau gateau={recette.gateau} assiette ombre points={96} motifs={reglages.motifs} />
          )}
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
            onClick={() => aller({ nom: 'service', numero: prochain })}
          >
            <span className="mode-icone" aria-hidden="true">
              <IconeChaine />
            </span>
            <span>
              <span className="mode-titre">
                {debutant ? 'Prendre son premier service' : `Service ${prochain} — ${service(prochain).titre}`}
              </span>
              <span className="mode-detail">
                {debutant
                  ? 'Dix journées, trois objectifs chacune. On commence avec trois postes.'
                  : service(prochain).devise}
              </span>
            </span>
          </button>

          <button
            type="button"
            className="bouton bouton--fantome mode-carte"
            onClick={() => aller({ nom: 'services' })}
          >
            <span className="mode-icone" aria-hidden="true">
              <IconeCarte />
            </span>
            <span>
              <span className="mode-titre">Tous les services</span>
              <span className="mode-detail">
                {etoiles.obtenues} étoiles sur {etoiles.sur}. Chaque service se rejoue.
              </span>
            </span>
          </button>

          {nuit && (
            <button
              type="button"
              className="bouton bouton--menthe mode-carte"
              onClick={() => aller({ nom: 'nuit' })}
            >
              <span className="mode-icone" aria-hidden="true">
                <IconeChrono />
              </span>
              <span>
                <span className="mode-titre">La nuit blanche</span>
                <span className="mode-detail">
                  Trois minutes trente, les dix paliers à la suite.
                  {carnet.meilleureNuit > 0 && ` Record : ${carnet.meilleureNuit.toLocaleString('fr-FR')}.`}
                </span>
              </span>
            </button>
          )}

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
          <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'reglages' })}>
            Réglages
          </button>
        </div>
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

function IconeCarte() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40">
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}${c}`}
            x={5 + c * 11}
            y={5 + r * 11}
            width="9"
            height="9"
            rx="2.5"
            fill="rgba(74,33,48,0.28)"
            opacity={r * 3 + c < 5 ? 1 : 0.4}
          />
        )),
      )}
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
