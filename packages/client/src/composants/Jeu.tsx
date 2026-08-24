/**
 * L'écran de jeu : la boucle, les entrées, et rien d'autre.
 *
 * Le partage des tâches est strict. Le canvas rend soixante images par seconde
 * depuis une référence mutable, sans jamais passer par React. Les pupitres, eux,
 * sont du HTML — donc des vraies cibles tactiles, des vrais boutons, des vrais
 * libellés pour un lecteur d'écran — et ne se redessinent que lorsqu'une
 * *signature* change : le score, une molette, l'état d'un poste. Faire le
 * contraire donnerait soit un jeu qui rame, soit des boutons qu'on ne peut pas
 * viser.
 *
 * L'état de la partie vit dans une référence et non dans un état React, parce
 * qu'il change soixante fois par seconde et qu'une image de retard sur une
 * touche se sent immédiatement.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Carnet, Decor, Finition, Forme, Garniture, Glacage, Livraison, Mode, Palier, Parfum, Partie, Poste } from '@tartopom/engine';
import {
  ETAGES_MAX,
  MAISON,
  basculerDecor,
  cloturer,
  coder,
  defourner as defournerChaine,
  deposer,
  jouer,
  nouvellePartie,
  palier,
  pieceAuPoste,
  regler,
  repereDe,
  verser as verserChaine,
} from '@tartopom/engine';
import type { Gateau } from '@tartopom/engine';
import * as bruit from '../audio/bruitages';
import { arreterMusique, demarrerMusique } from '../audio/musique';
import { activerSon, auPremierGeste, endormir, reglerVolume } from '../audio/moteur';
import { occupations, pupitreAMontrer } from '../conseil';
import type { Ecran } from '../ecrans';
import { ajuster } from '../rendu/echelle';
import type { Effet, EtatVitrine } from '../rendu/scene';
import { dessinerScene, posteAuPoint } from '../rendu/scene';
import type { ReglagesJoueur } from '../stockage';
import { Fin } from './Fin';
import { Hud } from './Hud';
import type { ActionsPupitre } from './Pupitres';
import { Pupitres } from './Pupitres';

interface Props {
  mode: Mode;
  cible?: Gateau;
  carnet: Carnet;
  majCarnet: (carnet: Carnet) => void;
  reglages: ReglagesJoueur;
  majReglages: (reglages: ReglagesJoueur) => void;
  aller: (ecran: Ecran) => void;
}

/** Au-delà, l'écran a la place de montrer les sept pupitres en même temps. */
const LARGEUR_TABLEAU = 900;

export function Jeu({ mode, cible, carnet, majCarnet, reglages, majReglages, aller }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const conteneurRef = useRef<HTMLDivElement>(null);

  const partieRef = useRef<Partie>(nouvellePartie(mode, (Date.now() ^ 0x5f3a) >>> 0, cible));
  const carnetRef = useRef<Carnet>(carnet);
  const effetsRef = useRef<Effet[]>([]);
  const vitrineRef = useRef<EtatVitrine | null>(null);
  const tempsRef = useRef(0);
  const pauseRef = useRef(false);
  const finieRef = useRef(false);
  const manuelRef = useRef<{ poste: Poste; depuis: number } | null>(null);
  const copiesRef = useRef(0);
  const dernierTicRef = useRef(-1);

  const [instantane, setInstantane] = useState<Partie>(partieRef.current);
  const [pause, setPause] = useState(false);
  const [fin, setFin] = useState<Partie | null>(null);
  const [annonce, setAnnonce] = useState<Palier | null>(null);
  const [large, setLarge] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= LARGEUR_TABLEAU,
  );
  const signatureRef = useRef('');

  /** Ce qui, en changeant, justifie de refaire le HTML. */
  const signer = (p: Partie, poste: Poste): string => {
    const r = p.chaine.reglages;
    const pieces = p.chaine.pieces
      .map((x) => `${x.id}:${x.gateau.couches.length}:${x.defourneA === null ? 0 : 1}:${x.gateau.decors.join('')}:${x.passes.length}`)
      .join(';');
    return [
      p.score,
      p.vies,
      Math.ceil(p.chrono ?? 0),
      p.numeroPalier,
      p.dansLePalier,
      p.serie,
      r.moule,
      r.garniture,
      r.glacage,
      r.finition,
      poste,
      // Ce qui allume ou éteint les boutons. Sans cette ligne, un moule entre
      // dans la zone de la pâte sans qu'aucune autre valeur suivie ne change,
      // le HTML n'est pas refait, et le jeu est injouable.
      occupations(p.chaine),
      pieces,
    ].join('|');
  };

  const posteOuvert = useMemo(
    () => pupitreAMontrer(instantane.chaine, manuelRef.current?.poste ?? null, manuelRef.current?.depuis ?? 0, tempsRef.current),
    [instantane],
  );

  const ajouterEffet = (x: number, texte: string, couleur: string, gros = false) => {
    effetsRef.current.push({ x, texte, couleur, age: 0, duree: gros ? 1.5 : 1.1, gros });
    if (effetsRef.current.length > 24) effetsRef.current.splice(0, effetsRef.current.length - 24);
  };

  const encaisser = useCallback(
    (livraison: Livraison) => {
      const b = livraison.bulletin;
      carnetRef.current = deposer(carnetRef.current, {
        gateau: livraison.piece.gateau,
        bulletin: b,
        ...(livraison.piece.commande.recette ? { recette: livraison.piece.commande.recette.cle } : {}),
      });
      if (b.parfait) copiesRef.current += 1;
      vitrineRef.current = { livraison, age: 0 };
      ajouterEffet(
        0.92,
        b.points > 0 ? `+${b.points}` : '0',
        b.parfait ? MAISON.menthe : b.fache ? MAISON.rouge : MAISON.or,
        b.parfait,
      );
      bruit.livrer(b.etoiles, b.parfait);
    },
    [],
  );

  // La boucle. Un seul effet, monté une fois : les dépendances passent par des
  // références, sans quoi le moindre changement d'état relancerait la partie.
  useEffect(() => {
    const canvas = canvasRef.current;
    const conteneur = conteneurRef.current;
    if (!canvas || !conteneur) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let image = 0;
    let dernier = performance.now();

    const tour = (maintenant: number) => {
      const dt = Math.min(0.12, Math.max(0, (maintenant - dernier) / 1000));
      dernier = maintenant;
      tempsRef.current += dt;

      if (!pauseRef.current && !finieRef.current) {
        const retour = jouer(partieRef.current, dt);
        partieRef.current = retour.partie;

        for (const livraison of retour.livraisons) encaisser(livraison);
        if (retour.viesPerdues > 0) bruit.perdreUneVie();
        if (retour.nouveauPalier) {
          bruit.monterDePalier();
          setAnnonce(retour.nouveauPalier);
          window.setTimeout(() => setAnnonce(null), 2600);
        }

        const chrono = retour.partie.chrono;
        if (chrono !== null && chrono <= 10) {
          const seconde = Math.ceil(chrono);
          if (seconde !== dernierTicRef.current && seconde > 0) {
            dernierTicRef.current = seconde;
            bruit.tic(seconde <= 3);
          }
        }

        if (retour.vientDeFinir) {
          finieRef.current = true;
          bruit.finir();
          arreterMusique();
          const p = retour.partie;
          carnetRef.current = cloturer(carnetRef.current, {
            mode: p.mode,
            score: p.score,
            meilleureSerie: p.meilleureSerie,
            palier: p.numeroPalier,
            ...(p.mode === 'defi' && p.cible
              ? { defi: { code: coder(p.cible), copies: copiesRef.current } }
              : {}),
          });
          majCarnet(carnetRef.current);
          setFin(p);
        }
      }

      for (const effet of effetsRef.current) effet.age += dt;
      effetsRef.current = effetsRef.current.filter((e) => e.age < e.duree);
      if (vitrineRef.current) {
        vitrineRef.current.age += dt;
        if (vitrineRef.current.age > 2.6) vitrineRef.current = null;
      }

      const dim = ajuster(ctx.canvas, ctx, conteneur.clientWidth, conteneur.clientHeight);
      dessinerScene(
        ctx,
        {
          chaine: partieRef.current.chaine,
          effets: effetsRef.current,
          vitrine: vitrineRef.current,
          posteActif: pupitreAMontrer(
            partieRef.current.chaine,
            manuelRef.current?.poste ?? null,
            manuelRef.current?.depuis ?? 0,
            tempsRef.current,
          ),
          temps: tempsRef.current,
          calme: reglages.calme,
        },
        dim.largeur,
        dim.hauteur,
      );

      const poste = pupitreAMontrer(
        partieRef.current.chaine,
        manuelRef.current?.poste ?? null,
        manuelRef.current?.depuis ?? 0,
        tempsRef.current,
      );
      const signature = signer(partieRef.current, poste);
      if (signature !== signatureRef.current) {
        signatureRef.current = signature;
        setInstantane(partieRef.current);
      }

      image = requestAnimationFrame(tour);
    };

    image = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(image);
  }, [encaisser, majCarnet, reglages.calme]);

  // Le son : ouvert au premier geste, jamais avant. Un navigateur refuse un
  // contexte audio créé sans interaction, et le refuse bruyamment.
  const gesteFaitRef = useRef(false);
  useEffect(() => {
    const appliquer = () => {
      activerSon(reglages.son);
      reglerVolume(reglages.volume);
      if (reglages.son) demarrerMusique();
      else arreterMusique();
    };
    if (gesteFaitRef.current) {
      appliquer();
      return;
    }
    return auPremierGeste(() => {
      gesteFaitRef.current = true;
      appliquer();
    });
  }, [reglages.son, reglages.volume]);

  useEffect(() => () => {
    arreterMusique();
    endormir();
  }, []);

  useEffect(() => {
    const surTaille = () => setLarge(window.innerWidth >= LARGEUR_TABLEAU);
    window.addEventListener('resize', surTaille);
    return () => window.removeEventListener('resize', surTaille);
  }, []);

  // Un onglet qu'on quitte met la partie en pause. Sans cela on revient sur
  // trois clients fâchés et un tapis vide, sans avoir rien vu.
  useEffect(() => {
    const surVisibilite = () => {
      if (document.hidden && !finieRef.current) {
        pauseRef.current = true;
        setPause(true);
      }
    };
    document.addEventListener('visibilitychange', surVisibilite);
    return () => document.removeEventListener('visibilitychange', surVisibilite);
  }, []);

  const basculerPause = () => {
    if (finieRef.current) return;
    pauseRef.current = !pauseRef.current;
    setPause(pauseRef.current);
  };

  const choisirPoste = useCallback((poste: Poste) => {
    manuelRef.current = { poste, depuis: tempsRef.current };
    setInstantane(partieRef.current);
    signatureRef.current = signer(partieRef.current, poste);
  }, []);

  const agir = useCallback((transformer: (p: Partie) => Partie) => {
    if (pauseRef.current || finieRef.current) return;
    partieRef.current = transformer(partieRef.current);
  }, []);

  const actions: ActionsPupitre = useMemo(
    () => ({
      reglerMoule: (forme: Forme) => {
        agir((p) => ({ ...p, chaine: regler(p.chaine, 'moule', forme) }));
        bruit.clic();
      },
      reglerGarniture: (garniture: Garniture) => {
        agir((p) => ({ ...p, chaine: regler(p.chaine, 'garniture', garniture) }));
        bruit.clic();
      },
      reglerGlacage: (glacage: Glacage) => {
        agir((p) => ({ ...p, chaine: regler(p.chaine, 'glacage', glacage) }));
        bruit.napper();
      },
      reglerFinition: (finition: Finition) => {
        agir((p) => ({ ...p, chaine: regler(p.chaine, 'finition', finition) }));
        bruit.clic();
      },
      verser: (parfum: Parfum) => {
        const avant = pieceAuPoste(partieRef.current.chaine, 'pate', (x) => x.gateau.couches.length >= ETAGES_MAX);
        if (!avant) return;
        agir((p) => ({ ...p, chaine: verserChaine(p.chaine, parfum) }));
        bruit.verser(avant.gateau.couches.length);
      },
      defourner: () => {
        const avant = pieceAuPoste(partieRef.current.chaine, 'four', (x) => x.defourneA !== null);
        if (!avant) return;
        agir((p) => ({ ...p, chaine: defournerChaine(p.chaine) }));
        const apres = partieRef.current.chaine.pieces.find((x) => x.id === avant.id);
        const bon = apres?.gateau.cuisson === 'dore';
        bruit.defourner(bon);
        ajouterEffet(avant.x, bon ? 'doré !' : (apres?.gateau.cuisson ?? ''), bon ? MAISON.or : MAISON.rouge);
      },
      decorer: (decor: Decor) => {
        const avant = pieceAuPoste(partieRef.current.chaine, 'decor');
        if (!avant) return;
        const pose = !avant.gateau.decors.includes(decor);
        agir((p) => ({ ...p, chaine: basculerDecor(p.chaine, decor) }));
        bruit.decorer(pose);
      },
    }),
    [agir],
  );

  // Le clavier : les chiffres agissent sur le pupitre ouvert, l'espace
  // défourne. C'est le seul endroit où l'on peut jouer plus vite qu'au doigt,
  // et c'est voulu — les deux sont jouables, le clavier est confortable.
  useEffect(() => {
    const surTouche = (evenement: KeyboardEvent) => {
      if (evenement.metaKey || evenement.ctrlKey || evenement.altKey) return;
      const chaine = partieRef.current.chaine;
      const poste = pupitreAMontrer(
        chaine,
        manuelRef.current?.poste ?? null,
        manuelRef.current?.depuis ?? 0,
        tempsRef.current,
      );

      if (evenement.key === 'Escape' || evenement.key === 'p') {
        evenement.preventDefault();
        basculerPause();
        return;
      }
      if (evenement.key === ' ') {
        evenement.preventDefault();
        actions.defourner();
        return;
      }
      if (evenement.key === 'ArrowLeft' || evenement.key === 'ArrowRight') {
        evenement.preventDefault();
        const ouverts = chaine.palier.postes;
        const rang = ouverts.indexOf(poste);
        const pas = evenement.key === 'ArrowLeft' ? -1 : 1;
        const suivant = ouverts[(rang + pas + ouverts.length) % ouverts.length];
        if (suivant) choisirPoste(suivant);
        return;
      }

      const rang = Number.parseInt(evenement.key, 10) - 1;
      if (Number.isNaN(rang) || rang < 0) return;
      evenement.preventDefault();
      const p = chaine.palier;
      switch (poste) {
        case 'moule': {
          const forme = p.formes[rang];
          if (forme) actions.reglerMoule(forme);
          break;
        }
        case 'pate': {
          const parfum = p.parfums[rang];
          if (parfum) actions.verser(parfum);
          break;
        }
        case 'garniture': {
          const garniture = p.garnitures[rang];
          if (garniture) actions.reglerGarniture(garniture);
          break;
        }
        case 'four':
          actions.defourner();
          break;
        case 'glacage': {
          const glacage = p.glacages[rang];
          if (glacage) actions.reglerGlacage(glacage);
          break;
        }
        case 'finition': {
          const finition = p.finitions[rang];
          if (finition) actions.reglerFinition(finition);
          break;
        }
        case 'decor': {
          const decor = p.decors[rang];
          if (decor) actions.decorer(decor);
          break;
        }
      }
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [actions, choisirPoste]);

  const surTapisTouche = (evenement: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const conteneur = conteneurRef.current;
    if (!canvas || !conteneur) return;
    const cadre = canvas.getBoundingClientRect();
    const poste = posteAuPoint(
      partieRef.current.chaine,
      cadre.width,
      cadre.height,
      evenement.clientX - cadre.left,
      evenement.clientY - cadre.top,
    );
    if (poste) choisirPoste(poste as Poste);
  };

  const relancer = () => {
    partieRef.current = nouvellePartie(mode, (Date.now() ^ 0x5f3a) >>> 0, cible);
    effetsRef.current = [];
    vitrineRef.current = null;
    copiesRef.current = 0;
    finieRef.current = false;
    pauseRef.current = false;
    manuelRef.current = null;
    dernierTicRef.current = -1;
    setFin(null);
    setPause(false);
    setInstantane(partieRef.current);
    if (reglages.son) demarrerMusique();
  };

  const quitter = () => {
    majCarnet(carnetRef.current);
    aller({ nom: 'accueil' });
  };

  return (
    <div className="jeu">
      <Hud
        partie={instantane}
        onPause={basculerPause}
        son={reglages.son}
        onSon={() => majReglages({ ...reglages, son: !reglages.son })}
      />

      <div className="scene" ref={conteneurRef}>
        <canvas ref={canvasRef} onPointerDown={surTapisTouche} />
        {annonce && (
          <div className="annonce-palier">
            <h3>
              Palier {annonce.numero} — {annonce.titre}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.85rem' }}>{annonce.devise}</p>
          </div>
        )}
      </div>

      <Pupitres
        chaine={instantane.chaine}
        poste={posteOuvert}
        choisirPoste={choisirPoste}
        tout={large}
        actions={actions}
      />

      {pause && !fin && (
        <div className="voile" role="dialog" aria-modal="true" aria-label="Pause">
          <div className="panneau">
            <h2>Pause</h2>
            <p>
              Palier {instantane.numeroPalier} — {palier(instantane.numeroPalier).titre}.{' '}
              {palier(instantane.numeroPalier).devise}
            </p>
            <p style={{ fontSize: '0.88rem', opacity: 0.75 }}>
              Au clavier : les chiffres agissent sur le pupitre ouvert, l’espace défourne, les
              flèches changent de pupitre.
            </p>
            <div className="panneau-actions">
              <button type="button" className="bouton bouton--rose" onClick={basculerPause}>
                Reprendre
              </button>
              <button type="button" className="bouton bouton--fantome" onClick={quitter}>
                Quitter
              </button>
            </div>
          </div>
        </div>
      )}

      {fin && (
        <Fin
          partie={fin}
          carnet={carnetRef.current}
          copies={copiesRef.current}
          onRejouer={relancer}
          onQuitter={quitter}
          aller={aller}
        />
      )}
    </div>
  );
}

/** Le poste actif, exposé pour les tests : la même règle que celle de l'écran. */
export function posteDeTest(partie: Partie, temps: number): Poste {
  return pupitreAMontrer(partie.chaine, null, 0, temps);
}

/** Le titre d'un poste, utile aux annonces vocales. */
export function titreDuPoste(poste: Poste): string {
  return repereDe(poste).titre;
}
