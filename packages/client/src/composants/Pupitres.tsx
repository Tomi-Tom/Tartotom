/**
 * Le tableau de commande.
 *
 * ## Ce qui a changé, et pourquoi
 *
 * Les sept postes se partageaient un **guichet unique** : un seul pupitre à
 * l'écran, choisi automatiquement, remplacé sans prévenir. Trois défauts en
 * découlaient, tous mesurés :
 *
 * — la moitié d'un service se jouait avec au moins une urgence invisible, les
 *   trois postes d'action réclamant souvent ensemble ;
 * — le bouton *Défourner* était absent de l'écran pendant 62 % de la fenêtre
 *   dorée, c'est-à-dire pendant le seul geste qui décide de la qualité ;
 * — chaque poste ayant un nombre de boutons différent, le bas de page changeait
 *   de hauteur seize fois en vingt secondes, et le tapis sautait de 132 px.
 *
 * La correction n'est pas un réglage, c'est une séparation. **Ce qui a une
 * échéance est toujours là ; ce qui peut attendre se replie.**
 *
 * — Les trois postes d'**action** — verser, défourner, décorer — occupent trois
 *   rangées permanentes. Rien ne bascule, rien ne bouge, tout est atteignable.
 * — Les quatre **molettes** — moule, garniture, glaçage, finition — tiennent
 *   dans une barre de pastilles qui montre en permanence ce que la machine
 *   porte, et qui déplie son choix quand on la touche. Elles gardent leur
 *   position par définition : elles n'ont jamais eu besoin d'être ouvertes.
 *
 * Chaque rangée d'action porte sa propre jauge d'échéance, à sa place : le
 * joueur voit combien de tapis il reste à ce poste-là sans lever les yeux.
 */

import { useEffect, useRef } from 'react';
import type {
  Chaine,
  Decor,
  Finition,
  Forme,
  Garniture,
  Glacage,
  Parfum,
  Piece,
  Poste,
} from '@tartopom/engine';
import {
  DECORS,
  DECOR_COURT,
  FINITIONS,
  GARNITURE_TEINTES,
  MAISON,
  MOTIF_PARFUM,
  nomFinition,
  nomForme,
  nomGarniture,
  nomParfum,
  repereDe,
  teintesDe,
} from '@tartopom/engine';
import {
  actionsOuvertes,
  cibleDuPoste,
  margeDuPoste,
  molettesOuvertes,
  remedeImminent,
  utile,
} from '../conseil';
import { dessinerVignetteDecor } from '../rendu/gateau';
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
  actions: ActionsPupitre;
  /** La molette dont le choix est déplié, ou `null`. */
  molette: Poste | null;
  ouvrirMolette: (poste: Poste | null) => void;
  motifs: boolean;
  libelles: boolean;
}

function Pastille({
  couleur,
  motif,
  icone,
}: {
  couleur: string;
  motif?: string;
  icone?: React.ReactNode;
}) {
  return (
    <span className="choix-pastille" style={{ background: couleur }} aria-hidden="true">
      {icone ?? (motif ? <span className="choix-motif">{motif}</span> : null)}
    </span>
  );
}

/**
 * La pastille d'un décor : **le décor lui-même**, peint par le code du gâteau.
 *
 * Les huit boutons ne montraient qu'un aplat de teinte, et trois paires y
 * étaient jumelles — pépites contre copeaux, vermicelles contre cœurs, perles
 * contre bougie. Le pupitre ne renseignait donc que par son texte, et, ce qui
 * est pire, **il ne ressemblait pas à ce qu'il posait** : on pouvait jouer dix
 * services sans jamais savoir à quoi ressemble une noisette de Tartopom.
 *
 * Le dessin est le même que celui du gâteau, par construction : il ne peut plus
 * diverger, puisque c'est la même fonction.
 */
function VignetteDecor({ decor }: { decor: Decor }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const taille = 26;
    canvas.width = taille * dpr;
    canvas.height = taille * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dessinerVignetteDecor(ctx, decor, taille);
  }, [decor]);

  return <canvas ref={ref} width={26} height={26} style={{ width: 26, height: 26 }} aria-hidden="true" />;
}

function Choix({
  actif,
  couleur,
  libelle,
  onClick,
  desactive,
  icone,
  motif,
  libelles,
}: {
  actif?: boolean;
  couleur: string;
  libelle: string;
  onClick: () => void;
  desactive?: boolean;
  icone?: React.ReactNode;
  motif?: string;
  libelles: boolean;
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
      <Pastille couleur={couleur} {...(motif ? { motif } : {})} {...(icone ? { icone } : {})} />
      {libelles && <span>{libelle}</span>}
    </button>
  );
}

/**
 * La jauge d'échéance d'un poste d'action.
 *
 * Elle est **sur la rangée du poste**, et pas ailleurs : on regarde le bouton
 * qu'on va presser, pas un cadran posé dans un coin. Vide quand rien n'est sous
 * la main, pleine à l'entrée du moule dans la zone.
 */
function Echeance({ part }: { part: number | null }) {
  if (part === null) return <span className="echeance echeance--vide" aria-hidden="true" />;
  return (
    <span className={`echeance${part < 0.34 ? ' echeance--courte' : ''}`} aria-hidden="true">
      <i style={{ width: `${Math.round(part * 100)}%` }} />
    </span>
  );
}

/** Ce que la rangée dit d'elle-même, à droite de son nom. */
function etatDeLAction(poste: Poste, cible: Piece | undefined): string {
  if (!cible) return '—';
  switch (poste) {
    case 'pate': {
      const voulu = cible.commande.gateau.couches.length;
      const fait = cible.gateau.couches.length;
      const suivant = cible.commande.gateau.couches[fait];
      // Le compteur affichait le plafond du jeu — « 0/3 » sur une commande à un
      // étage — donc la seule information chiffrée du poste le plus pressé
      // désignait la mauvaise cible.
      return suivant ? `${fait}/${voulu} · ${nomParfum(suivant)}` : `${fait}/${voulu}`;
    }
    case 'four':
      return 'à défourner';
    case 'decor': {
      const voulus = cible.commande.gateau.decors;
      const enTrop = cible.gateau.decors.filter((d) => !voulus.includes(d));
      if (enTrop.length > 0) return `${enTrop.length} en trop`;
      const manquent = voulus.filter((d) => !cible.gateau.decors.includes(d));
      return manquent.length === 0 ? 'complet' : `${manquent.length} à poser`;
    }
    default:
      return '—';
  }
}

function RangeeAction({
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
  const cible = cibleDuPoste(chaine, poste);
  const presse = utile(chaine, poste);
  const signe = (parfum: Parfum) => (motifs ? MOTIF_PARFUM[parfum] : undefined);

  return (
    <div className={`rangee rangee--${poste}${presse ? ' rangee--pressee' : ''}`}>
      <div className="rangee-tete">
        <span className="rangee-nom">{repereDe(poste).titre}</span>
        <Echeance part={margeDuPoste(chaine, poste)} />
        <span className="rangee-etat">{etatDeLAction(poste, cible)}</span>
      </div>

      {poste === 'pate' && (
        <div className="grille-choix">
          {p.parfums.map((parfum) => {
            const motif = signe(parfum);
            return (
              <Choix
                key={parfum}
                couleur={teintesDe(parfum).mie}
                libelle={nomParfum(parfum)}
                {...(motif ? { motif } : {})}
                libelles={libelles}
                desactive={!cible}
                onClick={() => actions.verser(parfum)}
              />
            );
          })}
        </div>
      )}

      {poste === 'four' && (
        <div className="grille-choix grille-choix--large">
          <button
            type="button"
            className="choix choix--action"
            disabled={!cible}
            onClick={() => actions.defourner()}
          >
            {cible ? 'Défourner' : 'Le four est vide'}
          </button>
        </div>
      )}

      {poste === 'decor' && (
        <div className="grille-choix">
          {DECORS.filter((d) => p.decors.includes(d)).map((decor) => (
            <Choix
              key={decor}
              actif={cible?.gateau.decors.includes(decor) ?? false}
              couleur={MAISON.vitrineSombre}
              icone={<VignetteDecor decor={decor} />}
              libelle={DECOR_COURT[decor]}
              libelles={libelles}
              desactive={!cible}
              onClick={() => actions.decorer(decor)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Ce que porte une molette en ce moment : sa couleur, et son nom. */
function valeurDeLaMolette(
  chaine: Chaine,
  poste: Poste,
): { couleur: string; texte: string; icone?: React.ReactNode; motif?: string } {
  const r = chaine.reglages;
  switch (poste) {
    case 'moule':
      return {
        couleur: '#d8dee0',
        texte: nomForme(r.moule),
        icone: <FormeIcone forme={r.moule} couleur="#3a4042" />,
      };
    case 'garniture':
      return {
        couleur: r.garniture === 'aucune' ? '#e9e2d6' : GARNITURE_TEINTES[r.garniture],
        texte:
          r.garniture === 'aucune' ? 'sans' : nomGarniture(r.garniture).replace(/^à la |^au /, ''),
      };
    case 'glacage':
      return {
        couleur: r.glacage === 'aucun' ? '#e9e2d6' : teintesDe(r.glacage).glacage,
        texte: r.glacage === 'aucun' ? 'sans' : nomParfum(r.glacage),
        ...(r.glacage === 'aucun' ? {} : { motif: MOTIF_PARFUM[r.glacage] }),
      };
    default:
      return { couleur: '#ffe3ee', texte: nomFinition(r.finition) };
  }
}

function ChoixDeLaMolette({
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

  if (poste === 'moule') {
    return (
      <div className="grille-choix">
        {p.formes.map((forme) => (
          <Choix
            key={forme}
            actif={chaine.reglages.moule === forme}
            couleur="#d8dee0"
            icone={<FormeIcone forme={forme} couleur="#3a4042" />}
            libelle={nomForme(forme)}
            libelles={libelles}
            onClick={() => actions.reglerMoule(forme)}
          />
        ))}
      </div>
    );
  }

  if (poste === 'garniture') {
    return (
      <div className="grille-choix">
        {p.garnitures.map((garniture) => (
          <Choix
            key={garniture}
            actif={chaine.reglages.garniture === garniture}
            couleur={garniture === 'aucune' ? '#e9e2d6' : GARNITURE_TEINTES[garniture]}
            libelle={
              garniture === 'aucune' ? 'sans' : nomGarniture(garniture).replace(/^à la |^au /, '')
            }
            libelles={libelles}
            onClick={() => actions.reglerGarniture(garniture)}
          />
        ))}
      </div>
    );
  }

  if (poste === 'glacage') {
    return (
      <div className="grille-choix">
        {p.glacages.map((glacage) => (
          <Choix
            key={glacage}
            actif={chaine.reglages.glacage === glacage}
            couleur={glacage === 'aucun' ? '#e9e2d6' : teintesDe(glacage).glacage}
            libelle={glacage === 'aucun' ? 'sans' : nomParfum(glacage)}
            {...(glacage === 'aucun' || !motifs ? {} : { motif: MOTIF_PARFUM[glacage] })}
            libelles={libelles}
            onClick={() => actions.reglerGlacage(glacage)}
          />
        ))}
      </div>
    );
  }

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
}

function IconeFinition({ finition }: { finition: Finition }) {
  if (finition === 'lisse') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="10" width="18" height="4" rx="2" fill="#8a5636" />
      </svg>
    );
  }
  if (finition === 'ondule') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M2 12q3-5 6 0t6 0 6 0"
          stroke="#8a5636"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 9h18v3H3z" fill="#8a5636" />
      <path d="M6 12v5a1.6 1.6 0 003.2 0v-5zM14 12v7a1.6 1.6 0 003.2 0v-7z" fill="#8a5636" />
    </svg>
  );
}

export function Pupitres({ chaine, actions, molette, ouvrirMolette, motifs, libelles }: Props) {
  const molettes = molettesOuvertes(chaine);
  const rangees = actionsOuvertes(chaine);
  const ouverte = molette && molettes.includes(molette) ? molette : null;
  const remede = remedeImminent(chaine);

  return (
    <div className="tableau-commande">
      {ouverte && (
        <div className="molette-choix">
          <div className="rangee-tete">
            <span className="rangee-nom">{repereDe(ouverte).titre}</span>
            <span className="rangee-etat">{repereDe(ouverte).aide}</span>
            <button
              type="button"
              className="molette-fermer"
              onClick={() => ouvrirMolette(null)}
              aria-label="Refermer le choix"
            >
              ✕
            </button>
          </div>
          <ChoixDeLaMolette
            chaine={chaine}
            poste={ouverte}
            actions={actions}
            motifs={motifs}
            libelles={libelles}
          />
        </div>
      )}

      <div className="molettes" role="group" aria-label="Réglages de la machine">
        {molettes.map((poste) => {
          const v = valeurDeLaMolette(chaine, poste);
          const fautive = remede?.poste === poste ? remede : null;
          return (
            <button
              key={poste}
              type="button"
              className={`molette${ouverte === poste ? ' molette--ouverte' : ''}${
                fautive ? ' molette--fautive' : ''
              }`}
              aria-expanded={ouverte === poste}
              onClick={() => ouvrirMolette(ouverte === poste ? null : poste)}
            >
              <Pastille
                couleur={v.couleur}
                {...(v.motif && motifs ? { motif: v.motif } : {})}
                {...(v.icone ? { icone: v.icone } : {})}
              />
              <span className="molette-texte">
                <span className="molette-nom">{repereDe(poste).court}</span>
                {/*
                  Le remède plutôt que le reproche : la valeur en cours barrée,
                  et à côté celle que le moule qui arrive demande. Dire seulement
                  qu'on a tort obligerait à retourner lire la carte, c'est-à-dire
                  à faire le travail qu'on n'a précisément plus le temps de faire.
                */}
                {fautive ? (
                  <span className="molette-valeur molette-remede">
                    <s>{v.texte}</s> → <b>{fautive.voulu}</b>
                  </span>
                ) : (
                  <span className="molette-valeur">{v.texte}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {rangees.map((poste) => (
        <RangeeAction
          key={poste}
          chaine={chaine}
          poste={poste}
          actions={actions}
          motifs={motifs}
          libelles={libelles}
        />
      ))}
    </div>
  );
}
