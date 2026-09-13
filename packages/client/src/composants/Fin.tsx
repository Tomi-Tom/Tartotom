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

import { useEffect, useState } from "react";
import type { Carnet, Objectif, Partie } from "@tartotom/engine";
import {
  DERNIER_SERVICE,
  coder,
  moyenneEtoiles,
  nommer,
  objectifsDe,
  service,
} from "@tartotom/engine";
import type { Ecran } from "../ecrans";
import { lienDeDefi } from "../ecrans";
import { EcranFin } from "@tombp/arcade";
import { IDENTIFIANT } from "../cartouche";
import { VignetteGateau } from "./VignetteGateau";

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
export function Etoiles({
  combien,
  calme,
}: {
  combien: number;
  calme: boolean;
}) {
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
    <div
      className="etoiles"
      aria-label={`${combien} étoile${combien > 1 ? "s" : ""} sur 3`}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`etoile${i < montrees ? " etoile--acquise" : ""}${
            combien === 3 && i === 2 && montrees === 3 ? " etoile--eclat" : ""
          }`}
          aria-hidden="true"
        >
          ★
        </span>
      ))}
    </div>
  );
}

function LigneObjectif({ objectif }: { objectif: Objectif }) {
  return (
    <li className={`objectif${objectif.atteint ? " objectif--atteint" : ""}`}>
      <span className="objectif-marque" aria-hidden="true">
        {objectif.atteint ? "✓" : "·"}
      </span>
      <span className="objectif-texte">
        {objectif.texte}
        {!objectif.atteint && objectif.avancement && (
          <em>
            {" "}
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

  const titre =
    partie.mode === "service"
      ? partie.reussie
        ? "Service terminé"
        : "La journée s’arrête là"
      : partie.mode === "nuit"
        ? "La nuit blanche est finie"
        : "Défi terminé";

  const suivant =
    partie.mode === "service" && partie.numeroPalier < DERNIER_SERVICE
      ? partie.numeroPalier + 1
      : null;

  /*
   * Les trois lignes du gabarit commun. Trois : ni deux, ni sept — c'est le
   * paquet qui le pose, et c'est une bonne contrainte. Ce qui ne tient pas en
   * trois lignes tient dans le contenu libre, en dessous.
   */
  const lignes = [
    `${partie.livrees} gâteau${partie.livrees > 1 ? "x" : ""} livré${partie.livrees > 1 ? "s" : ""}`,
    `${partie.parfaits} parfait${partie.parfaits > 1 ? "s" : ""}`,
    `${moyenneEtoiles(partie).toFixed(1)} étoile${moyenneEtoiles(partie) > 1 ? "s" : ""} en moyenne`,
  ];

  const actions = [
    ...(suivant && suivantOuvert
      ? [
          {
            libelle: "SERVICE SUIVANT",
            surClic: () => aller({ nom: "service", numero: suivant }),
          },
        ]
      : []),
    ...(partie.mode === "service"
      ? [{ libelle: "LES SERVICES", surClic: () => aller({ nom: "services" }) }]
      : []),
    { libelle: "L’ACCUEIL", surClic: onQuitter },
  ];

  return (
    <div
      className="voile"
      role="dialog"
      aria-modal="true"
      aria-label="Fin de partie"
    >
      <div className="panneau">
        <EcranFin
          id={IDENTIFIANT}
          verdict={titre}
          chiffre={partie.score.toLocaleString("fr-FR")}
          lignes={lignes}
          surRejouer={onRejouer}
          actions={actions}
        >
          {partie.service && (
            <p style={{ margin: "2px 0 0", opacity: 0.75 }}>
              Service {partie.service.numero} — {partie.service.titre}
            </p>
          )}

          {partie.mode === "service" && (
            <Etoiles combien={etoiles} calme={calme} />
          )}

          {objectifs.length > 0 && (
            <ul className="objectifs">
              {objectifs.map((o) => (
                <LigneObjectif key={o.cle} objectif={o} />
              ))}
            </ul>
          )}

          {!partie.reussie && partie.mode === "service" && (
            <p className="avertissement">
              Trois clients sont repartis fâchés, et la boutique a fermé. Un
              gâteau qu’on sait raté se jette : quarante points et une commande
              de plus, mais personne ne se fâche.
            </p>
          )}

          <div className="tableau">
            <Case
              valeur={partie.score.toLocaleString("fr-FR")}
              etiquette="points"
            />
            <Case valeur={String(partie.livrees)} etiquette="gâteaux livrés" />
            <Case valeur={String(partie.parfaits)} etiquette="parfaits" />
            <Case
              valeur={moyenneEtoiles(partie).toFixed(1)}
              etiquette="étoiles en moyenne"
            />
            {partie.jetes > 0 && (
              <Case valeur={String(partie.jetes)} etiquette="jetés" />
            )}
            {partie.mode === "defi" && (
              <Case valeur={String(copies)} etiquette="copies exactes" />
            )}
          </div>

          {suivantOuvert && suivant && (
            <p className="pastille pastille--valide">
              Service {suivant} ouvert : {service(suivant).titre}
            </p>
          )}

          {partie.mode === "defi" && partie.cible && (
            <div
              className="carte"
              style={{ display: "flex", gap: 12, alignItems: "center" }}
            >
              <div style={{ width: 88, height: 88, flex: "0 0 auto" }}>
                <VignetteGateau gateau={partie.cible} assiette />
              </div>
              <div style={{ minWidth: 0 }}>
                <strong style={{ fontFamily: "var(--titre)" }}>
                  Le gâteau du défi
                </strong>
                <p style={{ margin: "2px 0 6px", fontSize: "0.86rem" }}>
                  {nommer(partie.cible)}
                </p>
                <button
                  type="button"
                  className="bouton bouton--fantome"
                  onClick={() => {
                    if (partie.cible)
                      void navigator.clipboard?.writeText(
                        lienDeDefi(partie.cible),
                      );
                  }}
                >
                  Copier le lien ({coder(partie.cible)})
                </button>
              </div>
            </div>
          )}

          <p style={{ fontSize: "0.9rem", opacity: 0.8 }}>
            Le carnet compte <strong>{carnet.codes.length}</strong> recette
            {carnet.codes.length > 1 ? "s" : ""} distincte
            {carnet.codes.length > 1 ? "s" : ""}, dont{" "}
            <strong>{carnet.signatures.length}</strong> des douze de la maison.
          </p>
        </EcranFin>
      </div>
    </div>
  );
}
