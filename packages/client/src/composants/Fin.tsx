/**
 * L'écran de fin de service.
 *
 * Trois objectifs, trois étoiles, et l'on repart. Le détail gâteau par gâteau
 * appartient au carnet ; l'entasser ici transformerait la fin d'une journée en
 * bilan comptable, alors qu'on veut relancer.
 *
 * Les objectifs sont montrés **même quand ils sont ratés**, avec l'écart en
 * chiffres : « 3 gâteaux parfaits — vous en avez fait 2 ». C'est ce qui donne
 * envie de rejouer le même service, et c'est toute la différence entre un
 * niveau et une partie perdue.
 */

import { useEffect, useState } from 'react';
import type { Carnet, Objectif, Partie } from '@tartotom/engine';
import {
  DERNIER_SERVICE,
  coder,
  moyenneEtoiles,
  nommer,
  objectifsDe,
  service,
} from '@tartotom/engine';
import type { Ecran } from '../ecrans';
import { lienDeDefi } from '../ecrans';
import { IDENTIFIANT, LienHub } from './LienHub';
import { VignetteGateau } from './VignetteGateau';

interface Props {
  partie: Partie;
  carnet: Carnet;
  copies: number;
  /** Vrai quand ce service vient d'être ouvert par cette partie. */
  suivantOuvert: boolean;
  /** Le mode calme : les étoiles sont posées d'emblée, sans chute. */
  calme?: boolean;
  onRejouer: () => void;
  onQuitter: () => void;
  aller: (ecran: Ecran) => void;
}

function Case({ valeur, etiquette }: { valeur: string; etiquette: string }) {
  return (
    <div>
      <span className="valeur">{valeur}</span>
      <span className="etiquette">{etiquette}</span>
    </div>
  );
}

/**
 * Les étoiles tombent une par une, à un quart de seconde d'écart.
 *
 * Ce n'est pas de la décoration : trois étoiles qui apparaissent d'un bloc se
 * lisent comme une image, trois étoiles qui tombent se comptent. Et la
 * troisième, quand elle arrive, arrive — elle scintille (`etoile--eclat`),
 * et elle est la seule du jeu à le faire. Un service parfait n'a pas le droit
 * de ressembler à un bon service.
 */
export function Etoiles({ combien, calme }: { combien: number; calme: boolean }) {
  const [montrees, setMontrees] = useState(calme ? combien : 0);

  useEffect(() => {
    if (calme) {
      setMontrees(combien);
      return;
    }
    setMontrees(0);
    const minuteurs = Array.from({ length: combien }, (_, i) =>
      window.setTimeout(() => setMontrees(i + 1), 320 + i * 340),
    );
    return () => minuteurs.forEach(window.clearTimeout);
  }, [combien, calme]);

  return (
    <div className="etoiles" aria-label={`${combien} étoile${combien > 1 ? 's' : ''} sur 3`}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`etoile${i < montrees ? ' etoile--acquise' : ''}${
            combien === 3 && i === 2 && montrees === 3 ? ' etoile--eclat' : ''
          }`}
          aria-hidden="true"
        >
          ★
        </span>
      ))}
    </div>
  );
}

/**
 * Le bilan en une ligne, celle qu'on colle dans une conversation.
 *
 * Trois étoiles pleines, le reste en creux, le service et le score — et
 * l'adresse de la cartouche, sans quoi le message dit qu'on a gagné sans dire
 * à quoi. C'est du texte : il se relit dans n'importe quel logiciel, il ne
 * pèse rien, et il ne dépend d'aucun service.
 */
export function bilanEnUneLigne(partie: Partie, etoiles: number): string {
  const titre =
    partie.mode === 'service' && partie.service
      ? `service ${partie.service.numero} — ${partie.service.titre}`
      : partie.mode === 'nuit'
        ? 'nuit blanche'
        : 'défi';
  const astres = '★'.repeat(etoiles) + '☆'.repeat(Math.max(0, 3 - etoiles));
  return [
    `Tartotom · ${titre}`,
    `${astres} · ${partie.score.toLocaleString('fr-FR')} points · ${partie.parfaits} parfait${partie.parfaits > 1 ? 's' : ''} sur ${partie.livrees}`,
    `https://arcade.tombp.fr/#${IDENTIFIANT}`,
  ].join('\n');
}

function LigneObjectif({ objectif }: { objectif: Objectif }) {
  return (
    <li className={`objectif${objectif.atteint ? ' objectif--atteint' : ''}`}>
      <span className="objectif-marque" aria-hidden="true">
        {objectif.atteint ? '✓' : '·'}
      </span>
      <span className="objectif-texte">
        {objectif.texte}
        {!objectif.atteint && objectif.avancement && (
          <em>
            {' '}
            — {objectif.avancement.fait} sur {objectif.avancement.sur}
          </em>
        )}
      </span>
    </li>
  );
}

export function Fin({
  partie,
  carnet,
  copies,
  suivantOuvert,
  calme = false,
  onRejouer,
  onQuitter,
  aller,
}: Props) {
  const { objectifs, etoiles } = objectifsDe(partie);
  const [partage, setPartage] = useState(false);

  useEffect(() => {
    if (!partage) return;
    const minuteur = window.setTimeout(() => setPartage(false), 2000);
    return () => window.clearTimeout(minuteur);
  }, [partage]);

  const titre =
    partie.mode === 'service'
      ? partie.reussie
        ? 'Service terminé'
        : 'La journée s’arrête là'
      : partie.mode === 'nuit'
        ? 'La nuit blanche est finie'
        : 'Défi terminé';

  const suivant =
    partie.mode === 'service' && partie.numeroPalier < DERNIER_SERVICE
      ? partie.numeroPalier + 1
      : null;

  return (
    <div className="voile" role="dialog" aria-modal="true" aria-label="Fin de partie">
      <div className="panneau">
        <h2>{titre}</h2>
        {partie.service && (
          <p style={{ margin: '2px 0 0', opacity: 0.75 }}>
            Service {partie.service.numero} — {partie.service.titre}
          </p>
        )}

        {partie.mode === 'service' && <Etoiles combien={etoiles} calme={calme} />}

        {objectifs.length > 0 && (
          <ul className="objectifs">
            {objectifs.map((o) => (
              <LigneObjectif key={o.cle} objectif={o} />
            ))}
          </ul>
        )}

        {!partie.reussie && partie.mode === 'service' && (
          <p className="avertissement">
            Trois clients sont repartis fâchés, et la boutique a fermé. Un gâteau qu’on sait raté se
            jette : quarante points et une commande de plus, mais personne ne se fâche.
          </p>
        )}

        <div className="tableau">
          <Case valeur={partie.score.toLocaleString('fr-FR')} etiquette="points" />
          <Case valeur={String(partie.livrees)} etiquette="gâteaux livrés" />
          <Case valeur={String(partie.parfaits)} etiquette="parfaits" />
          <Case valeur={moyenneEtoiles(partie).toFixed(1)} etiquette="étoiles en moyenne" />
          {partie.jetes > 0 && <Case valeur={String(partie.jetes)} etiquette="jetés" />}
          {partie.mode === 'defi' && <Case valeur={String(copies)} etiquette="copies exactes" />}
        </div>

        {suivantOuvert && suivant && (
          <p className="pastille pastille--valide">
            Service {suivant} ouvert : {service(suivant).titre}
          </p>
        )}

        {partie.mode === 'defi' && partie.cible && (
          <div className="carte" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{ width: 88, height: 88, flex: '0 0 auto' }}>
              <VignetteGateau gateau={partie.cible} assiette />
            </div>
            <div style={{ minWidth: 0 }}>
              <strong style={{ fontFamily: 'var(--titre)' }}>Le gâteau du défi</strong>
              <p style={{ margin: '2px 0 6px', fontSize: '0.86rem' }}>{nommer(partie.cible)}</p>
              <button
                type="button"
                className="bouton bouton--fantome"
                onClick={() => {
                  if (partie.cible) void navigator.clipboard?.writeText(lienDeDefi(partie.cible));
                }}
              >
                Copier le lien ({coder(partie.cible)})
              </button>
            </div>
          </div>
        )}

        <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>
          Le carnet compte <strong>{carnet.codes.length}</strong> recette
          {carnet.codes.length > 1 ? 's' : ''} distincte{carnet.codes.length > 1 ? 's' : ''}, dont{' '}
          <strong>{carnet.signatures.length}</strong> des douze de la maison.
        </p>

        <div className="panneau-actions">
          <button
            type="button"
            className="bouton bouton--fantome"
            onClick={() => {
              void navigator.clipboard?.writeText(bilanEnUneLigne(partie, etoiles));
              setPartage(true);
            }}
          >
            {partage ? 'Copié !' : 'Partager'}
          </button>
          {suivant && suivantOuvert ? (
            <button
              type="button"
              className="bouton bouton--principal"
              onClick={() => aller({ nom: 'service', numero: suivant })}
            >
              Service suivant
            </button>
          ) : (
            <button type="button" className="bouton bouton--principal" onClick={onRejouer}>
              {partie.mode === 'service' ? 'Refaire ce service' : 'Rouvrir la boutique'}
            </button>
          )}
          {suivant && suivantOuvert && (
            <button type="button" className="bouton bouton--fantome" onClick={onRejouer}>
              Refaire
            </button>
          )}
          {partie.mode === 'service' && (
            <button
              type="button"
              className="bouton bouton--fantome"
              onClick={() => aller({ nom: 'services' })}
            >
              Les services
            </button>
          )}
          <button type="button" className="bouton bouton--fantome" onClick={onQuitter}>
            L’accueil
          </button>
        </div>

        <div className="pied-cartouche">
          <LienHub discret id={IDENTIFIANT} />
          <span className="cartouche-id">{IDENTIFIANT}</span>
        </div>
      </div>
    </div>
  );
}
