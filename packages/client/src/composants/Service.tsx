/**
 * L'écran de service : trois bandes, une boucle, et rien d'autre.
 *
 * La file en haut, le tapis au milieu, le pupitre en bas. L'état de la partie
 * vit dans une référence (il change soixante fois par seconde) ; le canvas est
 * nourri sans passer par React ; la file et le pupitre sont du DOM, rendus
 * depuis la **vue** (`vue.ts`), et ne sont refaits que lorsque la signature de
 * cette vue change. La signature est calculée sur la vue, pas sur l'état : rien
 * de ce que l'écran affiche ne peut donc changer sans qu'elle change.
 *
 * Ce qui encombrait `Jeu.tsx` (802 lignes, 14 effets) est sorti : les gestes
 * dans `gestes.ts`, le clavier dans `clavier.ts`, la reprise dans `reprise.ts`
 * et `Reprise.tsx`, la clôture dans `cloture.ts`, la pause dans `Pause.tsx`,
 * la scène dans `rendu/scene.ts`.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Carnet, Gateau, Mode, Partie, Piece } from '@tartotom/engine';
import { jouer, nouvellePartie, pieceAuPoste, prochainGeste, resteAServir } from '@tartotom/engine';
import { annonce } from '../annonce';
import { auBanc, brancherLeBanc } from '../banc';
import * as bruit from '../audio/bruitages';
import { arreterMusique, demarrerMusique } from '../audio/musique';
import { commandeDuClavier, executer } from '../clavier';
import { cloturerLaPartie } from '../cloture';
import type { Ecran } from '../ecrans';
import { ajuster } from '../rendu/echelle';
import { planifier } from '../rendu/plan';
import { dessinerScene } from '../rendu/scene';
import { CADENCE_REPRISE, ecrireReprise, effacerReprise, repriseDe } from '../reprise';
import type { ReglagesJoueur } from '../stockage';
import type { Vue } from '../vue';
import { signatureDeLaVue, vue as calculerLaVue } from '../vue';
import { File } from './File';
import { Fin } from './Fin';
import type { Atelier } from './gestes';
import {
  accueillir,
  atelierNeuf,
  encaisser,
  fabriquerActions,
  jeterLeGateau,
  obturateurs,
  prelever,
  souffler,
  vieillir,
} from './gestes';
import { Pause } from './Pause';
import { Pupitre } from './Pupitre';
import { Reprise } from './Reprise';
import { useSon } from './useSon';
import { VerdictLivraison } from './VerdictLivraison';

interface Props {
  mode: Mode;
  numeroService?: number;
  cible?: Gateau;
  carnet: Carnet;
  majCarnet: (carnet: Carnet) => void;
  reglages: ReglagesJoueur;
  majReglages: (reglages: ReglagesJoueur) => void;
  aller: (ecran: Ecran) => void;
  /** Pour les tests et l'automate : une graine fixe, un état de départ, une oreille. */
  graine?: number;
  depart?: Partie;
  onEtat?: (partie: Partie) => void;
}

/** Sous cette largeur, un seul groupe de pupitre à la fois. */
const ETROIT = 720;

function graineDuMoment(): number {
  return (Date.now() ^ 0x5f3a) >>> 0;
}

/** L'abscisse du centre de chaque carte de la file, dans le repère du canvas. */
function mesurerLesAncres(canvas: HTMLCanvasElement): Record<number, number> {
  const ancres: Record<number, number> = {};
  const gauche = canvas.getBoundingClientRect().left;
  for (const el of document.querySelectorAll<HTMLElement>('[data-piece]')) {
    const r = el.getBoundingClientRect();
    ancres[Number(el.dataset.piece)] = r.left + r.width / 2 - gauche;
  }
  return ancres;
}

function estEtroit(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < ETROIT;
}

export function Service(props: Props) {
  const { mode, numeroService, cible, aller, majCarnet, onEtat } = props;
  const options = useMemo(
    () => ({ ...(numeroService !== undefined ? { numeroService } : {}), ...(cible ? { cible } : {}) }),
    [numeroService, cible],
  );
  const neuve = useCallback(
    () => nouvellePartie(mode, props.graine ?? graineDuMoment(), options),
    [mode, options, props.graine],
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const conteneurRef = useRef<HTMLDivElement>(null);
  // L'atelier : tout ce que la boucle lit et écrit, hors de React.
  const a = useRef<Atelier>(atelierNeuf(props.depart ?? neuve(), props.carnet, props.reglages)).current;
  a.reglages.current = props.reglages;
  const derniereEcritureRef = useRef(0);
  const etroitRef = useRef(estEtroit());
  const signatureRef = useRef('');
  // La vue de la dernière image, vivante : `instantane` ne change qu'à la
  // signature, et le banc d'essai doit voir ce que l'écran montre *maintenant*.
  const vueRef = useRef<Vue | null>(null);

  const [instantane, setInstantane] = useState<{ partie: Partie; vue: Vue }>(() => ({
    partie: a.partie.current,
    vue: calculerLaVue({ partie: a.partie.current, vitrine: [], verdict: null, etroit: etroitRef.current }),
  }));
  const [pause, setPause] = useState(false);
  const [fin, setFin] = useState<{ partie: Partie; suivantOuvert: boolean } | null>(null);
  const [reprise, setReprise] = useState<Partie | null>(() =>
    props.depart ? null : repriseDe(mode, numeroService),
  );
  if (reprise) a.pause.current = true;

  const terminer = useCallback(
    (p: Partie) => {
      a.finie.current = true;
      arreterMusique();
      effacerReprise();
      const bilan = cloturerLaPartie(a.carnet.current, p, a.copies.current);
      if (p.mode === 'service' && bilan.etoiles > 0) bruit.reussite(bilan.etoiles);
      else bruit.finir();
      a.carnet.current = bilan.carnet;
      majCarnet(bilan.carnet);
      setFin({ partie: p, suivantOuvert: bilan.suivantOuvert });
    },
    [a, majCarnet],
  );

  // La boucle. Un seul effet, monté une fois : tout ce qui change passe par l'atelier.
  useEffect(() => {
    const canvas = canvasRef.current;
    const conteneur = conteneurRef.current;
    if (!canvas || !conteneur) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let image = 0;
    let images = 0;
    let mesurer = true;
    let dernier = performance.now();

    const tour = (maintenant: number) => {
      const dt = Math.min(0.12, Math.max(0, (maintenant - dernier) / 1000));
      dernier = maintenant;
      const r = a.reglages.current;

      if (!a.pause.current && !a.finie.current) {
        const avant = a.partie.current.chaine.pieces;
        const retour = jouer(a.partie.current, dt);
        a.partie.current = retour.partie;
        for (const piece of retour.partie.chaine.pieces) {
          if (!avant.some((x) => x.id === piece.id)) accueillir(a, piece);
        }
        for (const livraison of retour.livraisons) encaisser(a, livraison);
        for (const f of retour.franchissements) prelever(a, f);
        if (retour.viesPerdues > 0) {
          bruit.perdreUneVie();
          // La dernière bougie : la seule secousse forte du jeu.
          if (retour.partie.vies <= 0) a.secousse.declencher(7);
        }
        if (retour.nouveauPalier) bruit.monterDePalier();
        const auFour = pieceAuPoste(a.partie.current.chaine, 'four', (p: Piece) => p.defourneA !== null);
        if (auFour && !r.calme && Math.random() < 0.25) souffler(a, 'vapeur', auFour.x, 1, 0.35);
        if (retour.vientDeFinir) terminer(retour.partie);
        else if (a.temps.current - derniereEcritureRef.current >= CADENCE_REPRISE) {
          derniereEcritureRef.current = a.temps.current;
          ecrireReprise(a.partie.current);
        }
      }

      vieillir(a, dt);

      const dim = ajuster(canvas, ctx, conteneur.clientWidth, conteneur.clientHeight);
      a.plan.current = planifier(dim.largeur, dim.hauteur);
      // Le haut de chaque fil : l'abscisse de la carte dans la file, mesurée
      // l'image qui suit un changement de DOM, et une fois par demi-seconde
      // sinon (la file peut défiler sous le doigt).
      images += 1;
      if (mesurer || images % 30 === 0) {
        mesurer = false;
        a.ancres.current = mesurerLesAncres(canvas);
      }

      const v = calculerLaVue({
        partie: a.partie.current,
        vitrine: a.vitrine.current,
        verdict: a.verdict.current,
        etroit: etroitRef.current,
        motifs: r.motifs,
      });
      vueRef.current = v;
      // L'avertissement sonore : la première image où une échéance passe sous
      // 1,5 s, et elle seule. `bruit.alerte` tient la mémoire par moule et par
      // poste — le plan la rangeait ici, elle est dans les bruitages pour que
      // son test la voie.
      if (!a.pause.current && !a.finie.current) {
        for (const g of v.pupitre) {
          if (g.urgent && g.cibleId !== null) bruit.alerte(g.cibleId, g.poste);
        }
      }

      dessinerScene(
        ctx,
        {
          chaine: a.partie.current.chaine,
          vue: v,
          effets: a.effets.current,
          vitrine: a.vitrine.current,
          entrees: a.entrees.current,
          temps: a.temps.current,
          calme: r.calme,
          motifs: r.motifs,
          nuee: a.nuee,
          secousse: a.secousse,
          ancres: a.ancres.current,
          obturateurs: obturateurs(a),
        },
        dim.largeur,
        dim.hauteur,
      );

      const p = a.partie.current;
      const signature = `${signatureDeLaVue(v)}|${p.score}|${p.vies}|${p.livrees}`;
      if (signature !== signatureRef.current) {
        signatureRef.current = signature;
        mesurer = true;
        setInstantane({ partie: p, vue: v });
        onEtat?.(p);
      }
      image = requestAnimationFrame(tour);
    };
    image = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(image);
  }, [a, onEtat, terminer]);

  useSon(props.reglages);

  /*
   * Le banc d'essai (tâche 8.2).
   *
   * L'automate lit l'état vivant et le geste que la stratégie de `simulation.ts`
   * ferait — la même fonction pure que le moteur, pas une copie —, puis il va
   * presser **ce bouton-là** dans le DOM. Si l'écran ne lui laisse pas faire ce
   * que le moteur autorise, c'est l'écran qui a tort, et c'est tout ce qu'on
   * cherche à mesurer.
   *
   * `auBanc()` est faux partout sauf sur cette machine avec `banc=1` dans
   * l'adresse : en ligne, cet effet ne s'exécute jamais.
   */
  useEffect(() => {
    if (!auBanc()) return;
    return brancherLeBanc({
      partie: () => a.partie.current,
      vue: () =>
        vueRef.current ??
        calculerLaVue({ partie: a.partie.current, vitrine: [], verdict: null, etroit: etroitRef.current }),
      geste: () => (a.pause.current || a.finie.current ? null : prochainGeste(a.partie.current)),
      pause: () => a.pause.current,
    });
  }, [a]);

  // Un service qui commence n'a encore averti de rien.
  useEffect(() => bruit.oublierAlertes(), []);

  const mettreEnPause = useCallback(
    (oui: boolean) => {
      if (a.finie.current) return;
      a.pause.current = oui;
      setPause(oui);
    },
    [a],
  );

  // La largeur décide du mode étroit ; un onglet caché met en pause.
  useEffect(() => {
    const surTaille = () => {
      etroitRef.current = estEtroit();
      signatureRef.current = '';
    };
    const surVisibilite = () => {
      if (document.hidden) mettreEnPause(true);
    };
    window.addEventListener('resize', surTaille);
    document.addEventListener('visibilitychange', surVisibilite);
    return () => {
      window.removeEventListener('resize', surTaille);
      document.removeEventListener('visibilitychange', surVisibilite);
    };
  }, [mettreEnPause]);

  const actions = useMemo(() => fabriquerActions(a), [a]);
  const jeter = useCallback(() => jeterLeGateau(a), [a]);

  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      const c = commandeDuClavier(e, a.partie.current.chaine.palier, a.partie.current.chaine.reglages);
      if (!c) return;
      e.preventDefault();
      if (c.type === 'fermer') {
        if (a.pause.current && !reprise) mettreEnPause(false);
      } else if (c.type === 'pause') mettreEnPause(!a.pause.current);
      else if (c.type === 'jeter') jeter();
      else executer(c, actions);
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [a, actions, jeter, mettreEnPause, reprise]);

  const relancer = (depuis?: Partie) => {
    a.partie.current = depuis ?? neuve();
    // Les avertissements déjà donnés appartiennent au service qui s'achève :
    // les garder rendrait le suivant muet sur ses premiers moules.
    bruit.oublierAlertes();
    a.effets.current = [];
    a.verdict.current = null;
    a.vitrine.current = [];
    a.entrees.current = [];
    a.nuee.vider();
    a.secousse.vider();
    a.copies.current = 0;
    a.finie.current = false;
    a.pause.current = false;
    derniereEcritureRef.current = a.temps.current;
    if (!depuis) effacerReprise();
    setReprise(null);
    setFin(null);
    setPause(false);
    signatureRef.current = '';
    // Le son suit le volume partagé : `useSon` le rallume à la bonne valeur,
    // et relancer la musique ici la ferait repartir même coupée.
    demarrerMusique();
  };

  const quitter = () => {
    majCarnet(a.carnet.current);
    aller({ nom: 'accueil' });
  };

  const { partie, vue } = instantane;
  // La voix du tapis : recalculée quand la signature change, et pas plus souvent.
  const voix = useMemo(() => annonce(vue), [vue]);
  return (
    <div className={`service${vue.auFour ? ' service--au-four' : ''}`}>
      <File
        vue={vue}
        onJeter={jeter}
        onPause={() => mettreEnPause(true)}
        score={partie.score}
        vies={partie.vies}
        reste={resteAServir(partie)}
        motifs={props.reglages.motifs}
        calme={props.reglages.calme}
      />
      <div className="tapis" data-testid="tapis" ref={conteneurRef}>
        <canvas ref={canvasRef} role="img" aria-label={`Le tapis. ${voix}`} />
        <p role="status" aria-live="polite" className="pour-lecteur">
          {voix}
        </p>
        {vue.verdict && <VerdictLivraison verdict={vue.verdict} motifs={props.reglages.motifs} />}
      </div>
      <Pupitre vue={vue} actions={actions} calme={props.reglages.calme} />

      {reprise && !fin && (
        <Reprise partie={reprise} onReprendre={() => relancer(reprise)} onRepartir={() => relancer()} />
      )}
      {pause && !fin && !reprise && (
        <Pause
          partie={partie}
          onReprendre={() => mettreEnPause(false)}
          onRecommencer={() => relancer()}
          onQuitter={quitter}
        />
      )}
      {fin && (
        <Fin
          partie={fin.partie}
          carnet={a.carnet.current}
          copies={a.copies.current}
          suivantOuvert={fin.suivantOuvert}
          calme={props.reglages.calme}
          onRejouer={() => relancer()}
          onQuitter={quitter}
          aller={aller}
        />
      )}
    </div>
  );
}
