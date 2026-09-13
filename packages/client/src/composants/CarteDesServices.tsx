/**
 * La carte des services : dix vignettes en file sur le trottoir.
 *
 * C'est l'écran de la raison de revenir. Une **file**, pas une grille : elle se
 * lit de gauche à droite comme le tapis, et elle dit la progression sans un
 * mot — les vignettes ouvertes, puis la première fermée, puis la nuit blanche
 * au bout, verrouillée jusqu'à douze étoiles.
 *
 * Chaque vignette dit trois choses : son numéro, ce que le service apporte de
 * neuf, combien d'étoiles on y a gagné. Les objectifs se lisent en la
 * choisissant, dans le panneau du dessous.
 *
 * Les étoiles acquises sont en `--laiton-vitrine` sur la crème (5,3:1), jamais
 * en `--laiton` (2,06:1 mesuré à l'audit, alors que `palette.test.ts`
 * l'affirmait sous 3:1 en test) : le seul signal de progression du jeu doit se
 * voir.
 */

import { useState } from 'react';
import type { Carnet } from '@tartotom/engine';
import {
  ETOILES_POUR_LA_NUIT,
  SERVICES,
  etoilesParService,
  evaluer,
  nuitJouable,
  palier,
  serviceJouable,
  totalEtoiles,
} from '@tartotom/engine';
import { LienArcade } from '@tombp/arcade';
import { IDENTIFIANT } from '../cartouche';
import type { Ecran } from '../ecrans';

interface Props {
  carnet: Carnet;
  aller: (ecran: Ecran) => void;
}

const BILAN_VIDE = { termine: false, livrees: 0, parfaits: 0, faches: 0, jetes: 0, score: 0 };

/** Trois étoiles, les acquises pleines : annoncées en texte, jamais par la seule couleur. */
export function EtoilesPetites({ combien }: { combien: number }) {
  return (
    <span className="etoiles-petites" role="img" aria-label={`${combien} étoile${combien > 1 ? 's' : ''} sur 3`}>
      {[0, 1, 2].map((i) => (
        <span key={i} aria-hidden="true" className={`etoile-petite${i < combien ? ' etoile--acquise' : ''}`}>
          ★
        </span>
      ))}
    </span>
  );
}

export function CarteDesServices({ carnet, aller }: Props) {
  const etoiles = etoilesParService(carnet);
  const total = totalEtoiles(etoiles);
  const nuit = nuitJouable(carnet);
  const [choisi, setChoisi] = useState<number>(() => {
    const premierSansTroisEtoiles = SERVICES.find(
      (s) => serviceJouable(carnet, s.numero) && (etoiles[s.numero] ?? 0) < 3,
    );
    return premierSansTroisEtoiles?.numero ?? SERVICES.length;
  });
  const service = SERVICES[choisi - 1] ?? SERVICES[0];

  return (
    <div className="page">
      <div className="barre">
        <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'accueil' })}>
          ← Accueil
        </button>
        <h2>Les services</h2>
        <LienArcade id={IDENTIFIANT} />
      </div>

      <p className="bandeau-record" style={{ textAlign: 'center', margin: 0 }}>
        <strong>
          {total.obtenues} / {total.sur}
        </strong>{' '}
        étoiles
        {!nuit && <> · la nuit blanche s’ouvre à {ETOILES_POUR_LA_NUIT}</>}
      </p>

      <ol className="trottoir" aria-label="Les dix services, dans l’ordre">
        {SERVICES.map((s) => {
          const gagnees = etoiles[s.numero] ?? 0;
          const jouable = serviceJouable(carnet, s.numero);
          return (
            <li key={s.numero}>
              <button
                type="button"
                className={`service-vignette${jouable ? '' : ' service-vignette--fermee'}${
                  gagnees === 3 ? ' service-vignette--parfaite' : ''
                }${choisi === s.numero ? ' service-vignette--choisie' : ''}`}
                aria-disabled={!jouable}
                aria-pressed={choisi === s.numero}
                onClick={() => setChoisi(s.numero)}
              >
                <span className="service-numero">{jouable ? s.numero : '🔒'}</span>
                <span className="service-titre">
                  <strong>{s.titre}</strong>
                  <em>{jouable ? s.devise : 'Une étoile au service précédent l’ouvrira.'}</em>
                </span>
                <EtoilesPetites combien={gagnees} />
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            className={`service-vignette service-vignette--nuit${nuit ? '' : ' service-vignette--fermee'}`}
            aria-disabled={!nuit}
            onClick={() => nuit && aller({ nom: 'nuit' })}
          >
            <span className="service-numero">{nuit ? '∞' : '🔒'}</span>
            <span className="service-titre">
              <strong>La nuit blanche</strong>
              <em>
                {nuit
                  ? 'Trois minutes trente, les dix paliers à la suite. Le score est le seul juge.'
                  : `Douze étoiles pour y avoir droit. Il vous en manque ${Math.max(0, ETOILES_POUR_LA_NUIT - total.obtenues)}.`}
              </em>
            </span>
          </button>
        </li>
      </ol>

      {service && (
        <section className="carte service-detail" aria-label={`Service ${service.numero}`}>
          <h3 style={{ margin: 0 }}>
            Service {service.numero} — {service.titre}
          </h3>
          <ul className="objectifs">
            {evaluer(service, BILAN_VIDE).objectifs.map((o) => (
              <li key={o.cle} className="objectif">
                <span className="objectif-marque" aria-hidden="true">
                  ★
                </span>
                <span className="objectif-texte">{o.texte}</span>
              </li>
            ))}
          </ul>
          <p className="service-technique">
            {palier(service.numero).postes.length} postes · {palier(service.numero).formes.length} moules ·{' '}
            {palier(service.numero).parfums.length} parfums · {palier(service.numero).simultanes} moules à la fois
            {(carnet.services[service.numero]?.score ?? 0) > 0 &&
              ` · meilleur score ${carnet.services[service.numero]?.score.toLocaleString('fr-FR')}`}
          </p>
          <button
            type="button"
            className="bouton bouton--principal"
            disabled={!serviceJouable(carnet, service.numero)}
            onClick={() => aller({ nom: 'service', numero: service.numero })}
            style={{ width: '100%' }}
          >
            {(etoiles[service.numero] ?? 0) > 0 ? 'Refaire ce service' : `Prendre le service ${service.numero}`}
          </button>
        </section>
      )}
    </div>
  );
}
