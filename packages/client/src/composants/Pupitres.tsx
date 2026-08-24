/**
 * Les pupitres : tout ce sur quoi on appuie.
 *
 * Un pupitre par poste ouvert. Sur un grand écran ils sont tous là, comme un
 * vrai tableau de commande ; sur un téléphone il n'y en a qu'un, choisi par
 * `conseil.ts`, avec des onglets pour forcer.
 *
 * Chaque bouton porte deux informations que le canvas ne peut pas donner : ce
 * que la molette affiche **en ce moment** (l'état enfoncé), et si le poste peut
 * agir sur quelque chose (l'état désactivé). Un bouton grisé qui explique
 * pourquoi vaut mieux qu'un bouton vivant qui ne fait rien.
 */

import type { Chaine, Decor, Finition, Forme, Garniture, Glacage, Parfum, Poste } from '@tartopom/engine';
import {
  DECORS,
  DECOR_COURT,
  MOTIF_PARFUM,
  DECOR_TEINTES,
  ETAGES_MAX,
  FINITIONS,
  GARNITURE_TEINTES,
  nomFinition,
  nomForme,
  nomGarniture,
  nomParfum,
  pieceAuPoste,
  repereDe,
  teintesDe,
} from '@tartopom/engine';
import { utile } from '../conseil';
import { FormeIcone } from './FormeIcone';

export interface ActionsPupitre {
  reglerMoule: (forme: Forme) => void;
  reglerGarniture: (garniture: Garniture) => void;
  reglerGlacage: (glacage: Glacage) => void;
  reglerFinition: (finition: Finition) => void;
  verser: (parfum: Parfum) => void;
  defourner: () => void;
  decorer: (decor: Decor) => void;
}

interface Props {
  chaine: Chaine;
  poste: Poste;
  choisirPoste: (poste: Poste) => void;
  /** Vrai quand l'écran est assez large pour les montrer tous. */
  tout: boolean;
  actions: ActionsPupitre;
  /** Écrire le signe du parfum dans la pastille, en plus de sa couleur. */
  motifs: boolean;
  /** Écrire le nom sous chaque pastille. */
  libelles: boolean;
}

/**
 * Le poste a-t-il un moule sous la main en ce moment ?
 *
 * La règle vient de `conseil.ts` et n'est pas recopiée ici : c'est la même qui
 * décide du pupitre à montrer et de la signature de re-rendu, et deux copies
 * qui divergent donneraient un onglet qui clignote sur un bouton gris.
 */
function presse(chaine: Chaine, poste: Poste): boolean {
  return repereDe(poste).genre === 'action' && utile(chaine, poste);
}

/**
 * Un bouton de pupitre.
 *
 * Le libellé n'est jamais supprimé quand on le masque : il part dans
 * `aria-label`. Replier n'est pas supprimer — c'est la troisième loi de
 * `docs/mobile.md` de la collection, et elle vaut aussi pour un lecteur
 * d'écran.
 */
function Choix({
  actif,
  couleur,
  libelle,
  onClick,
  desactive,
  icone,
  motif,
  libelles = true,
}: {
  actif?: boolean;
  couleur?: string;
  libelle: string;
  onClick: () => void;
  desactive?: boolean;
  icone?: React.ReactNode;
  motif?: string;
  libelles?: boolean;
}) {
  return (
    <button
      type="button"
      className={`choix${libelles ? '' : ' choix--muet'}`}
      aria-pressed={actif ?? false}
      aria-label={libelles ? undefined : libelle}
      disabled={desactive ?? false}
      onClick={onClick}
    >
      <span
        className="choix-pastille"
        style={{ background: couleur ?? 'rgba(74,33,48,0.1)' }}
        aria-hidden="true"
      >
        {icone ?? (motif ? <span className="choix-motif">{motif}</span> : null)}
      </span>
      {libelles && <span>{libelle}</span>}
    </button>
  );
}

function CorpsPupitre({
  chaine,
  poste,
  actions,
  motifs,
  libelles,
}: {
  chaine: Chaine;
  poste: Poste;
  actions: ActionsPupitre;
  motifs: boolean;
  libelles: boolean;
}) {
  const p = chaine.palier;
  const signe = (parfum: Parfum) => (motifs ? MOTIF_PARFUM[parfum] : undefined);

  switch (poste) {
    case 'moule':
      return (
        <div className="grille-choix">
          {p.formes.map((forme) => (
            <Choix
              key={forme}
              actif={chaine.reglages.moule === forme}
              couleur="#eef2f4"
              icone={<FormeIcone forme={forme} couleur="#3f484e" />}
              libelle={nomForme(forme)}
              libelles={libelles}
              onClick={() => actions.reglerMoule(forme)}
            />
          ))}
        </div>
      );

    case 'pate': {
      const piece = pieceAuPoste(chaine, 'pate', (x) => x.gateau.couches.length >= ETAGES_MAX);
      return (
        <div className="grille-choix">
          {p.parfums.map((parfum) => (
            <Choix
              key={parfum}
              couleur={teintesDe(parfum).mie}
              libelle={nomParfum(parfum)}
              motif={signe(parfum)}
              libelles={libelles}
              desactive={!piece}
              onClick={() => actions.verser(parfum)}
            />
          ))}
        </div>
      );
    }

    case 'garniture':
      return (
        <div className="grille-choix">
          {p.garnitures.map((garniture) => (
            <Choix
              key={garniture}
              actif={chaine.reglages.garniture === garniture}
              couleur={garniture === 'aucune' ? '#e9e2d6' : GARNITURE_TEINTES[garniture]}
              libelle={garniture === 'aucune' ? 'sans' : nomGarniture(garniture).replace(/^à la |^au /, '')}
              libelles={libelles}
              onClick={() => actions.reglerGarniture(garniture)}
            />
          ))}
        </div>
      );

    case 'four': {
      const piece = pieceAuPoste(chaine, 'four', (x) => x.defourneA !== null);
      return (
        <div className="grille-choix grille-choix--large">
          <button
            type="button"
            className="choix choix--action"
            disabled={!piece}
            onClick={() => actions.defourner()}
          >
            {piece ? 'Défourner' : 'Le four est vide'}
          </button>
        </div>
      );
    }

    case 'glacage':
      return (
        <div className="grille-choix">
          {p.glacages.map((glacage) => (
            <Choix
              key={glacage}
              actif={chaine.reglages.glacage === glacage}
              couleur={glacage === 'aucun' ? '#e9e2d6' : teintesDe(glacage).glacage}
              libelle={glacage === 'aucun' ? 'sans' : nomParfum(glacage)}
              motif={glacage === 'aucun' ? undefined : signe(glacage)}
              libelles={libelles}
              onClick={() => actions.reglerGlacage(glacage)}
            />
          ))}
        </div>
      );

    case 'finition':
      return (
        <div className="grille-choix">
          {FINITIONS.filter((f) => p.finitions.includes(f)).map((finition) => (
            <Choix
              key={finition}
              actif={chaine.reglages.finition === finition}
              couleur="#ffe3ee"
              icone={<IconeFinition finition={finition} />}
              libelle={nomFinition(finition)}
              libelles={libelles}
              onClick={() => actions.reglerFinition(finition)}
            />
          ))}
        </div>
      );

    case 'decor': {
      const piece = pieceAuPoste(chaine, 'decor');
      const poses = piece?.gateau.decors ?? [];
      return (
        <div className="grille-choix">
          {DECORS.filter((d) => p.decors.includes(d)).map((decor) => (
            <Choix
              key={decor}
              actif={poses.includes(decor)}
              couleur={DECOR_TEINTES[decor]}
              libelle={DECOR_COURT[decor]}
              desactive={!piece}
              libelles={libelles}
              onClick={() => actions.decorer(decor)}
            />
          ))}
        </div>
      );
    }
  }
}

function IconeFinition({ finition }: { finition: Finition }) {
  if (finition === 'lisse') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="10" width="18" height="4" rx="2" fill="#c46f92" />
      </svg>
    );
  }
  if (finition === 'ondule') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 12q3-5 6 0t6 0 6 0" stroke="#c46f92" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 9h18v3H3z" fill="#c46f92" />
      <path d="M6 12v5a1.6 1.6 0 003.2 0v-5zM14 12v7a1.6 1.6 0 003.2 0v-7z" fill="#c46f92" />
    </svg>
  );
}

/** L'état du poste, en trois mots, à droite de son titre. */
function etatDuPoste(chaine: Chaine, poste: Poste): string {
  switch (poste) {
    case 'moule':
      return nomForme(chaine.reglages.moule);
    case 'pate': {
      const piece = pieceAuPoste(chaine, 'pate', (p) => p.gateau.couches.length >= ETAGES_MAX);
      if (!piece) return '—';
      return `${piece.gateau.couches.length}/${ETAGES_MAX} étages`;
    }
    case 'garniture':
      return chaine.reglages.garniture === 'aucune' ? 'sans' : chaine.reglages.garniture;
    case 'four': {
      const piece = pieceAuPoste(chaine, 'four', (p) => p.defourneA !== null);
      return piece ? 'au four' : '—';
    }
    case 'glacage':
      return chaine.reglages.glacage === 'aucun' ? 'sans' : nomParfum(chaine.reglages.glacage);
    case 'finition':
      return chaine.reglages.glacage === 'aucun' ? 'sans objet' : nomFinition(chaine.reglages.finition);
    case 'decor': {
      const piece = pieceAuPoste(chaine, 'decor');
      if (!piece) return '—';
      return piece.gateau.decors.length === 0 ? 'nu' : `${piece.gateau.decors.length} posé${piece.gateau.decors.length > 1 ? 's' : ''}`;
    }
  }
}

function UnPupitre({
  chaine,
  poste,
  actions,
  motifs,
  libelles,
}: {
  chaine: Chaine;
  poste: Poste;
  actions: ActionsPupitre;
  motifs: boolean;
  libelles: boolean;
}) {
  const repere = repereDe(poste);
  return (
    <div className="pupitre">
      <div className="pupitre-tete">
        <h3>{repere.titre}</h3>
        <span className="pupitre-etat">{etatDuPoste(chaine, poste)}</span>
      </div>
      <CorpsPupitre chaine={chaine} poste={poste} actions={actions} motifs={motifs} libelles={libelles} />
    </div>
  );
}

export function Pupitres({ chaine, poste, choisirPoste, tout, actions, motifs, libelles }: Props) {
  const ouverts = chaine.palier.postes;

  if (tout) {
    return (
      <div className="pupitres pupitres--tout">
        {ouverts.map((p) => (
          <UnPupitre key={p} chaine={chaine} poste={p} actions={actions} motifs={motifs} libelles={libelles} />
        ))}
      </div>
    );
  }

  return (
    <div className="pupitres">
      <div className="onglets" role="tablist" aria-label="Postes de la chaîne">
        {ouverts.map((p) => {
          const urgent = presse(chaine, p);
          return (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={p === poste}
              className={`onglet${urgent ? ' onglet--presse' : ''}`}
              onClick={() => choisirPoste(p)}
            >
              {repereDe(p).titre}
              {urgent && <span aria-hidden="true">●</span>}
            </button>
          );
        })}
      </div>
      <UnPupitre chaine={chaine} poste={poste} actions={actions} motifs={motifs} libelles={libelles} />
      <p className="pour-lecteur" aria-live="polite">
        {repereDe(poste).aide}
      </p>
    </div>
  );
}
