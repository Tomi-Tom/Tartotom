/**
 * Le verdict de livraison : le commandé et le livré côte à côte.
 *
 * Correction du P1 « le verdict ne dit jamais ce qui a raté ». v1 savait dire
 * une phrase, « Ce n'est pas ce que j'avais commandé », et l'enfant de huit ans
 * n'a jamais su ce qu'il avait raté. Ici la ligne fautive est écrite en toutes
 * lettres — « glaçage : sans glaçage, il voulait fraise » — sous les deux
 * gâteaux, et quand tout y est, « Parfait » et rien d'autre.
 *
 * Il s'affiche **là où le gâteau arrive**, ancré à droite du tapis, jamais au
 * milieu de l'écran : la vitrine de v1 couvrait deux cartes pendant deux
 * secondes et demie. Il s'efface tout seul : `age` va de 0 à 1 en deux
 * secondes, et à 1 il n'y a plus rien.
 */

import type { VerdictVue } from '../vue';
import { VignetteGateau } from './VignetteGateau';
import { VisageClient } from './VisageClient';
import { humeurDeLaNote } from '../rendu/visage';

interface Props {
  verdict: VerdictVue;
  motifs?: boolean;
}

export function VerdictLivraison({ verdict, motifs = false }: Props) {
  if (verdict.age >= 1) return null;
  const humeur = humeurDeLaNote(verdict.etoiles, verdict.parfait);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`verdict${verdict.parfait ? ' verdict--parfait' : ''}${verdict.age > 0.8 ? ' verdict--part' : ''}`}
      style={{ '--age': verdict.age } as React.CSSProperties}
    >
      <div className="verdict-tete">
        <VisageClient graine={verdict.visage} humeur={humeur} taille={30} />
        <span className="verdict-nom">{verdict.nom}</span>
        <span className="verdict-etoiles" aria-label={`${verdict.etoiles} étoiles sur 5`}>
          {'★'.repeat(verdict.etoiles)}
          <span aria-hidden="true" className="verdict-etoiles-vides">
            {'★'.repeat(5 - verdict.etoiles)}
          </span>
        </span>
      </div>
      <div className="verdict-gateaux">
        <figure className="verdict-gateau" aria-label="Ce qu’il avait commandé">
          <div className="verdict-vignette">
            <VignetteGateau gateau={verdict.commande} assiette points={64} motifs={motifs} />
          </div>
          <figcaption>commandé</figcaption>
        </figure>
        <figure className="verdict-gateau" aria-label="Ce que vous avez livré">
          <div className="verdict-vignette">
            <VignetteGateau gateau={verdict.livre} assiette points={64} motifs={motifs} />
          </div>
          <figcaption>livré</figcaption>
        </figure>
      </div>
      {verdict.parfait ? (
        <p className="verdict-parfait">Parfait — tout y est, et doré.</p>
      ) : (
        <ul className="verdict-lignes">
          {verdict.lignes.map((l) => (
            <li key={l.critere} className={`verdict-ligne verdict-ligne--${l.juste ? 'juste' : 'fausse'}`}>
              <span aria-hidden="true">{l.juste ? '✓' : '✕'}</span> {l.texte}
            </li>
          ))}
        </ul>
      )}
      <p className="verdict-phrase">{verdict.phrase}</p>
    </div>
  );
}
