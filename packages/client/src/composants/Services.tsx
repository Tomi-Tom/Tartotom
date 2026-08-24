/**
 * La carte des services.
 *
 * C'est l'écran qui manquait le plus à la première version : sans lui, le jeu
 * n'avait qu'une longue partie sans fin, donc aucun endroit où revenir, aucune
 * raison de rejouer un niveau, et aucune trace de ce qu'on avait déjà fait.
 *
 * Chaque carte dit trois choses et pas une de plus : ce que le service apporte
 * de neuf, combien d'étoiles on y a gagné, et s'il est ouvert. Les objectifs,
 * eux, se lisent en le déployant — les afficher tous d'un coup ferait une page
 * de trente lignes qu'on ne lit pas.
 */

import { useState } from 'react';
import type { Carnet } from '@tartopom/engine';
import {
  DERNIER_SERVICE,
  ETOILES_POUR_LA_NUIT,
  SERVICES,
  etoilesParService,
  evaluer,
  nuitJouable,
  palier,
  serviceJouable,
  totalEtoiles,
} from '@tartopom/engine';
import type { Ecran } from '../ecrans';
import { LienHub } from './LienHub';

interface Props {
  carnet: Carnet;
  aller: (ecran: Ecran) => void;
}

const BILAN_VIDE = {
  termine: false,
  livrees: 0,
  parfaits: 0,
  faches: 0,
  jetes: 0,
  score: 0,
};

function Etoiles({ combien }: { combien: number }) {
  return (
    <span className="etoiles-petites" aria-label={`${combien} étoile${combien > 1 ? 's' : ''} sur 3`}>
      {[0, 1, 2].map((i) => (
        <span key={i} aria-hidden="true" style={{ opacity: i < combien ? 1 : 0.22 }}>
          ★
        </span>
      ))}
    </span>
  );
}

export function Services({ carnet, aller }: Props) {
  const [ouvert, setOuvert] = useState<number | null>(null);
  const etoiles = etoilesParService(carnet);
  const total = totalEtoiles(etoiles);
  const nuit = nuitJouable(carnet);

  return (
    <div className="page">
      <div className="barre">
        <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'accueil' })}>
          ← Accueil
        </button>
        <h2>Les services</h2>
        <LienHub discret />
      </div>

      <p className="bandeau-record" style={{ textAlign: 'center', margin: 0 }}>
        <strong>
          {total.obtenues} / {total.sur}
        </strong>{' '}
        étoiles
        {!nuit && (
          <>
            {' '}
            · la nuit blanche s’ouvre à {ETOILES_POUR_LA_NUIT}
          </>
        )}
      </p>

      <div className="defile">
        <div className="grille-services">
          {SERVICES.map((s) => {
            const gagnees = etoiles[s.numero] ?? 0;
            const jouable = serviceJouable(carnet, s.numero);
            const deploye = ouvert === s.numero;
            const p = palier(s.numero);
            const { objectifs } = evaluer(s, BILAN_VIDE);

            return (
              <div
                key={s.numero}
                className={`service-carte${jouable ? '' : ' service-carte--fermee'}${
                  gagnees === 3 ? ' service-carte--parfaite' : ''
                }`}
              >
                <button
                  type="button"
                  className="service-tete"
                  onClick={() => setOuvert(deploye ? null : s.numero)}
                  aria-expanded={deploye}
                >
                  <span className="service-numero">{jouable ? s.numero : '🔒'}</span>
                  <span className="service-titre">
                    <strong>{s.titre}</strong>
                    <em>{jouable ? s.devise : 'Une étoile au service précédent l’ouvrira.'}</em>
                  </span>
                  <Etoiles combien={gagnees} />
                </button>

                {deploye && (
                  <div className="service-detail">
                    <ul className="objectifs">
                      {objectifs.map((o) => (
                        <li key={o.cle} className="objectif">
                          <span className="objectif-marque" aria-hidden="true">
                            ★
                          </span>
                          <span className="objectif-texte">{o.texte}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="service-technique">
                      {p.postes.length} poste{p.postes.length > 1 ? 's' : ''} · {p.formes.length} moules ·{' '}
                      {p.parfums.length} parfums · {p.simultanes} moule
                      {p.simultanes > 1 ? 's' : ''} à la fois
                      {p.memoire < 1 && ' · la carte se retourne'}
                    </p>
                    {(carnet.services[s.numero]?.score ?? 0) > 0 && (
                      <p className="service-technique">
                        Meilleur score : {carnet.services[s.numero]?.score.toLocaleString('fr-FR')}
                      </p>
                    )}
                    <button
                      type="button"
                      className="bouton bouton--principal"
                      disabled={!jouable}
                      onClick={() => aller({ nom: 'service', numero: s.numero })}
                      style={{ width: '100%' }}
                    >
                      {gagnees > 0 ? 'Refaire ce service' : 'Prendre le service'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className={`service-carte service-nuit${nuit ? '' : ' service-carte--fermee'}`}>
          <div className="service-tete" style={{ cursor: 'default' }}>
            <span className="service-numero">{nuit ? '∞' : '🔒'}</span>
            <span className="service-titre">
              <strong>La nuit blanche</strong>
              <em>
                {nuit
                  ? 'Trois minutes trente, les dix paliers à la suite, aucun filet. Le score est le seul juge.'
                  : `Il faut ${ETOILES_POUR_LA_NUIT} étoiles pour y avoir droit. Il vous en manque ${Math.max(
                      0,
                      ETOILES_POUR_LA_NUIT - total.obtenues,
                    )}.`}
              </em>
            </span>
          </div>
          {nuit && (
            <div className="service-detail">
              {carnet.meilleureNuit > 0 && (
                <p className="service-technique">
                  Record : {carnet.meilleureNuit.toLocaleString('fr-FR')} points
                </p>
              )}
              <button
                type="button"
                className="bouton bouton--valide"
                onClick={() => aller({ nom: 'nuit' })}
                style={{ width: '100%' }}
              >
                Ouvrir la nuit
              </button>
            </div>
          )}
        </div>

        {total.obtenues >= DERNIER_SERVICE && (
          <p className="bandeau-record" style={{ textAlign: 'center' }}>
            Les recettes de la maison tombent d’autant plus souvent que le service est haut :
            le carnet se remplit surtout aux derniers.
          </p>
        )}
      </div>
    </div>
  );
}
