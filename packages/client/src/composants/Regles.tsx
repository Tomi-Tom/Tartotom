/**
 * Comment on joue.
 *
 * Écrit en prose et non en liste de touches : ce qu'il faut comprendre de
 * Tartopom n'est pas quel bouton fait quoi, mais **à qui appartient un
 * réglage**. Tant que ce point n'est pas passé, le jeu paraît injuste ; une
 * fois passé, tout le reste va de soi.
 *
 * Cet écran est un rattrapage, pas un passage obligé : les mêmes choses
 * s'apprennent en jouant, par les bulles du premier service, au moment exact où
 * elles servent. On vient ici quand on veut relire, ou quand on a sauté le
 * didacticiel.
 */

import { PALIERS, REPERES, SERVICES } from '@tartopom/engine';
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
              Un client commande un gâteau. Sa carte voyage <strong>au-dessus du moule</strong>, sur
              le tapis : elle montre le gâteau voulu, dessiné, avec la tête de celui qui l’attend.
              Il n’y a rien d’autre à lire. Votre travail est de régler les postes pour que le
              moule ressorte comme sur l’image.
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
            <h3>Un gâteau raté se jette</h3>
            <p>
              Passé le milieu du tapis, le bouton <strong>Jeter</strong> retire le gâteau visé — le
              tapis vous montre lequel. Cela coûte quarante points et une commande de plus, mais{' '}
              <strong>personne ne repart fâché</strong>.
            </p>
            <p>
              C’est la seule décision du jeu qui ne soit pas un geste d’adresse, et c’est elle qui
              rend la troisième étoile jouable : mieux vaut une journée plus longue qu’un client
              furieux.
            </p>
          </section>

          <section className="carte">
            <h3>Les trois étoiles</h3>
            <p>Chaque service se juge sur trois choses, toujours les mêmes :</p>
            <ul>
              <li>
                <strong>Terminer</strong> la journée sans perdre trois clients.
              </li>
              <li>
                Faire assez de <strong>gâteaux parfaits</strong> — tous les critères justes,{' '}
                <em>et</em> la cuisson dorée.
              </li>
              <li>
                Que <strong>personne ne reparte fâché</strong>.
              </li>
            </ul>
            <p>
              Une étoile au service suffit à ouvrir le suivant. Les deux autres se cherchent quand
              on veut — chaque service se rejoue, et c’est fait pour.
            </p>
            <p>
              Chaque critère d’un gâteau est <strong>juste ou faux</strong>, jamais « presque ». Un
              glaçage myrtille au lieu de fraise vaut exactement autant qu’un glaçage chocolat. La
              série ne multiplie que les parfaits : servir correctement rapporte, servir exactement
              rapporte beaucoup.
            </p>
          </section>

          <section className="carte">
            <h3>Les {REPERES.length} postes</h3>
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
            <h3>Les {SERVICES.length} services</h3>
            <p>
              La carrière n’ouvre les postes qu’un par un — trois seulement au début. Chaque service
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
                <strong>Retour arrière</strong> : jeter le gâteau visé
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
            <h3>Si les couleurs se ressemblent</h3>
            <p>
              Le jeu demande de distinguer la fraise de la framboise et la pistache du citron. Dans
              les <strong>réglages</strong>, l’option « signes sur les parfums » écrit un symbole
              distinct sur chaque pastille <em>et</em> sur chaque gâteau — carte de commande
              comprise, sans quoi la comparaison serait impossible.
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

          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '8px 0 24px' }}>
            <button
              type="button"
              className="bouton bouton--principal bouton--grand"
              onClick={() => aller({ nom: 'services' })}
            >
              Aux services
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
