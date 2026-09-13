/**
 * Les réglages.
 *
 * Ils existaient dans le stockage depuis le premier jour, sans aucune interface
 * pour les toucher : un réglage qu'on ne peut pas régler n'est pas un réglage,
 * c'est une constante avec des prétentions.
 *
 * Deux d'entre eux ne sont pas du confort mais de l'accès. **Les motifs**
 * écrivent le signe de chaque parfum sur les pastilles *et* sur les gâteaux :
 * sans eux, le jeu demande de distinguer fraise de framboise et pistache de
 * citron à la seule couleur, ce qui le rend injouable à une personne sur douze.
 * **Le mode calme** coupe la secousse et les particules, pour qui le mouvement
 * gêne ; il est allumé d'office quand le système le demande.
 */

import { useState } from 'react';
import { useVolume } from '@tombp/arcade';
import type { Carnet } from '@tartotom/engine';
import { MOTIF_PARFUM, PARFUMS, nomParfum, teintesDe } from '@tartotom/engine';
import { LienArcade } from '@tombp/arcade';
import { IDENTIFIANT } from '../cartouche';
import type { Ecran } from '../ecrans';
import type { ReglagesJoueur } from '../stockage';

interface Props {
  reglages: ReglagesJoueur;
  majReglages: (r: ReglagesJoueur) => void;
  carnet: Carnet;
  effacerLeCarnet: () => void;
  aller: (ecran: Ecran) => void;
}

function Bascule({
  titre,
  detail,
  actif,
  onChange,
}: {
  titre: string;
  detail: string;
  actif: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      className={`bascule${actif ? ' bascule--active' : ''}`}
      role="switch"
      aria-checked={actif}
      onClick={() => onChange(!actif)}
    >
      <span className="bascule-texte">
        <strong>{titre}</strong>
        <em>{detail}</em>
      </span>
      <span className="bascule-piste" aria-hidden="true">
        <span className="bascule-pastille" />
      </span>
    </button>
  );
}

export function Reglages({ reglages, majReglages, carnet, effacerLeCarnet, aller }: Props) {
  const [confirmation, setConfirmation] = useState(false);
  /*
   * Le son est celui de la collection, pas celui de ce jeu.
   *
   * `useVolume()` tient la clé `tombp.volume`, partagée par les onze jeux et
   * par le rack. Le réglage propre au jeu est gardé en miroir pour qu'un
   * carnet déjà écrit ne mente pas, mais c'est la clé commune qui commande —
   * un joueur qui coupe le son ici le coupe partout, et c'est ce qu'il
   * demande.
   */
  const { volume, coupe, regler, basculer } = useVolume();
  const pourCent = Math.round(volume * 100);

  return (
    <div className="page">
      <div className="barre">
        <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'accueil' })}>
          ← Accueil
        </button>
        <h2>Réglages</h2>
        <LienArcade id={IDENTIFIANT} />
      </div>

      <div className="defile">
        <div className="regles">
          <section className="carte">
            <h3>Le son</h3>
            <Bascule
              titre="Musique et bruitages"
              detail="Tout est synthétisé : aucun fichier n’est chargé. Le réglage est celui de toute la collection."
              actif={!coupe}
              onChange={() => {
                basculer();
                majReglages({ ...reglages, son: coupe });
              }}
            />
            <label className="curseur">
              <span>Volume</span>
              <input
                type="range"
                min={0}
                max={100}
                value={pourCent}
                onChange={(e) => {
                  const v = Number(e.target.value) / 100;
                  regler(v);
                  majReglages({ ...reglages, volume: v, son: v > 0 });
                }}
              />
              <span className="curseur-valeur">{pourCent}</span>
            </label>
          </section>

          <section className="carte">
            <h3>Voir le jeu autrement</h3>
            <Bascule
              titre="Signes sur les parfums"
              detail="Un signe distinct par parfum, sur les boutons et sur les gâteaux — carte de commande comprise, sans quoi la comparaison serait impossible."
              actif={reglages.motifs}
              onChange={(motifs) => majReglages({ ...reglages, motifs })}
            />
            {reglages.motifs && (
              <div className="legende-motifs">
                {PARFUMS.map((p) => (
                  <span key={p} className="legende-motif">
                    <span className="choix-pastille" style={{ background: teintesDe(p).mie }}>
                      {MOTIF_PARFUM[p]}
                    </span>
                    {nomParfum(p)}
                  </span>
                ))}
              </div>
            )}
            <Bascule
              titre="Mode calme"
              detail="Coupe la secousse de l’écran, les particules et le défilement du tapis. Le jeu reste identique."
              actif={reglages.calme}
              onChange={(calme) => majReglages({ ...reglages, calme })}
            />
            <Bascule
              titre="Noms sous les pastilles"
              detail="Écrit le nom de chaque choix sous sa couleur. À couper si l’on préfère des boutons plus grands."
              actif={reglages.libelles}
              onChange={(libelles) => majReglages({ ...reglages, libelles })}
            />
          </section>

          <section className="carte">
            <h3>Le carnet</h3>
            <p style={{ margin: '0 0 10px' }}>
              {carnet.codes.length} recette{carnet.codes.length > 1 ? 's' : ''} ·{' '}
              {Object.keys(carnet.services).length} service
              {Object.keys(carnet.services).length > 1 ? 's' : ''} joué
              {Object.keys(carnet.services).length > 1 ? 's' : ''} · {carnet.livrees} gâteau
              {carnet.livrees > 1 ? 'x' : ''} livré{carnet.livrees > 1 ? 's' : ''}. Tout est gardé
              dans ce navigateur, et nulle part ailleurs.
            </p>
            {confirmation ? (
              <div className="panneau-actions">
                <button
                  type="button"
                  className="bouton bouton--danger"
                  onClick={() => {
                    effacerLeCarnet();
                    setConfirmation(false);
                  }}
                >
                  Oui, tout effacer
                </button>
                <button
                  type="button"
                  className="bouton bouton--fantome"
                  onClick={() => setConfirmation(false)}
                >
                  Non, garder
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="bouton bouton--fantome"
                onClick={() => setConfirmation(true)}
              >
                Tout effacer et repartir de zéro
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
