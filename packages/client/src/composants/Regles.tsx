/**
 * Comment on joue.
 *
 * Écrit en prose et non en liste de touches : ce qu'il faut comprendre de
 * Tartopom n'est pas quel bouton fait quoi, mais **à qui appartient un
 * réglage**. Tant que ce point n'est pas passé, le jeu paraît injuste ; une
 * fois passé, tout le reste va de soi.
 */

import { PALIERS, REPERES } from '@tartopom/engine';
import type { Ecran } from '../ecrans';
import { LienHub } from './LienHub';

export function Regles({ aller }: { aller: (ecran: Ecran) => void }) {
  return (
    <div className="page">
      <div className="barre">
        <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'accueil' })}>
          ← Accueil
        </button>
        <h2>Comment on joue</h2>
        <LienHub discret />
      </div>

      <div className="defile">
        <div className="regles">
          <section className="carte">
            <h3>Le principe</h3>
            <p>
              Un client commande un gâteau. Sa carte voyage <strong>au-dessus du moule</strong>,
              sur le tapis : elle montre le gâteau voulu, dessiné. Il n’y a rien d’autre à lire.
              Votre travail est de régler les postes pour que le moule ressorte comme sur l’image.
            </p>
          </section>

          <section className="carte">
            <h3>Ce qu’il faut comprendre, et c’est la seule chose</h3>
            <p>
              <strong>Un réglage appartient à la machine, pas au gâteau.</strong> Quand vous mettez
              la molette du glaçage sur « fraise », vous ne glacez rien : vous réglez le poste.
              Chaque moule qui passera devant emportera la valeur affichée <em>à cet instant-là</em>.
            </p>
            <p>
              Tant qu’il n’y a qu’un moule sur le tapis, cela ne se remarque pas. Dès qu’il y en a
              deux qui veulent des choses différentes, chaque molette devient un objet qu’on se
              dispute avec soi-même — et c’est tout le jeu.
            </p>
            <p>
              Trois postes échappent à la règle et demandent d’être là au bon moment :{' '}
              <strong>verser la pâte</strong>, <strong>défourner</strong> et{' '}
              <strong>poser les décors</strong>. Ceux-là ne se pré-règlent pas. Ce sont eux qui
              donnent le tempo, et ce sont eux qu’on rate en regardant ailleurs.
            </p>
          </section>

          <section className="carte">
            <h3>Le four n’a pas de cadran</h3>
            <p>
              La zone de cuisson est peinte sur le tapis lui-même : pâle à gauche, dorée au milieu,
              brûlée à droite. Appuyez sur <strong>Défourner</strong> quand le gâteau est sur la
              bande dorée. Personne ne commande un gâteau brûlé, donc la cuisson ne se compare pas
              à la carte — elle pèse à part, et c’est elle qui vous prive de la cinquième étoile
              sur un gâteau par ailleurs exact.
            </p>
          </section>

          <section className="carte">
            <h3>Les sept postes</h3>
            <ul>
              {REPERES.map((repere) => (
                <li key={repere.poste}>
                  <strong>{repere.titre}</strong> — {repere.aide}{' '}
                  <em style={{ opacity: 0.7 }}>
                    ({repere.genre === 'reglage' ? 'se pré-règle' : 'exige d’être là'})
                  </em>
                </li>
              ))}
            </ul>
          </section>

          <section className="carte">
            <h3>La note</h3>
            <p>
              Chaque critère est juste ou faux, jamais « presque ». Un glaçage myrtille au lieu de
              fraise vaut exactement autant qu’un glaçage chocolat : faux. La{' '}
              <strong>cinquième étoile</strong> ne s’obtient qu’avec tous les critères justes{' '}
              <em>et</em> une cuisson dorée — c’est le seul gâteau qui entre au carnet, et le seul
              qui fasse monter la série.
            </p>
            <p>
              La série ne multiplie que les parfaits. Servir correctement rapporte ; servir
              exactement rapporte beaucoup.
            </p>
          </section>

          <section className="carte">
            <h3>Les dix paliers</h3>
            <p>
              La carrière n’ouvre les postes qu’un par un — trois seulement au début. Chaque palier
              ajoute une chose, et la fait pratiquer avant d’en ajouter une autre.
            </p>
            <ul>
              {PALIERS.map((p) => (
                <li key={p.numero}>
                  <strong>{p.titre}</strong> — {p.devise}
                </li>
              ))}
            </ul>
          </section>

          <section className="carte">
            <h3>Au clavier</h3>
            <ul>
              <li>
                <strong>1</strong> à <strong>8</strong> : agir sur le pupitre ouvert
              </li>
              <li>
                <strong>Espace</strong> : défourner, où que vous soyez
              </li>
              <li>
                <strong>←</strong> et <strong>→</strong> : changer de pupitre
              </li>
              <li>
                <strong>Échap</strong> : pause
              </li>
            </ul>
            <p>
              Au doigt, le pupitre suit tout seul le moule qui a le plus besoin de vous ; taper une
              plaque sous le tapis, ou un onglet, force l’affichage pour quelques secondes.
            </p>
          </section>

          <section className="carte">
            <h3>L’atelier et les défis</h3>
            <p>
              Un gâteau tient en <strong>huit caractères</strong>. Composez-en un dans l’atelier,
              copiez son lien, envoyez-le : celui qui l’ouvre a quatre-vingt-dix secondes pour en
              produire le plus de copies exactes possible. Aucun serveur, aucun compte — juste une
              ligne de texte qui décrit un gâteau.
            </p>
          </section>

          <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 24px' }}>
            <button type="button" className="bouton bouton--rose bouton--grand" onClick={() => aller({ nom: 'jeu', mode: 'carriere' })}>
              À la chaîne
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
