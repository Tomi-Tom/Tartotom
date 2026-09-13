/**
 * Le carnet de recettes.
 *
 * Ce que le joueur y trouve n'a été écrit nulle part : chaque fiche est un
 * gâteau qu'il a réussi, redessiné depuis son code et renommé par la grammaire
 * de `nom.ts`. Un carnet de deux cents fiches tient donc en deux kilo-octets et
 * n'a coûté aucune ligne de contenu.
 *
 * Les douze recettes de la maison, elles, sont écrites à la main, et le carnet
 * les montre en creux tant qu'elles ne sont pas faites : c'est le seul objectif
 * du jeu qui ne soit pas un chiffre.
 */

import { useMemo, useState } from 'react';
import type { Carnet } from '@tartotom/engine';
import { RECETTES, badges, decoder, nommer, petitNom } from '@tartotom/engine';
import { LienArcade } from '@tombp/arcade';
import { IDENTIFIANT } from '../cartouche';
import type { Ecran } from '../ecrans';
import type { ReglagesJoueur } from '../stockage';
import { VignetteGateau } from './VignetteGateau';

interface Props {
  carnet: Carnet;
  reglages: ReglagesJoueur;
  aller: (ecran: Ecran) => void;
}

type Onglet = 'recettes' | 'maison' | 'badges';

export function CarnetEcran({ carnet, reglages, aller }: Props) {
  const [onglet, setOnglet] = useState<Onglet>('recettes');

  const fiches = useMemo(
    () =>
      carnet.codes
        .map((code) => ({ code, gateau: decoder(code) }))
        .filter((f): f is { code: string; gateau: NonNullable<ReturnType<typeof decoder>> } => f.gateau !== null)
        .reverse(),
    [carnet.codes],
  );

  const liste = useMemo(() => badges(carnet), [carnet]);

  return (
    <div className="page">
      <div className="barre">
        <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'accueil' })}>
          ← Accueil
        </button>
        <h2>Le carnet</h2>
        <LienArcade id={IDENTIFIANT} />
      </div>

      <div className="onglets-page" role="tablist" aria-label="Sections du carnet">
        <button
          type="button"
          role="tab"
          aria-selected={onglet === 'recettes'}
          className={`bouton ${onglet === 'recettes' ? 'bouton--principal' : 'bouton--fantome'}`}
          onClick={() => setOnglet('recettes')}
        >
          Recettes ({fiches.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={onglet === 'maison'}
          className={`bouton ${onglet === 'maison' ? 'bouton--principal' : 'bouton--fantome'}`}
          onClick={() => setOnglet('maison')}
        >
          La maison ({carnet.signatures.length}/{RECETTES.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={onglet === 'badges'}
          className={`bouton ${onglet === 'badges' ? 'bouton--principal' : 'bouton--fantome'}`}
          onClick={() => setOnglet('badges')}
        >
          Badges ({liste.filter((b) => b.obtenu).length}/{liste.length})
        </button>
      </div>

      <div className="defile">
        {onglet === 'recettes' && (
          <>
            {fiches.length === 0 ? (
              <div className="carte">
                <p style={{ margin: 0 }}>
                  Le carnet est vide. Il ne retient que les gâteaux <strong>parfaits</strong> —
                  conformes à la commande, et dorés. Un gâteau correct rapporte des points ; un
                  gâteau exact entre ici.
                </p>
              </div>
            ) : (
              <div className="grille-carnet">
                {fiches.map(({ code, gateau }) => (
                  <div key={code} className="fiche" title={nommer(gateau)}>
                    <div className="dessin">
                      <VignetteGateau gateau={gateau} points={52} motifs={reglages.motifs} />
                    </div>
                    <span className="nom">{petitNom(gateau)}</span>
                    <span className="code">{code}</span>
                    <button
                      type="button"
                      className="bouton bouton--fantome"
                      style={{ minHeight: 44, fontSize: '0.78rem', padding: '4px 8px' }}
                      onClick={() => aller({ nom: 'atelier', gateau })}
                    >
                      Ouvrir
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {onglet === 'maison' && (
          <div className="grille-carnet">
            {RECETTES.map((recette) => {
              const faite = carnet.signatures.includes(recette.cle);
              return (
                <div key={recette.cle} className="fiche" style={{ opacity: faite ? 1 : 0.62 }}>
                  <div className="dessin">
                    {faite ? (
                      <VignetteGateau gateau={recette.gateau} points={56} motifs={reglages.motifs} />
                    ) : (
                      <div className="fiche--vide" aria-hidden="true">
                        ?
                      </div>
                    )}
                  </div>
                  <span className="nom">{recette.nom}</span>
                  <span className="code" style={{ fontFamily: 'var(--texte)', lineHeight: 1.2 }}>
                    {faite ? recette.histoire : 'Pas encore réussie'}
                  </span>
                  {faite && (
                    <button
                      type="button"
                      className="bouton bouton--fantome"
                      style={{ minHeight: 44, fontSize: '0.78rem', padding: '4px 8px' }}
                      onClick={() => aller({ nom: 'atelier', gateau: recette.gateau })}
                    >
                      Ouvrir
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {onglet === 'badges' && (
          <div className="badges">
            {liste.map((badge) => (
              <div key={badge.cle} className={`badge${badge.obtenu ? ' badge--obtenu' : ''}`}>
                <span className="marque" aria-hidden="true">
                  {badge.obtenu ? '🏅' : '○'}
                </span>
                <span className="texte">
                  <span className="titre">{badge.nom}</span>
                  <span className="condition">{badge.condition}</span>
                  {!badge.obtenu && (
                    <span className="jauge">
                      <i style={{ width: `${Math.round(badge.avancement * 100)}%` }} />
                    </span>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
