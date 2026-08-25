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
              Votre travail est de régler les postes pour que le moule ressorte comme sur l’image.
            </p>
            <p>
              La carte porte aussi <strong>une case par critère</strong>, dans l’ordre du tapis :
              un cercle creux pour ce qui reste à faire, une coche pour ce qui est scellé juste,
              une croix pour ce qui est scellé faux. Un poste franchi fige sa valeur, et la carte
              le dit — sans quoi il faudrait comparer deux dessins de tête, sept fois par gâteau et
              jusqu’à trois gâteaux à la fois.
            </p>
            <p>
              Une seule ligne y est écrite en toutes lettres : le critère du poste où le moule est
              en train d’entrer. C’est le seul sur lequel il vous reste deux secondes pour décider.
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
            <p>
              L’instant du prélèvement <strong>se voit et s’entend</strong> : la valeur emportée
              s’écrit à l’endroit du tapis où elle a été prise, avec deux notes qui montent quand
              c’est juste et descendent quand c’est faux. Et deux secondes plus tôt, la molette
              qui va se tromper affiche son remède — « sans → crème », la bonne valeur à côté de
              la mauvaise barrée. Une seule à la fois : quatre alertes en même temps
              n’apprendraient qu’à ignorer le rouge.
            </p>
          </section>

          <section className="carte">
            <h3>Le four n’a pas de cadran</h3>
            <p>
              La zone de cuisson est peinte sur le tapis lui-même : pâle à gauche, dorée au milieu,
              brûlée à droite. Et pendant la traversée, <strong>un arc posé sur le gâteau</strong>{' '}
              porte les mêmes secteurs, avec une aiguille qui tourne : la jauge et sa cible sont le
              même objet, ce qui évite d’aligner de l’œil un mobile en perspective sur une bande
              fixe peinte plus bas.
            </p>
            <p>
              Personne ne commande un gâteau brûlé, donc la cuisson ne se compare pas à la carte —
              elle pèse à part, et c’est elle qui vous prive de la cinquième étoile sur un gâteau
              par ailleurs exact.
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
            <p>
              Les touches d’<strong>action</strong> agissent toujours, sans qu’aucun panneau n’ait
              à être ouvert — c’était l’autre visage du guichet unique, où défourner supposait
              d’avoir le bon onglet devant soi.
            </p>
            <ul>
              <li>
                <strong>Espace</strong> : défourner
              </li>
              <li>
                <strong>1</strong> à <strong>8</strong> : verser ce parfum — ou choisir, quand une
                molette est dépliée
              </li>
              <li>
                <strong>A</strong> à <strong>H</strong> : poser ou retirer ce décor
              </li>
              <li>
                <strong>M</strong> <strong>G</strong> <strong>L</strong> <strong>F</strong> :
                ouvrir la molette du moule, de la garniture, du glaçage, de la finition
              </li>
              <li>
                <strong>Retour arrière</strong> : jeter le gâteau visé
              </li>
              <li>
                <strong>Échap</strong> : refermer la molette, sinon mettre en pause
              </li>
            </ul>
            <p>
              Au doigt, les trois postes d’action ont chacun leur rangée, <strong>toujours à
              l’écran</strong> : rien ne bascule tout seul. Les quatre molettes tiennent dans une
              barre qui montre en permanence ce que la machine porte, et qui déplie son choix
              par-dessus la vitrine — la hauteur du tableau de commande ne bouge jamais.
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
