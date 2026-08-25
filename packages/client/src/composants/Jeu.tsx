/**
 * L'écran de jeu : la boucle, les entrées, et rien d'autre.
 *
 * Le partage des tâches est strict. Le canvas rend soixante images par seconde
 * depuis une référence mutable, sans jamais passer par React. Les pupitres, eux,
 * sont du HTML — donc de vraies cibles tactiles, de vrais boutons, de vrais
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
import type {
  Carnet,
  Decor,
  Finition,
  Forme,
  Franchissement,
  Garniture,
  Gateau,
  Glacage,
  Livraison,
  Mode,
  Palier,
  Parfum,
  Partie,
  Piece,
  Poste,
} from '@tartopom/engine';
import {
  ETAGES_MAX,
  MAISON,
  dejaRates,
  SEUIL_POUBELLE,
  basculerDecor,
  cloturer,
  coder,
  defourner as defournerChaine,
  deposer,
  etoilesParService,
  jeter as jeterDeLaPartie,
  jouer,
  noterJete,
  nouvellePartie,
  objectifsDe,
  palier,
  pieceAJeter,
  pieceAuPoste,
  regler,
  repereDe,
  retenirLecon,
  serviceOuvert,
  verser as verserChaine,
} from '@tartopom/engine';
import * as bruit from '../audio/bruitages';
import { arreterMusique, demarrerMusique } from '../audio/musique';
import { activerSon, auPremierGeste, endormir, reglerVolume } from '../audio/moteur';
import { ACTIONS, cibleDuPoste, margeDuPoste, occupations, signatureRemede } from '../conseil';
import type { Ecran } from '../ecrans';
import type { Lecon } from '../lecons';
import { leconAMontrer, posteDeLaLecon } from '../lecons';
import { ajuster } from '../rendu/echelle';
import { Nuee, Secousse } from '../rendu/particules';
import { attendreLesPolices } from '../rendu/polices';
import type { Effet, EtatVitrine } from '../rendu/scene';
import { dessinerScene, pointDeSortie, pointDuPoste } from '../rendu/scene';
import type { ReglagesJoueur } from '../stockage';
import { Fin } from './Fin';
import { Hud } from './Hud';
import type { ActionsPupitre } from './Pupitres';
import { Pupitres } from './Pupitres';

interface Props {
  mode: Mode;
  numeroService?: number;
  cible?: Gateau;
  carnet: Carnet;
  majCarnet: (carnet: Carnet) => void;
  reglages: ReglagesJoueur;
  majReglages: (reglages: ReglagesJoueur) => void;
  aller: (ecran: Ecran) => void;
}

/** Au-delà, l'écran a la place de montrer les sept pupitres en même temps. */
const LARGEUR_TABLEAU = 900;

function graineDuMoment(): number {
  return (Date.now() ^ 0x5f3a) >>> 0;
}

/**
 * Le gâteau qui mérite vraiment la poubelle.
 *
 * `pieceAJeter` rend simplement le moule le plus avancé au-delà du milieu — et
 * en régime à trois moules, il y en a toujours un. Le bouton était donc rouge
 * vif, avec un prénom dedans, du début à la fin du service, et un anneau rouge
 * clignotait sous un gâteau qui n'avait rien de raté. Un signal permanent n'est
 * pas un signal : il apprend seulement à ignorer la couleur rouge, qui est
 * justement celle du client fâché.
 *
 * L'alarme ne s'allume donc que lorsque jeter est une bonne idée : un critère
 * déjà scellé est faux, ou le four a rendu autre chose que du doré.
 */
function piecePerdue(partie: Partie): Piece | undefined {
  const cible = pieceAJeter(partie.chaine);
  if (!cible) return undefined;
  const cuissonRatee = cible.passes.includes('four') && cible.gateau.cuisson !== 'dore';
  return dejaRates(cible) > 0 || cuissonRatee ? cible : undefined;
}

export function Jeu({ mode, numeroService, cible, carnet, majCarnet, reglages, majReglages, aller }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const conteneurRef = useRef<HTMLDivElement>(null);

  const options = useMemo(
    () => ({
      ...(numeroService !== undefined ? { numeroService } : {}),
      ...(cible ? { cible } : {}),
    }),
    [numeroService, cible],
  );

  const partieRef = useRef<Partie>(nouvellePartie(mode, graineDuMoment(), options));
  const carnetRef = useRef<Carnet>(carnet);
  const effetsRef = useRef<Effet[]>([]);
  const vitrineRef = useRef<EtatVitrine | null>(null);
  const nueeRef = useRef(new Nuee());
  const secousseRef = useRef(new Secousse());
  const tempsRef = useRef(0);
  const pauseRef = useRef(false);
  const finieRef = useRef(false);
  const moletteRef = useRef<Poste | null>(null);
  const copiesRef = useRef(0);
  const dernierTicRef = useRef(-1);
  const dimRef = useRef({ largeur: 360, hauteur: 480 });
  const leconRef = useRef<Lecon | null>(null);

  const [instantane, setInstantane] = useState<Partie>(partieRef.current);
  const [pause, setPause] = useState(false);
  const [fin, setFin] = useState<{ partie: Partie; suivantOuvert: boolean } | null>(null);
  const [annonce, setAnnonce] = useState<Palier | null>(null);
  const [lecon, setLecon] = useState<Lecon | null>(null);
  const [large, setLarge] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= LARGEUR_TABLEAU,
  );
  const signatureRef = useRef('');

  /** Ce qui, en changeant, justifie de refaire le HTML. */
  const signer = (p: Partie, molette: Poste | null, leconOuverte: string | null): string => {
    const r = p.chaine.reglages;
    const pieces = p.chaine.pieces
      .map(
        (x) =>
          `${x.id}:${x.gateau.couches.length}:${x.defourneA === null ? 0 : 1}:${x.gateau.decors.join('')}:${x.passes.length}`,
      )
      .join(';');
    return [
      p.score,
      p.vies,
      p.livrees,
      Math.ceil(p.chrono ?? 0),
      p.numeroPalier,
      p.serie,
      r.moule,
      r.garniture,
      r.glacage,
      r.finition,
      molette ?? '',
      // Ce qui allume ou éteint les boutons. Sans cette ligne, un moule entre
      // dans la zone de la pâte sans qu'aucune autre valeur suivie ne change,
      // le HTML n'est pas refait, et le jeu est injouable.
      occupations(p.chaine),
      // Le bouton Jeter affiche `piecePerdue`, pas `pieceAJeter` : signer l'un
      // en montrant l'autre laissait un prénom périmé dans le bouton jusqu'au
      // prochain changement de score.
      piecePerdue(p)?.id ?? 0,
      // Rien de continu ne se rend en HTML — mais la jauge d'échéance est du
      // HTML, et elle vit sur le bouton qu'on va presser. Huit crans : la barre
      // avance par sauts d'un huitième au lieu de rester figée puis de bondir,
      // et cela coûte huit re-rendus par traversée au lieu de mille deux cents.
      ACTIONS.map((poste) => Math.round((margeDuPoste(p.chaine, poste) ?? -1) * 8)).join(),
      // L'avertissement de molette : il apparaît deux secondes avant le
      // prélèvement, et disparaît dès qu'on a corrigé. Sans lui dans la
      // signature, il ne s'afficherait qu'au prochain changement de score.
      signatureRemede(p.chaine),
      leconOuverte ?? '',
      pieces,
    ].join('|');
  };

  const [molette, setMolette] = useState<Poste | null>(null);

  const ajouterEffet = (x: number, texte: string, couleur: string, gros = false) => {
    effetsRef.current.push({ x, texte, couleur, age: 0, duree: gros ? 1.5 : 1.1, gros });
    if (effetsRef.current.length > 24) effetsRef.current.splice(0, effetsRef.current.length - 24);
  };

  /** Une bouffée de particules à l'endroit d'un poste, si le mode calme le permet. */
  const souffler = useCallback(
    (sorte: Parameters<Nuee['emettre']>[0], position: number, combien: number, force = 1) => {
      if (reglages.calme) return;
      const { largeur, hauteur } = dimRef.current;
      const point = pointDuPoste(largeur, hauteur, position);
      nueeRef.current.emettre(sorte, point.x, point.y, combien, force);
    },
    [reglages.calme],
  );

  /**
   * Le moment où une molette est prélevée, rendu visible et audible.
   *
   * C'est la correction la plus importante de toute la boucle, et elle ne
   * change pas une ligne de mécanique. La règle fondatrice du jeu — *le réglage
   * appartient à la machine* — se joue à cet instant précis, et il était muet :
   * le gâteau changeait de couleur en franchissant un trait qu'on ne voyait
   * pas. On ne découvrait son erreur qu'à la vitrine, cinq secondes plus tard,
   * quand plus rien ne reliait la sanction au geste.
   *
   * Le poste concerné n'est pas nommé : c'est **la valeur emportée** qui
   * s'écrit, à l'endroit du tapis où elle vient d'être prise, dans la couleur du
   * verdict. Le nom du poste, on l'a déjà sous les yeux, peint sur sa plaque.
   */
  const marquerLePrelevement = useCallback(
    (f: Franchissement) => {
      if (!f.valeur) return;
      const position = repereDe(f.poste).position;
      bruit.prelever(f.juste);
      ajouterEffet(position, f.valeur, f.juste ? MAISON.okSombre : MAISON.alerte);
      souffler(f.juste ? 'sucre' : 'colere', position, f.juste ? 5 : 8, 0.5);
      if (!f.juste) secousseRef.current.declencher(2, 0.12);
    },
    [souffler],
  );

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
        b.parfait ? MAISON.ok : b.fache ? MAISON.alerte : MAISON.laiton,
        b.parfait,
      );

      if (!reglages.calme) {
        const { largeur, hauteur } = dimRef.current;
        const point = pointDeSortie(largeur, hauteur);
        if (b.parfait) {
          nueeRef.current.emettre('etincelle', point.x, point.y, 26, 1.6);
          nueeRef.current.emettre('coeur', point.x, point.y, 8, 0.8);
        } else if (b.fache) {
          nueeRef.current.emettre('colere', point.x, point.y, 14, 1.2);
          secousseRef.current.declencher(7);
        } else {
          nueeRef.current.emettre('sucre', point.x, point.y, 10, 0.9);
        }
      }
      bruit.livrer(b.etoiles, b.parfait);
    },
    [reglages.calme],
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
        for (const f of retour.franchissements) marquerLePrelevement(f);
        if (retour.viesPerdues > 0) bruit.perdreUneVie();
        if (retour.nouveauPalier) {
          bruit.monterDePalier();
          setAnnonce(retour.nouveauPalier);
          window.setTimeout(() => setAnnonce(null), 2600);
        }

        // La vapeur du four, tant qu'un gâteau y cuit.
        const auFour = pieceAuPoste(partieRef.current.chaine, 'four', (p) => p.defourneA !== null);
        if (auFour && !reglages.calme && Math.random() < 0.25) {
          souffler('vapeur', auFour.x, 1, 0.35);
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
          arreterMusique();
          const p = retour.partie;
          const { etoiles } = objectifsDe(p);
          if (p.mode === 'service' && etoiles > 0) bruit.reussite(etoiles);
          else bruit.finir();

          const avant = etoilesParService(carnetRef.current);
          carnetRef.current = cloturer(carnetRef.current, {
            mode: p.mode,
            score: p.score,
            meilleureSerie: p.meilleureSerie,
            ...(p.mode === 'service' ? { service: { numero: p.numeroPalier, etoiles } } : {}),
            ...(p.mode === 'defi' && p.cible
              ? { defi: { code: coder(p.cible), copies: copiesRef.current } }
              : {}),
          });
          const apres = etoilesParService(carnetRef.current);
          const suivant = p.numeroPalier + 1;
          const suivantOuvert =
            p.mode === 'service' &&
            !serviceOuvert(suivant, avant) &&
            serviceOuvert(suivant, apres);

          majCarnet(carnetRef.current);
          setFin({ partie: p, suivantOuvert });
        }
      }

      for (const effet of effetsRef.current) effet.age += dt;
      effetsRef.current = effetsRef.current.filter((e) => e.age < e.duree);
      if (vitrineRef.current) {
        vitrineRef.current.age += dt;
        if (vitrineRef.current.age > 2.4) vitrineRef.current = null;
      }
      nueeRef.current.avancer(dt);
      secousseRef.current.avancer(dt);

      const dim = ajuster(ctx.canvas, ctx, conteneur.clientWidth, conteneur.clientHeight);
      dimRef.current = { largeur: dim.largeur, hauteur: dim.hauteur };

      // Le didacticiel : une bulle, celle qui est à propos, tant qu'elle n'a
      // pas été close par le geste qu'elle demande.
      const enCours = leconRef.current;
      if (enCours && enCours.close(partieRef.current)) {
        carnetRef.current = retenirLecon(carnetRef.current, enCours.cle);
        leconRef.current = null;
        setLecon(null);
      } else if (enCours && !enCours.apropos(partieRef.current)) {
        // Le moment est passé sans que le geste soit fait : on retire la bulle
        // mais on ne la marque pas apprise. Elle reviendra la prochaine fois que
        // la situation se présente — une leçon qu'on n'a pas suivie n'est pas
        // une leçon reçue, et la laisser à l'écran après coup expliquerait un
        // poste que le moule a déjà quitté.
        leconRef.current = null;
        setLecon(null);
      } else if (!enCours && !finieRef.current) {
        const suivante = leconAMontrer(partieRef.current, carnetRef.current.appris);
        if (suivante) {
          leconRef.current = suivante;
          setLecon(suivante);
        }
      }

      dessinerScene(
        ctx,
        {
          chaine: partieRef.current.chaine,
          effets: effetsRef.current,
          vitrine: vitrineRef.current,
          posteActif: moletteRef.current,
          temps: tempsRef.current,
          calme: reglages.calme,
          nuee: nueeRef.current,
          secousse: secousseRef.current,
          motifs: reglages.motifs,
          aJeter: piecePerdue(partieRef.current)?.id ?? null,
          posteMontre: leconRef.current ? posteDeLaLecon(leconRef.current.cle) : null,
          leconOuverte: leconRef.current !== null,
        },
        dim.largeur,
        dim.hauteur,
      );

      const signature = signer(partieRef.current, moletteRef.current, leconRef.current?.cle ?? null);
      if (signature !== signatureRef.current) {
        signatureRef.current = signature;
        setInstantane(partieRef.current);
      }

      image = requestAnimationFrame(tour);
    };

    image = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(image);
  }, [encaisser, majCarnet, marquerLePrelevement, reglages.calme, reglages.motifs, souffler]);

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

  useEffect(
    () => () => {
      arreterMusique();
      endormir();
    },
    [],
  );

  useEffect(() => {
    const surTaille = () => setLarge(window.innerWidth >= LARGEUR_TABLEAU);
    window.addEventListener('resize', surTaille);
    return () => window.removeEventListener('resize', surTaille);
  }, []);

  // Le canvas mesure du texte pour décider si un libellé tient dans sa plaque.
  // Fait avant que les polices ne soient là, il mesure la police de secours, et
  // la première image du service décide de tailles qui ne vaudront plus rien une
  // seconde plus tard. On force donc une re-signature à l'arrivée des trois
  // familles ; l'image suivante remesure tout avec les bonnes chasses.
  useEffect(() => {
    let vivant = true;
    void attendreLesPolices().then(() => {
      if (vivant) signatureRef.current = '';
    });
    return () => {
      vivant = false;
    };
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

  const ouvrirMolette = useCallback((poste: Poste | null) => {
    moletteRef.current = poste;
    setMolette(poste);
    setInstantane(partieRef.current);
    signatureRef.current = '';
  }, []);

  const agir = useCallback((transformer: (p: Partie) => Partie) => {
    if (pauseRef.current || finieRef.current) return;
    partieRef.current = transformer(partieRef.current);
  }, []);

  const jeterLeGateau = useCallback(() => {
    if (pauseRef.current || finieRef.current) return;
    const avant = pieceAJeter(partieRef.current.chaine);
    if (!avant) return;
    const { partie } = jeterDeLaPartie(partieRef.current);
    partieRef.current = partie;
    carnetRef.current = noterJete(carnetRef.current);
    bruit.jeter();
    ajouterEffet(avant.x, '−40', MAISON.alerte);
    souffler('sucre', avant.x, 10, 0.7);
    secousseRef.current.declencher(3, 0.16);
  }, [souffler]);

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
        const avant = pieceAuPoste(
          partieRef.current.chaine,
          'pate',
          (x) => x.gateau.couches.length >= ETAGES_MAX,
        );
        if (!avant) return;
        agir((p) => ({ ...p, chaine: verserChaine(p.chaine, parfum) }));
        bruit.verser(avant.gateau.couches.length);
        souffler('farine', avant.x, 9, 0.8);
      },
      defourner: () => {
        const avant = pieceAuPoste(partieRef.current.chaine, 'four', (x) => x.defourneA !== null);
        if (!avant) return;
        agir((p) => ({ ...p, chaine: defournerChaine(p.chaine) }));
        const apres = partieRef.current.chaine.pieces.find((x) => x.id === avant.id);
        const bon = apres?.gateau.cuisson === 'dore';
        bruit.defourner(bon);
        ajouterEffet(avant.x, bon ? 'doré !' : (apres?.gateau.cuisson ?? ''), bon ? MAISON.laiton : MAISON.alerte);
        souffler('vapeur', avant.x, bon ? 14 : 7, 0.6);
        if (bon) souffler('etincelle', avant.x, 8, 1);
      },
      decorer: (decor: Decor) => {
        const avant = pieceAuPoste(partieRef.current.chaine, 'decor');
        if (!avant) return;
        const pose = !avant.gateau.decors.includes(decor);
        agir((p) => ({ ...p, chaine: basculerDecor(p.chaine, decor) }));
        bruit.decorer(pose);
        if (pose) souffler('sucre', avant.x, 7, 0.6);
      },
    }),
    [agir, souffler],
  );

  /**
   * Le clavier.
   *
   * Il suit la même séparation que l'écran : les touches d'**action** agissent
   * toujours, sans qu'aucun pupitre n'ait à être ouvert — c'était l'autre visage
   * du guichet unique, où défourner supposait d'avoir le bon onglet devant soi.
   *
   *   1 à 8   verser ce parfum          A à H   poser ce décor
   *   Espace  défourner                 Retour  jeter le gâteau visé
   *   M G L F ouvrir une molette        Échap   pause
   *
   * Une molette ouverte détourne les chiffres vers son propre choix : c'est le
   * seul cas où le contexte compte, et il est déclaré par le joueur lui-même.
   */
  useEffect(() => {
    const surTouche = (evenement: KeyboardEvent) => {
      if (evenement.metaKey || evenement.ctrlKey || evenement.altKey) return;
      const chaine = partieRef.current.chaine;
      const p = chaine.palier;
      const touche = evenement.key.toLowerCase();

      if (evenement.key === 'Escape') {
        evenement.preventDefault();
        if (moletteRef.current) ouvrirMolette(null);
        else basculerPause();
        return;
      }
      if (touche === 'p') {
        evenement.preventDefault();
        basculerPause();
        return;
      }
      if (evenement.key === ' ') {
        evenement.preventDefault();
        actions.defourner();
        return;
      }
      if (evenement.key === 'Backspace' || evenement.key === 'Delete') {
        evenement.preventDefault();
        jeterLeGateau();
        return;
      }

      const raccourcis: Record<string, Poste> = { m: 'moule', g: 'garniture', l: 'glacage', f: 'finition' };
      const demandee = raccourcis[touche];
      if (demandee && p.postes.includes(demandee)) {
        evenement.preventDefault();
        ouvrirMolette(moletteRef.current === demandee ? null : demandee);
        return;
      }

      const rang = Number.parseInt(evenement.key, 10) - 1;
      if (!Number.isNaN(rang) && rang >= 0) {
        evenement.preventDefault();
        const ouverte = moletteRef.current;
        if (ouverte === 'moule') {
          const forme = p.formes[rang];
          if (forme) actions.reglerMoule(forme);
        } else if (ouverte === 'garniture') {
          const garniture = p.garnitures[rang];
          if (garniture) actions.reglerGarniture(garniture);
        } else if (ouverte === 'glacage') {
          const glacage = p.glacages[rang];
          if (glacage) actions.reglerGlacage(glacage);
        } else if (ouverte === 'finition') {
          const finition = p.finitions[rang];
          if (finition) actions.reglerFinition(finition);
        } else {
          const parfum = p.parfums[rang];
          if (parfum) actions.verser(parfum);
        }
        return;
      }

      const lettre = 'abcdefgh'.indexOf(touche);
      if (lettre >= 0 && p.postes.includes('decor')) {
        evenement.preventDefault();
        const decor = p.decors[lettre];
        if (decor) actions.decorer(decor);
      }
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [actions, ouvrirMolette, jeterLeGateau]);

  const relancer = () => {
    partieRef.current = nouvellePartie(mode, graineDuMoment(), options);
    effetsRef.current = [];
    vitrineRef.current = null;
    nueeRef.current.vider();
    secousseRef.current.vider();
    copiesRef.current = 0;
    finieRef.current = false;
    pauseRef.current = false;
    moletteRef.current = null;
    setMolette(null);
    leconRef.current = null;
    dernierTicRef.current = -1;
    setLecon(null);
    setFin(null);
    setPause(false);
    setInstantane(partieRef.current);
    signatureRef.current = '';
    if (reglages.son) demarrerMusique();
  };

  const quitter = () => {
    majCarnet(carnetRef.current);
    aller({ nom: 'accueil' });
  };

  const viseeJeter = pieceAJeter(instantane.chaine);
  const perdue = piecePerdue(instantane);

  return (
    <div className="jeu">
      <Hud
        partie={instantane}
        onPause={basculerPause}
        aJeter={viseeJeter ? viseeJeter.commande.client.nom : null}
        perdu={perdue !== undefined}
        onJeter={jeterLeGateau}
      />

      <div className="scene" ref={conteneurRef}>
        <canvas ref={canvasRef} />
        {annonce && (
          <div className="annonce-palier">
            <h3>
              Palier {annonce.numero} — {annonce.titre}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.85rem' }}>{annonce.devise}</p>
          </div>
        )}
        {/*
          La bulle est **dans** la vitrine, posée dessus, et non intercalée entre
          la vitrine et le tableau de commande. Sous le tapis, elle poussait toute
          la scène vers le haut en apparaissant et la laissait retomber en
          partant — c'est-à-dire qu'elle déplaçait le tapis au moment précis où
          elle expliquait comment le lire.
        */}
        {lecon && !fin && (
          <div className="lecon" role="status">
            <strong>{lecon.titre}</strong>
            <p>{lecon.texte.replace(/\*\*/g, '')}</p>
          </div>
        )}
      </div>

      <Pupitres
        chaine={instantane.chaine}
        actions={actions}
        molette={molette}
        ouvrirMolette={ouvrirMolette}
        motifs={reglages.motifs}
        libelles={reglages.libelles}
      />

      {pause && !fin && (
        <div className="voile" role="dialog" aria-modal="true" aria-label="Pause">
          <div className="panneau">
            <h2>Pause</h2>
            <p>
              {instantane.service
                ? `Service ${instantane.service.numero} — ${instantane.service.titre}. ${instantane.service.devise}`
                : `${palier(instantane.numeroPalier).titre}. ${palier(instantane.numeroPalier).devise}`}
            </p>
            {instantane.service && (
              <ul className="objectifs">
                {objectifsDe(instantane).objectifs.map((o) => (
                  <li key={o.cle} className="objectif">
                    <span className="objectif-marque" aria-hidden="true">
                      ★
                    </span>
                    <span className="objectif-texte">
                      {o.texte}
                      {o.avancement && (
                        <em>
                          {' '}
                          — {o.avancement.fait} sur {o.avancement.sur}
                        </em>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p style={{ fontSize: '0.88rem', color: 'var(--encre-douce)' }}>
              Au clavier : <strong>espace</strong> défourne, <strong>1</strong> à{' '}
              <strong>8</strong> versent un parfum, <strong>A</strong> à <strong>H</strong> posent
              un décor, <strong>M G L F</strong> ouvrent une molette, <strong>retour arrière</strong>{' '}
              jette le gâteau visé.
            </p>
            <div className="panneau-actions">
              <button
                type="button"
                className="bouton bouton--fantome"
                aria-pressed={reglages.son}
                onClick={() => majReglages({ ...reglages, son: !reglages.son })}
              >
                {reglages.son ? '🔊 Couper le son' : '🔇 Remettre le son'}
              </button>
            </div>
            <div className="panneau-actions">
              <button type="button" className="bouton bouton--principal" onClick={basculerPause}>
                Reprendre
              </button>
              <button type="button" className="bouton bouton--fantome" onClick={relancer}>
                Recommencer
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
          partie={fin.partie}
          carnet={carnetRef.current}
          copies={copiesRef.current}
          suivantOuvert={fin.suivantOuvert}
          onRejouer={relancer}
          onQuitter={quitter}
          aller={aller}
        />
      )}
    </div>
  );
}

/** Le titre d'un poste, utile aux annonces vocales. */
export function titreDuPoste(poste: Poste): string {
  return repereDe(poste).titre;
}

/** Le seuil au-delà duquel la poubelle s'allume, réexposé pour l'aide. */
export { SEUIL_POUBELLE };
