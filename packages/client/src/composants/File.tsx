/**
 * La bande du haut : la file, et elle ne bouge jamais.
 *
 * C'est la loi 1 de la conception, et la correction du P0 le plus coûteux de
 * v1 : « la référence à comparer bouge avec l'objet comparé ». La carte voyageait
 * au-dessus du moule, à une autre échelle et sous un autre éclairage ; chaque
 * comparaison coûtait une saccade et une réacquisition. Comparer deux images
 * fixes est la tâche la plus simple qui soit — c'est ce que fait Comfy Cakes,
 * et c'est la raison pour laquelle un enfant y joue en dix secondes.
 *
 * Ce sont des éléments **DOM**, et non du canvas : lisibles par un lecteur
 * d'écran, sélectionnables, et testables sans un pixel.
 *
 * Le score, les bougies, les clients restants et la poubelle vivent ici aussi :
 * le HUD de v1 était une quatrième bande, et il n'y en a que trois.
 */

import { useEffect, useRef, useState } from 'react';
import type { CarteVue, Vue } from '../vue';
import { VignetteGateau } from './VignetteGateau';
import { VisageClient } from './VisageClient';

interface Props {
  vue: Vue;
  onJeter: () => void;
  /** Le bouton de pause vit dans la bande des compteurs : il n'y a que trois bandes. */
  onPause?: () => void;
  score: number;
  /** Les bougies encore allumées : les clients qu'on peut encore fâcher. */
  vies: number;
  /** Les clients qu'il reste à servir dans la journée. */
  reste: number;
  /** Écrire le signe des parfums sur les gâteaux commandés. */
  motifs?: boolean;
  /** Le mode calme : rien ne glisse, rien ne rebondit. */
  calme?: boolean;
}

/** Le temps que met un client fâché à sortir : sa carte reste dans la file jusque-là. */
export const DUREE_DEPART = 500;

function etatEnMots(etat: 'attente' | 'juste' | 'faux'): string {
  switch (etat) {
    case 'juste':
      return 'juste';
    case 'faux':
      return 'raté';
    default:
      return 'à faire';
  }
}

function pluriel(n: number, mot: string): string {
  return `${n} ${mot}${n > 1 ? 's' : ''}`;
}

export function File({ vue, onJeter, onPause, score, vies, reste, motifs = false, calme = false }: Props) {
  const aJeter = vue.aJeter;

  // Geste signature 1 : la tête qui glisse dans la file. Une carte qu'on n'a
  // pas encore vue entre par la gauche, une seule fois : les identifiants déjà
  // vus sont retenus après chaque rendu, jamais pendant.
  const vus = useRef<Set<number>>(new Set());
  const neuves = new Set(vue.file.filter((c) => !vus.current.has(c.pieceId)).map((c) => c.pieceId));
  useEffect(() => {
    for (const carte of vue.file) vus.current.add(carte.pieceId);
  });

  // Geste signature 7 : le client fâché part. Sa carte n'est plus dans la vue
  // — le moule a quitté le tapis — mais elle reste dans la file une demi-
  // seconde, le temps de se retourner et de sortir. Un client content, lui,
  // s'efface : son verdict parle pour lui au comptoir.
  const precedentes = useRef<CarteVue[]>([]);
  const [partantes, setPartantes] = useState<CarteVue[]>([]);
  useEffect(() => {
    const verdict = vue.verdict;
    const disparues = precedentes.current.filter((c) => !vue.file.some((f) => f.pieceId === c.pieceId));
    precedentes.current = vue.file;
    if (calme || !verdict?.fache) return;
    const fachee = disparues.find((c) => c.pieceId === verdict.pieceId);
    if (!fachee) return;
    setPartantes((p) => [...p, fachee]);
    const minuteur = window.setTimeout(
      () => setPartantes((p) => p.filter((c) => c.pieceId !== fachee.pieceId)),
      DUREE_DEPART,
    );
    return () => window.clearTimeout(minuteur);
  }, [vue, calme]);

  return (
    <header className="file">
      <div className="file-compteurs">
        <span className="file-score" aria-label={`${score} points`}>
          {score.toLocaleString('fr-FR')}
        </span>
        <span className="file-bougies" aria-label={`${pluriel(vies, 'client')} à ne pas fâcher`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={`bougie${i < vies ? ' bougie--allumee' : ''}`} aria-hidden="true">
              🕯
            </span>
          ))}
        </span>
        <span className="file-reste" aria-label={`${pluriel(reste, 'client')} à servir`}>
          {reste}
        </span>
        {onPause && (
          <button type="button" className="bouton-icone" onClick={onPause} aria-label="Pause">
            <span aria-hidden="true">❚❚</span>
          </button>
        )}
        <button
          type="button"
          className={`bouton-jeter${aJeter?.compromis ? ' bouton-jeter--perdu' : ''}${aJeter ? '' : ' bouton-jeter--eteint'}`}
          disabled={!aJeter}
          onClick={onJeter}
          aria-label={aJeter ? `Jeter le gâteau de ${aJeter.nom}` : 'Jeter — rien à jeter'}
        >
          <span aria-hidden="true">🗑</span>
          {aJeter && <span className="bouton-jeter-nom">{aJeter.nom}</span>}
        </button>
      </div>
      <ol className="file-cartes" aria-label="Les commandes">
        {partantes.map((carte) => (
          <li
            key={carte.pieceId}
            className="carte-client carte-client--part"
            style={{ '--fil': carte.couleur, '--patience': 0 } as React.CSSProperties}
            aria-hidden="true"
          >
            <div className="carte-tete">
              <VisageClient graine={carte.visage} taille={32} />
              <span className="carte-nom">{carte.nom}</span>
            </div>
            <div className="carte-gateau">
              <VignetteGateau gateau={carte.commande} assiette points={44} motifs={motifs} />
            </div>
          </li>
        ))}
        {vue.file.map((carte) => (
          <li
            key={carte.pieceId}
            data-piece={carte.pieceId}
            className={`carte-client${carte.compromis ? ' carte-client--compromise' : ''}${
              !calme && neuves.has(carte.pieceId) ? ' carte-client--entre' : ''
            }`}
            style={{ '--fil': carte.couleur, '--patience': carte.patience } as React.CSSProperties}
          >
            <div className="carte-tete">
              <VisageClient graine={carte.visage} taille={32} />
              <span className="carte-nom">{carte.nom}</span>
            </div>
            <div className="carte-gateau">
              <VignetteGateau gateau={carte.commande} assiette points={44} motifs={motifs} />
            </div>
            <dl className="carte-lignes">
              {carte.lignes.map((ligne) => (
                <div key={ligne.critere} className={`carte-ligne carte-ligne--${ligne.etat}`}>
                  <dt>{ligne.texte}</dt>
                  <dd data-testid="marque-critere" aria-label={etatEnMots(ligne.etat)}>
                    {ligne.etat === 'juste' ? '✓' : ligne.etat === 'faux' ? '✕' : '·'}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ol>
    </header>
  );
}
