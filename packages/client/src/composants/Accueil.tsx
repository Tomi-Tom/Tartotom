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
          <span className="pastille pastille--laiton">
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

        {/*
          La devanture est **allumée** : c'est la loi de l'identité, tout ce qui
          se regarde est de la vitrine. Le bouton portait un `background: none`
          en ligne, qui effaçait le dégradé de la classe et laissait le gâteau
          flotter sur le bois — joli par accident, mais faux par principe, et
          surtout privé du seul contraste qui fait ressortir un chocolat.
        */}
        <button
          type="button"
          className="vitrine-accueil"
          onClick={() => setRang((r) => r + 1)}
          title="Voir une autre recette de la maison"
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
            className="bouton bouton--principal mode-carte"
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
              className="bouton bouton--valide mode-carte"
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
            className="bouton bouton--doux mode-carte"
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

/*
 * Les quatre icônes sont dessinées **au trait**, dans la couleur du texte de
 * leur bouton.
 *
 * Elles étaient peintes en blanc opaque, à l'époque où tous les boutons étaient
 * crème : sur le laiton et sur le noyer, elles avaient purement disparu. Le
 * trait à `currentColor` règle le cas une fois pour toutes — l'icône suit son
 * bouton où qu'on la pose, et elle est du même registre que les jetons du
 * tapis, qui sont cernés eux aussi.
 */
const TRAIT = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

function IconeChaine() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" {...TRAIT}>
      <rect x="3" y="27" width="34" height="7" rx="3.5" />
      <path d="M11 22h18v-6H11z" />
      <path d="M14 16v-4h12v4" />
      <circle cx="20" cy="9" r="2.6" />
    </svg>
  );
}

function IconeCarte() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" {...TRAIT}>
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect key={`${r}${c}`} x={6 + c * 10} y={6 + r * 10} width="8" height="8" rx="2" />
        )),
      )}
    </svg>
  );
}

function IconeChrono() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" {...TRAIT}>
      <circle cx="20" cy="23" r="12" />
      <path d="M16 6h8" />
      <path d="M20 15v8l5 3" />
    </svg>
  );
}

function IconeAtelier() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" {...TRAIT}>
      <path d="M8 31h24l-2-9H10z" />
      <path d="M12 22c0-5 3.4-8 8-8s8 3 8 8" />
      <circle cx="20" cy="9" r="2.6" />
    </svg>
  );
}
