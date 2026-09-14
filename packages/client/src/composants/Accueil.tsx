/**
 * La devanture : le dos de la boîte.
 *
 * Format commun de la collection — l'enseigne, un gâteau qui tourne, la
 * cartouche `TBP-011`, trois boutons : *Le service*, *L'atelier*, *Le carnet*,
 * et le lien retour vers la cartouche du rack. Le gabarit viendra de
 * `@tombp/arcade` (tâche 6.3) ; en attendant, l'écran est écrit au plus simple,
 * pour que ce gabarit le remplace pièce par pièce sans rien redessiner.
 *
 * Le gâteau de l'accueil n'est pas une illustration : c'est une des douze
 * recettes de la maison, tirée à l'ouverture de la page et redessinée par le
 * même code que la vitrine.
 *
 * Le bouton principal dit toujours **où l'on en est** — « Prendre le service 4 »
 * plutôt que « Jouer ». Et au premier lancement, la répétition est proposée
 * avant tout : trente secondes valent mieux que 1 122 mots.
 */

import { useMemo, useState } from 'react';
import type { Carnet } from '@tartotom/engine';
import {
  DERNIER_SERVICE,
  RECETTES,
  etoilesParService,
  nuitJouable,
  scoreBadges,
  service,
  serviceJouable,
  totalEtoiles,
} from '@tartotom/engine';
import { LienArcade, fiche } from '@tombp/arcade';
import { IDENTIFIANT } from '../cartouche';
import type { Ecran } from '../ecrans';
import type { ReglagesJoueur } from '../stockage';
import { useVolumePartage } from './useSon';
import { VignetteGateau } from './VignetteGateau';

interface Props {
  carnet: Carnet;
  reglages: ReglagesJoueur;
  aller: (ecran: Ecran) => void;
}

/** Le service à proposer : le premier ouvert qui n'a pas encore ses trois étoiles. */
export function serviceAProposer(carnet: Carnet): number {
  const etoiles = etoilesParService(carnet);
  for (let n = 1; n <= DERNIER_SERVICE; n += 1) {
    if (!serviceJouable(carnet, n)) break;
    if ((etoiles[n] ?? 0) < 3) return n;
  }
  return DERNIER_SERVICE;
}

/** La répétition a-t-elle été faite ? C'est le carnet qui s'en souvient. */
export function repetitionFaite(carnet: Carnet): boolean {
  return carnet.appris.includes('repetition');
}

export function Accueil({ carnet, reglages, aller }: Props) {
  const [rang, setRang] = useState(() => Math.floor(Math.random() * RECETTES.length));
  const recette = RECETTES[rang % RECETTES.length] ?? RECETTES[0];
  const badges = useMemo(() => scoreBadges(carnet), [carnet]);
  const etoiles = useMemo(() => totalEtoiles(etoilesParService(carnet)), [carnet]);
  const prochain = useMemo(() => serviceAProposer(carnet), [carnet]);
  const nuit = nuitJouable(carnet);
  const premiereFois = !repetitionFaite(carnet);
  // Le volume du jeu et celui du hub sont le même réglage, sous la même clé.
  useVolumePartage(reglages);
  const cartouche = fiche(IDENTIFIANT);

  return (
    <div className="page">
      <div className="barre">
        <LienArcade id={IDENTIFIANT} />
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
          <h1>{cartouche.title}</h1>
          <p>{cartouche.subtitle}</p>
          <span className="cartouche">{IDENTIFIANT}</span>
        </div>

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
        {/*
          * Le pitch vient du catalogue du paquet, et de nulle part ailleurs.
          *
          * Il était recopié à la main ici et dans le rack, ce qui a fait mentir
          * trois cartouches du hub sur le jeu qu'elles annonçaient. Une source
          * unique n'en est une que si tout le monde la lit.
          */}
        <p className="pitch">{cartouche.blurb}</p>

        {recette && (
          <p className="bandeau-record" style={{ marginTop: -8 }}>
            <strong style={{ fontFamily: 'var(--titre)' }}>{recette.nom}</strong> — {recette.histoire}
          </p>
        )}

        {premiereFois && (
          <button
            type="button"
            className="bouton bouton--valide bouton--grand"
            onClick={() => aller({ nom: 'repetition' })}
          >
            Apprendre en trente secondes
          </button>
        )}

        <nav className="menu" aria-label="Le dos de la boîte">
          <button
            type="button"
            className="bouton bouton--principal mode-carte"
            /*
             * Au tout premier lancement, ce bouton passe par la répétition.
             *
             * C'est le chemin, pas une barrière : la répétition dure trente
             * secondes et finit sur *Prendre le service 1*. L'écran d'aide de
             * v1 faisait l'inverse — 1 122 mots à côté du bouton, que personne
             * ne lisait, et un premier service joué sans savoir qu'une molette
             * appartient à la machine et non au gâteau. Qui veut sauter le fait
             * dès la première étape, par *Passer* — et on ne le lui redemande
             * plus jamais.
             */
            onClick={() =>
              aller(premiereFois ? { nom: 'repetition' } : { nom: 'service', numero: prochain })
            }
          >
            <span className="mode-icone" aria-hidden="true">
              <IconeChaine />
            </span>
            <span>
              <span className="mode-titre">Prendre le service {prochain}</span>
              <span className="mode-detail">
                {service(prochain).titre} — {service(prochain).devise}
              </span>
            </span>
          </button>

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

          <button
            type="button"
            className="bouton bouton--fantome mode-carte"
            onClick={() => aller({ nom: 'carnet' })}
          >
            <span className="mode-icone" aria-hidden="true">
              <IconeCarte />
            </span>
            <span>
              <span className="mode-titre">Le carnet</span>
              <span className="mode-detail">
                {carnet.codes.length} recette{carnet.codes.length > 1 ? 's' : ''} trouvée
                {carnet.codes.length > 1 ? 's' : ''}, {carnet.signatures.length} des douze de la maison.
              </span>
            </span>
          </button>
        </nav>

        <div className="menu-secondaire">
          <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'services' })}>
            Tous les services · {etoiles.obtenues}/{etoiles.sur} ★
          </button>
          {nuit && (
            <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'nuit' })}>
              La nuit blanche
            </button>
          )}
          {!premiereFois && (
            <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'repetition' })}>
              Revoir la répétition
            </button>
          )}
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

function IconeAtelier() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" {...TRAIT}>
      <path d="M8 31h24l-2-9H10z" />
      <path d="M12 22c0-5 3.4-8 8-8s8 3 8 8" />
      <circle cx="20" cy="9" r="2.6" />
    </svg>
  );
}
