/**
 * La bande du bas : le pupitre.
 *
 * Un groupe de boutons par poste ouvert, dans l'ordre du tapis, à l'aplomb de
 * son poste sur bureau. Les molettes (moule, glaçage) portent leur position
 * — c'est la règle fondatrice, *le réglage appartient à la machine*, et elle se
 * lit ici en permanence. Les actions (pâte, défourner, décor) sont de gros
 * boutons qui s'allument quand un moule est dans leur zone et portent leur
 * échéance en secondes, dessus.
 *
 * Sur téléphone, un seul groupe visible, choisi par la vue selon le moule le
 * plus urgent, et une rangée d'onglets pour forcer : la machine conseille,
 * elle n'impose pas. L'onglet forcé retombe sur le conseil quand le moule qui
 * l'avait provoqué quitte l'écran.
 *
 * Rien ici ne calcule : tout vient de `vue.ts`. Ce composant met des boutons
 * sur des données, et c'est tout ce qu'il sait faire.
 *
 * Chaque groupe porte `data-poste` et chaque bouton `data-cle` : c'est le
 * couple que `BoutonVue` porte déjà, et c'est par lui que l'automate de la
 * tâche 8.2 retrouve dans le DOM le bouton que la stratégie du moteur désigne.
 * Sans ces deux attributs, l'automate devrait viser au libellé — qui change
 * avec la langue, la largeur et l'humeur d'un graphiste — et mesurerait
 * l'écran d'hier.
 */

import { useEffect, useState } from 'react';
import type { Decor, Forme, Glacage, Parfum, Poste } from '@tartotom/engine';
import type { BoutonVue, GroupeVue, Vue } from '../vue';

export interface Actions {
  reglerMoule: (forme: Forme) => void;
  reglerGlacage: (glacage: Glacage) => void;
  verser: (parfum: Parfum) => void;
  defourner: () => void;
  decorer: (decor: Decor) => void;
}

interface Props {
  vue: Vue;
  actions: Actions;
  /** Le mode calme : la couronne ne tourne pas, elle saute. */
  calme?: boolean;
  /**
   * La clé du bouton que la répétition désigne. Le bouton porte alors
   * `data-designe`, et c'est là que la flèche s'ancre — un élément du DOM,
   * jamais un dessin de canvas : la mise en page change avec la largeur, et
   * une flèche peinte à des coordonnées désignerait le vide sur un téléphone.
   */
  designe?: string | null;
  /** L'identifiant de la consigne, que le bouton désigné décrit. */
  designeDecrit?: string;
}

/** « 2,7 s » : une décimale, la virgule française, l'unité. */
function secondes(echeance: number): string {
  return `${echeance.toFixed(1).replace('.', ',')} s`;
}

function Pastille({ bouton }: { bouton: BoutonVue }) {
  return (
    <span className="pastille-valeur" style={{ background: bouton.couleur }} aria-hidden="true">
      {bouton.motif}
    </span>
  );
}

/** Ce que la répétition ajoute à un bouton, et rien sinon. */
function marqueDeFleche(
  cle: string,
  designe: string | null | undefined,
  decrit: string | undefined,
): Record<string, string> {
  if (cle !== designe) return {};
  return { 'data-designe': 'true', ...(decrit ? { 'aria-describedby': decrit } : {}) };
}

/** Une molette : ses valeurs en cran, celle qu'elle porte enfoncée. */
function Molette({
  groupe,
  onCran,
  designe,
  decrit,
}: {
  groupe: GroupeVue;
  onCran: (cle: string) => void;
  designe?: string | null;
  decrit?: string;
}) {
  const cran = Math.max(
    0,
    groupe.boutons.findIndex((b) => b.actif),
  );
  return (
    <div className="molette" style={{ '--cran': cran } as React.CSSProperties}>
      {groupe.boutons.map((b) => (
        <button
          key={b.cle}
          type="button"
          className="molette-cran"
          data-cle={b.cle}
          aria-pressed={b.actif}
          {...marqueDeFleche(b.cle, designe, decrit)}
          onClick={() => onCran(b.cle)}
        >
          <Pastille bouton={b} />
          <span>{b.libelle}</span>
        </button>
      ))}
    </div>
  );
}

/** Un poste d'action : de gros boutons, éteints quand aucun moule n'est là. */
function Boutons({
  groupe,
  onPresser,
  designe,
  decrit,
}: {
  groupe: GroupeVue;
  onPresser: (cle: string) => void;
  designe?: string | null;
  decrit?: string;
}) {
  return (
    <div className={`actions actions--${groupe.poste}`}>
      {groupe.boutons.map((b) => (
        <button
          key={b.cle}
          type="button"
          className={`bouton-action${b.actif ? ' bouton-action--posee' : ''}`}
          data-cle={b.cle}
          disabled={!b.vivant}
          {...(groupe.poste === 'decor' ? { 'aria-pressed': b.actif } : {})}
          {...marqueDeFleche(b.cle, designe, decrit)}
          onClick={() => onPresser(b.cle)}
        >
          {groupe.poste !== 'four' && <Pastille bouton={b} />}
          <span>{b.libelle}</span>
        </button>
      ))}
    </div>
  );
}

function Groupe({
  groupe,
  conseille,
  actions,
  designe,
  decrit,
}: {
  groupe: GroupeVue;
  conseille: boolean;
  actions: Actions;
  designe?: string | null;
  decrit?: string;
}) {
  const presser = (cle: string) => {
    switch (groupe.poste) {
      case 'moule':
        return actions.reglerMoule(cle as Forme);
      case 'glacage':
        return actions.reglerGlacage(cle as Glacage);
      case 'pate':
        return actions.verser(cle as Parfum);
      case 'four':
        return actions.defourner();
      case 'decor':
        return actions.decorer(cle as Decor);
    }
  };

  const classes = [
    'groupe',
    `groupe--${groupe.genre}`,
    `groupe--${groupe.poste}`,
    groupe.urgent ? 'groupe--urgent' : '',
    conseille ? 'groupe--conseille' : '',
    groupe.remede ? 'groupe--fautif' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section
      role="group"
      aria-label={groupe.titre}
      data-poste={groupe.poste}
      className={classes}
      style={
        groupe.echeance === null
          ? undefined
          : ({ '--echeance': groupe.echeance.toFixed(2) } as React.CSSProperties)
      }
    >
      <div className="groupe-tete">
        <h3>{groupe.titre}</h3>
        <span className="groupe-etat">
          {groupe.remede ? (
            <>
              <s>{groupe.remede.affiche}</s> <b>{groupe.remede.voulu}</b>
            </>
          ) : (
            (groupe.valeur ?? groupe.etat)
          )}
        </span>
        {groupe.echeance !== null && (
          <span className="groupe-echeance" aria-label={`${secondes(groupe.echeance)} avant la fermeture`}>
            {secondes(groupe.echeance)}
          </span>
        )}
      </div>
      {groupe.genre === 'reglage' ? (
        <Molette groupe={groupe} onCran={presser} designe={designe} decrit={decrit} />
      ) : (
        <Boutons groupe={groupe} onPresser={presser} designe={designe} decrit={decrit} />
      )}
    </section>
  );
}

export function Pupitre({ vue, actions, calme = false, designe, designeDecrit }: Props) {
  // L'onglet forcé, et le moule qui était en tête quand on l'a forcé : quand
  // ce moule quitte l'écran, le conseil reprend la main.
  const [force, setForce] = useState<{ poste: Poste; pieceId: number | null } | null>(null);
  const tete = vue.file[0]?.pieceId ?? null;

  useEffect(() => {
    if (!force) return;
    if (force.pieceId !== null && !vue.file.some((c) => c.pieceId === force.pieceId)) {
      setForce(null);
    }
  }, [force, vue.file]);

  const montres =
    vue.etroit && force ? vue.groupes.filter((g) => g.poste === force.poste) : vue.pupitre;
  const courant = vue.etroit ? (force?.poste ?? vue.conseille) : null;

  return (
    <footer className={`pupitre-service${calme ? ' pupitre-service--calme' : ''}`} data-testid="pupitre">
      {vue.etroit && (
        <div role="tablist" className="onglets" aria-label="Les postes">
          {vue.onglets.map((o) => (
            <button
              key={o.poste}
              type="button"
              role="tab"
              className={`onglet-poste${o.urgent ? ' onglet-poste--urgent' : ''}`}
              aria-selected={o.poste === courant}
              onClick={() => setForce({ poste: o.poste, pieceId: tete })}
            >
              {o.court}
            </button>
          ))}
        </div>
      )}
      <div className="groupes">
        {montres.map((g) => (
          <Groupe
            key={g.poste}
            groupe={g}
            conseille={g.poste === vue.conseille}
            actions={actions}
            designe={designe}
            decrit={designeDecrit}
          />
        ))}
      </div>
    </footer>
  );
}
