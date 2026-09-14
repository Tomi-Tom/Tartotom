/**
 * La répétition : l'écran.
 *
 * Le scénario est ailleurs ([`repetition.ts`](../repetition.ts)), et c'est
 * délibéré : cet écran ne sait pas ce qu'il enseigne, il sait le montrer. Il
 * pose la consigne, dessine la scène de l'étape, allume **une** flèche sur le
 * bouton attendu, et juge le geste.
 *
 * La flèche est un élément du DOM, ancré au bouton par son `data-designe`, et
 * jamais un dessin de canvas : la mise en page change avec la largeur, et une
 * flèche peinte à des coordonnées désignerait le vide sur un téléphone. Elle
 * est reliée à la consigne par `aria-describedby`, pour qu'un lecteur d'écran
 * dise la phrase avant le bouton.
 *
 * Le tapis ne bouge pas — sauf à la cinquième étape, où il repart à vitesse
 * réelle pour un gâteau entier, sans consigne. C'est la seule façon de finir :
 * on n'apprend pas un jeu d'adresse à l'arrêt.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Decor, Forme, Glacage, Parfum, Partie } from '@tartotom/engine';
import { carnetVide, defourner, jouer, regler, basculerDecor, verser } from '@tartotom/engine';
import type { Ecran } from '../ecrans';
import { ajuster } from '../rendu/echelle';
import { dessinerScene } from '../rendu/scene';
import type { ReglagesJoueur } from '../stockage';
import { ETAPES, avancerRepetition, demarrer } from '../repetition';
import { vue as calculerLaVue } from '../vue';
import { File } from './File';
import { atelierNeuf, obturateurs } from './gestes';
import type { Actions } from './Pupitre';
import { Pupitre } from './Pupitre';

interface Props {
  reglages: ReglagesJoueur;
  aller: (ecran: Ecran) => void;
  /** Appelé quand la répétition est finie : le carnet s'en souvient. */
  surFin: () => void;
}

const CONSIGNE_ID = 'repetition-consigne';

export function Repetition({ reglages, aller, surFin }: Props) {
  const [etat, setEtat] = useState(demarrer);
  const [partie, setPartie] = useState<Partie>(() => (ETAPES[0] as (typeof ETAPES)[number]).etat());
  const [fini, setFini] = useState(false);
  const etape = ETAPES[etat.etape] as (typeof ETAPES)[number];

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const conteneurRef = useRef<HTMLDivElement>(null);
  const atelier = useRef(atelierNeuf(partie, carnetVide(), reglages)).current;
  const partieRef = useRef(partie);
  partieRef.current = partie;
  atelier.reglages.current = reglages;

  /** Le geste est jugé ici, et nulle part ailleurs. */
  const juger = useCallback(
    (suivante: Partie) => {
      setPartie(suivante);
      setEtat((precedent) => {
        const apres = avancerRepetition(precedent, suivante);
        if (apres.etape !== precedent.etape) {
          const neuve = ETAPES[apres.etape];
          if (neuve) setPartie(neuve.etat());
        }
        return apres;
      });
    },
    [],
  );

  const actions: Actions = useMemo(
    () => ({
      reglerMoule: (forme: Forme) =>
        juger({ ...partieRef.current, chaine: regler(partieRef.current.chaine, 'moule', forme) }),
      reglerGlacage: (glacage: Glacage) =>
        juger({
          ...partieRef.current,
          chaine: regler(partieRef.current.chaine, 'glacage', glacage),
        }),
      verser: (parfum: Parfum) =>
        juger({ ...partieRef.current, chaine: verser(partieRef.current.chaine, parfum) }),
      defourner: () =>
        juger({ ...partieRef.current, chaine: defourner(partieRef.current.chaine) }),
      decorer: (decor: Decor) =>
        juger({ ...partieRef.current, chaine: basculerDecor(partieRef.current.chaine, decor) }),
    }),
    [juger],
  );

  const v = useMemo(
    () =>
      calculerLaVue({
        partie,
        vitrine: [],
        verdict: null,
        etroit: false,
        motifs: reglages.motifs,
      }),
    [partie, reglages.motifs],
  );

  // Le tapis. Une image par changement d'état aux quatre premières étapes, et
  // une vraie boucle à la cinquième — c'est la seule qui avance.
  useEffect(() => {
    const canvas = canvasRef.current;
    const conteneur = conteneurRef.current;
    if (!canvas || !conteneur) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let image = 0;
    let dernier = performance.now();
    const peindre = (maintenant: number) => {
      const dt = Math.min(0.12, Math.max(0, (maintenant - dernier) / 1000));
      dernier = maintenant;
      if (etape.tapisAvance && !fini) {
        const retour = jouer(partieRef.current, dt);
        partieRef.current = retour.partie;
        if (retour.livraisons.length > 0) {
          setFini(true);
          surFin();
        }
      }
      const dim = ajuster(canvas, ctx, conteneur.clientWidth, conteneur.clientHeight);
      atelier.temps.current += dt;
      dessinerScene(
        ctx,
        {
          chaine: partieRef.current.chaine,
          vue: calculerLaVue({
            partie: partieRef.current,
            vitrine: [],
            verdict: null,
            etroit: false,
            motifs: reglages.motifs,
          }),
          effets: [],
          vitrine: [],
          entrees: [],
          temps: atelier.temps.current,
          calme: reglages.calme,
          motifs: reglages.motifs,
          nuee: atelier.nuee,
          secousse: atelier.secousse,
          ancres: atelier.ancres.current,
          obturateurs: obturateurs(atelier),
        },
        dim.largeur,
        dim.hauteur,
      );
      image = requestAnimationFrame(peindre);
    };
    image = requestAnimationFrame(peindre);
    return () => cancelAnimationFrame(image);
  }, [atelier, etape.tapisAvance, fini, reglages.calme, reglages.motifs, surFin]);

  // La dernière étape est passée : on sait jouer.
  useEffect(() => {
    if (etat.termine && !fini) {
      setFini(true);
      surFin();
    }
  }, [etat.termine, fini, surFin]);

  if (fini || etat.termine) {
    return (
      <div className={`page repetition repetition--finie${reglages.calme ? ' repetition--calme' : ''}`}>
        <div className="accueil">
          <h2>Vous savez jouer</h2>
          <p className="repetition-apres">
            Le reste s’apprend en servant : les molettes se disputent, le four ne pardonne pas, et
            l’on a le droit de jeter un gâteau raté plutôt que de fâcher quelqu’un.
          </p>
          <div className="panneau-actions">
            <button
              type="button"
              className="bouton bouton--principal"
              onClick={() => aller({ nom: 'service', numero: 1 })}
            >
              Prendre le service 1
            </button>
            <button
              type="button"
              className="bouton bouton--fantome"
              onClick={() => {
                setEtat(demarrer());
                setPartie((ETAPES[0] as (typeof ETAPES)[number]).etat());
                setFini(false);
              }}
            >
              Recommencer la répétition
            </button>
            <button
              type="button"
              className="bouton bouton--fantome"
              onClick={() => aller({ nom: 'accueil' })}
            >
              L’accueil
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`service repetition${reglages.calme ? ' repetition--calme' : ''}`}>
      <File
        vue={v}
        onJeter={() => {}}
        score={partie.score}
        vies={partie.vies}
        reste={ETAPES.length - etat.etape}
        motifs={reglages.motifs}
        calme={reglages.calme}
      />

      <div className="tapis" data-testid="tapis" ref={conteneurRef}>
        <canvas ref={canvasRef} role="img" aria-label={`La répétition — ${etape.titre}`} />
        <div className="repetition-consigne">
          <p className="repetition-etape">
            Étape {etat.etape + 1} sur {ETAPES.length} — {etape.titre}
            {etat.essais > 1 && <span className="repetition-essai"> · essai {etat.essais}</span>}
          </p>
          <p id={CONSIGNE_ID} className="repetition-phrase">
            {etape.consigne}
          </p>
          {etat.essais > 1 && <p className="repetition-apres">{etape.apres}</p>}
          {etape.cle === null && (
            <button
              type="button"
              className="bouton bouton--principal"
              onClick={() => {
                setFini(true);
                surFin();
              }}
            >
              J’ai compris
            </button>
          )}
          {/*
            * La porte de sortie, discrète mais toujours là.
            *
            * Le bouton du service passe par ici au premier lancement : sans
            * sortie, la répétition cesserait d'être un chemin pour devenir un
            * péage. Passer **retient quand même la leçon** — le joueur a
            * décidé, et on ne lui repose pas la question à chaque lancement.
            *
            * Elle disparaît à la dernière étape, où *J'ai compris* mène au
            * même endroit : deux boutons pour une seule sortie feraient hésiter
            * là où il n'y a rien à choisir.
            */}
          {etape.cle !== null && (
            <button
              type="button"
              className="bouton bouton--fantome repetition-passer"
              onClick={() => {
                surFin();
                aller({ nom: 'service', numero: 1 });
              }}
            >
              Passer
            </button>
          )}
        </div>
      </div>

      <Pupitre
        vue={v}
        actions={actions}
        calme={reglages.calme}
        designe={etape.cle}
        designeDecrit={CONSIGNE_ID}
      />
    </div>
  );
}
