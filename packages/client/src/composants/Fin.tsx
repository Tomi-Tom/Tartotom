/**
 * L'écran de fin.
 *
 * Il dit trois choses, et refuse d'en dire une quatrième : combien on a fait,
 * ce qu'on a gagné qu'on n'avait pas avant, et par où l'on repart. Le détail
 * gâteau par gâteau appartient au carnet ; l'entasser ici transformerait la fin
 * d'une partie en bilan comptable, et l'on veut relancer, pas lire.
 *
 * Le lien vers l'arcade y figure, comme sur l'accueil : c'est la convention de
 * la collection, et c'est la seule sortie que le joueur cherche vraiment quand
 * il s'arrête.
 */

import type { Carnet, Partie } from '@tartopom/engine';
import { badges, coder, moyenneEtoiles, nommer, palier } from '@tartopom/engine';
import type { Ecran } from '../ecrans';
import { lienDeDefi } from '../ecrans';
import { LienHub } from './LienHub';
import { VignetteGateau } from './VignetteGateau';

interface Props {
  partie: Partie;
  carnet: Carnet;
  copies: number;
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

export function Fin({ partie, carnet, copies, onRejouer, onQuitter, aller }: Props) {
  const p = palier(partie.numeroPalier);
  const acquis = badges(carnet).filter((b) => b.obtenu);
  const dernier = acquis[acquis.length - 1];

  const titre =
    partie.mode === 'carriere'
      ? partie.numeroPalier >= 10
        ? 'Chef de la maison'
        : `Fin de service — palier ${partie.numeroPalier}`
      : partie.mode === 'service'
        ? 'Le coup de feu est passé'
        : 'Défi terminé';

  return (
    <div className="voile" role="dialog" aria-modal="true" aria-label="Fin de partie">
      <div className="panneau">
        <h2>{titre}</h2>
        {partie.mode === 'carriere' && (
          <p style={{ margin: '2px 0 0', opacity: 0.75 }}>{p.titre}</p>
        )}

        <div className="tableau">
          <Case valeur={partie.score.toLocaleString('fr-FR')} etiquette="points" />
          <Case valeur={String(partie.livrees)} etiquette="gâteaux livrés" />
          <Case valeur={String(partie.parfaits)} etiquette="parfaits" />
          <Case valeur={moyenneEtoiles(partie).toFixed(1)} etiquette="étoiles en moyenne" />
          <Case valeur={String(partie.meilleureSerie)} etiquette="meilleure série" />
          {partie.mode === 'defi' && <Case valeur={String(copies)} etiquette="copies exactes" />}
        </div>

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
                  void navigator.clipboard?.writeText(lienDeDefi(partie.cible as never));
                }}
              >
                Copier le lien du défi ({coder(partie.cible)})
              </button>
            </div>
          </div>
        )}

        {dernier && (
          <p className="pastille pastille--menthe" style={{ marginTop: 10 }}>
            Dernier badge : {dernier.nom}
          </p>
        )}

        <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>
          Le carnet compte <strong>{carnet.codes.length}</strong> recette
          {carnet.codes.length > 1 ? 's' : ''} distincte{carnet.codes.length > 1 ? 's' : ''}, dont{' '}
          <strong>{carnet.signatures.length}</strong> des douze de la maison.
        </p>

        <div className="panneau-actions">
          <button type="button" className="bouton bouton--rose" onClick={onRejouer}>
            Rouvrir la boutique
          </button>
          <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'carnet' })}>
            Le carnet
          </button>
          <button type="button" className="bouton bouton--fantome" onClick={onQuitter}>
            L’accueil
          </button>
        </div>

        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center' }}>
          <LienHub discret />
        </div>
      </div>
    </div>
  );
}
