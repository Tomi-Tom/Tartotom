#!/usr/bin/env node
/**
 * L'automate qui joue les dix services — dans un vrai navigateur, sur les
 * vrais boutons.
 *
 *   npm run build && npx vite preview --port 5199 -w @tartotom/client
 *   node scripts/jouer-les-dix.mjs http://localhost:5199
 *
 * Il **complète** la simulation du moteur (`jouerParfaitement`, tâche 1.10)
 * sans la remplacer. La simulation prouve que le jeu est gagnable ; celui-ci
 * prouve que **l'écran laisse gagner**. C'est exactement l'écart qui a rendu
 * v1 injouable avec un moteur juste et deux cent vingt tests verts : la
 * traduction état → affichage était fausse, et rien ne la regardait.
 *
 * La stratégie n'est pas réécrite ici. Elle vient de `prochainGeste`, la
 * fonction pure de `simulation.ts` que le banc d'essai publie dans la page
 * (`window.__tartotom.geste()`). L'automate ne décide de rien : il demande au
 * moteur ce qu'un bon joueur ferait, cherche **ce bouton-là** dans le DOM par
 * son `data-poste` / `data-cle`, et le presse. Un bouton absent, éteint,
 * recouvert ou hors écran ne se presse pas — et c'est exactement le genre de
 * défaut qu'on cherche.
 *
 * Deux choses volontairement honnêtes, et deux seulement :
 *
 * 1. le clic passe par `HTMLButtonElement.click()` dans la page, et non par la
 *    souris de Playwright. C'est bien le vrai bouton du DOM qui est pressé,
 *    avec son `disabled`, son gestionnaire React et sa vue — mais sans le
 *    coût de deux allers-retours par geste, qui fausserait la mesure de durée
 *    qu'on est venu prendre. La visibilité et la taille des cibles sont
 *    mesurées ailleurs, par l'audit mobile (tâche 8.3) ;
 * 2. le service est joué au temps réel du navigateur, donc la durée mesurée
 *    inclut la latence de l'automate. Elle est comparée à l'intervalle large
 *    du plan — [90 s, 180 s] — et non aux 92-135 s de la simulation pure.
 *
 * Sortie 1 dès qu'un service sort de l'intervalle ou rend moins de trois
 * étoiles.
 */

import { chromium } from 'playwright';

const BASE = (process.argv[2] ?? 'http://localhost:5196').replace(/\/$/, '');
/** `--depuis 6` reprend au sixième : de quoi rejouer ce qui a échoué sans tout refaire. */
const DEPUIS = Number(process.argv[process.argv.indexOf('--depuis') + 1]) || 1;
const SERVICES = 10;
const DUREE_MIN = 90;
const DUREE_MAX = 180;
/** Au-delà, le service ne finit pas : l'automate n'attend pas indéfiniment. */
const PATIENCE = 300_000;
/** Le pas de l'automate. Un joueur ne tape pas soixante fois par seconde. */
const PAS = 40;
/**
 * Combien de temps un bouton a le droit d'être injoignable.
 *
 * Le pupitre est du DOM, refait quand la **signature de la vue** change ; la
 * stratégie, elle, lit l'état vivant à soixante images par seconde. Il arrive
 * donc qu'un moule entre dans une zone et que le moteur veuille verser une
 * image avant que React n'ait rallumé le bouton. Une ou deux images de retard,
 * c'est l'écran qui rattrape ; une demi-seconde, c'est l'écran qui empêche —
 * et c'est exactement le défaut que la tâche 8.2 est venue chercher.
 */
const RETARD_TOLERE = 0.5;

const vert = (t) => `\x1b[32m${t}\x1b[0m`;
const rouge = (t) => `\x1b[31m${t}\x1b[0m`;
const sec = (n) => `${n.toFixed(1).replace('.', ',')} s`;

/**
 * Un tour d'automate, tout entier dans la page : lire le geste, trouver le
 * bouton, le presser, rendre l'état. Un aller-retour, pas quatre.
 */
const UN_TOUR = () => {
  const banc = window.__tartotom;
  if (!banc) return { banc: false };
  const p = banc.partie();
  const etat = {
    banc: true,
    finie: p.finie,
    livrees: p.livrees,
    parfaits: p.parfaits,
    faches: p.faches,
    vies: p.vies,
    score: p.score,
    presse: null,
    manquant: null,
    panneau: null,
  };
  if (p.finie) return etat;

  /*
   * Un panneau suspend la partie, et un automate qui l'ignore attend pour
   * rien. Celui de la reprise s'ouvre après un rechargement en plein service
   * (P2 de l'audit) : l'automate répond ce qu'il veut mesurer — un service
   * neuf — en pressant « Repartir de zéro », exactement comme un joueur.
   */
  if (banc.pause()) {
    const dialogue = document.querySelector('[role="dialog"]');
    etat.panneau = dialogue?.getAttribute('aria-label') ?? 'panneau sans nom';
    const reponse = [...(dialogue?.querySelectorAll('button') ?? [])].find((x) =>
      /repartir|reprendre le jeu|reprendre$/i.test((x.textContent ?? '').trim()),
    );
    if (reponse) {
      reponse.click();
      etat.presse = `panneau/${(reponse.textContent ?? '').trim()}`;
    }
    return etat;
  }

  const g = banc.geste();
  if (!g) return etat;

  const groupe = document.querySelector(`[data-poste="${g.poste}"]`);
  const bouton = groupe?.querySelector(`button[data-cle="${g.cle}"]`);
  if (!bouton) {
    etat.manquant = `${g.poste}/${g.cle}${groupe ? ' (bouton absent du groupe)' : ' (groupe absent)'}`;
    return etat;
  }
  if (bouton.disabled) {
    etat.manquant = `${g.poste}/${g.cle} (bouton éteint)`;
    return etat;
  }
  bouton.click();
  etat.presse = `${g.poste}/${g.cle}`;
  return etat;
};

/** Joue un service, et rend sa mesure. */
async function jouerUnService(page, numero) {
  /*
   * Deux précautions dans une seule adresse.
   *
   * `service=<n>` est répété dans la requête et pas seulement derrière le
   * dièse : deux adresses qui ne diffèrent que par leur hachage ne rechargent
   * pas la page, et l'automate hériterait du banc du service précédent — déjà
   * fini, d'où dix services mesurés à 0,0 s.
   *
   * `semer=1` ouvre les dix services d'emblée. Sans lui, chaque service
   * dépendrait de la réussite du précédent : un seul raté et les neuf autres
   * ne seraient plus mesurés mais *bloqués*, ce qui est un tout autre
   * diagnostic — et l'automate ne pourrait pas reprendre au sixième.
   */
  await page.goto(`${BASE}/?banc=1&semer=1&service=${numero}#/service/${numero}`, {
    waitUntil: 'load',
  });
  // Le rideau descend avant que l'écran de service ne se monte, et la partie
  // doit être celle qu'on a demandée, et pas encore finie.
  await page.waitForFunction(
    (n) => {
      const b = window.__tartotom;
      if (!b) return false;
      const p = b.partie();
      return !p.finie && p.numeroPalier === n;
    },
    numero,
    { timeout: 15_000 },
  );

  const depart = Date.now();
  let dernier = null;
  const manquants = new Map();
  const panneaux = new Map();
  let gestes = 0;
  // Le plus long moment, en secondes, où le bouton que la stratégie désigne
  // est resté hors d'atteinte — c'est la mesure, pas le décompte.
  let retardCourant = 0;
  let pireRetard = 0;
  let pireQuoi = null;

  for (;;) {
    const etat = await page.evaluate(UN_TOUR);
    if (!etat.banc) throw new Error(`service ${numero} : le banc a disparu de la page`);
    dernier = etat;
    if (etat.presse) gestes += 1;
    if (etat.manquant) {
      manquants.set(etat.manquant, (manquants.get(etat.manquant) ?? 0) + 1);
      retardCourant += PAS / 1000;
      if (retardCourant > pireRetard) {
        pireRetard = retardCourant;
        pireQuoi = etat.manquant;
      }
    } else {
      retardCourant = 0;
    }
    if (etat.panneau) panneaux.set(etat.panneau, (panneaux.get(etat.panneau) ?? 0) + 1);
    if (etat.finie) break;
    if (Date.now() - depart > PATIENCE) {
      // Dire *pourquoi* on abandonne : un service qui n'avance pas et un
      // service qui n'est pas fini ne se réparent pas de la même façon.
      const cause = etat.panneau
        ? `un panneau attend une réponse (« ${etat.panneau} »)`
        : `${etat.livrees} gâteaux livrés, ${etat.vies} vies`;
      throw new Error(`service ${numero} : pas fini au bout de ${PATIENCE / 1000} s — ${cause}`);
    }
    await page.waitForTimeout(PAS);
  }

  // Les étoiles sont celles que **l'écran de fin** annonce, lues dans le
  // libellé que le lecteur d'écran entend : « 3 étoiles sur 3 ». C'est ce que
  // le joueur voit, et donc ce qu'on mesure — pas ce que le moteur pense.
  const libelle = await page
    .locator('.etoiles[aria-label]')
    .first()
    .getAttribute('aria-label', { timeout: 10_000 })
    .catch(() => null);
  const etoiles = libelle === null ? null : Number(libelle.match(/^(\d)/)?.[1] ?? NaN);

  return {
    numero,
    secondes: (Date.now() - depart) / 1000,
    etoiles: etoiles === null ? null : Number(etoiles),
    livrees: dernier.livrees,
    parfaits: dernier.parfaits,
    faches: dernier.faches,
    gestes,
    manquants: [...manquants.entries()],
    panneaux: [...panneaux.entries()],
    pireRetard: Math.round(pireRetard * 100) / 100,
    pireQuoi,
  };
}

const navigateur = await chromium.launch({ headless: true });
// 1280×800 : tous les postes sont au pupitre à la fois. Le mode étroit n'en
// montre qu'un, et ce qu'il cache est l'affaire de l'audit mobile.
const contexte = await navigateur.newContext({ viewport: { width: 1280, height: 800 } });
const page = await contexte.newPage();
const fautes = [];
page.on('pageerror', (e) => fautes.push(`exception : ${e.message.split('\n')[0]}`));

const mesures = [];
let rate = false;
try {
  for (let n = DEPUIS; n <= SERVICES; n += 1) {
    const m = await jouerUnService(page, n);
    mesures.push(m);
    const horsCible = m.secondes < DUREE_MIN || m.secondes > DUREE_MAX;
    const pasTroisEtoiles = m.etoiles !== 3;
    const bloque = m.pireRetard > RETARD_TOLERE;
    if (horsCible || pasTroisEtoiles || bloque) rate = true;
    const etoiles = m.etoiles === null ? '???' : '★'.repeat(m.etoiles).padEnd(3, '☆');
    const ligne =
      `S${String(n).padEnd(2)} ${etoiles}  ${sec(m.secondes).padStart(8)}  ` +
      `${String(m.livrees).padStart(2)} livrés  ${String(m.parfaits).padStart(2)} parfaits  ` +
      `${m.faches} fâchés  ${String(m.gestes).padStart(3)} gestes`;
    console.log(horsCible || pasTroisEtoiles ? rouge(ligne) : ligne);
    if (m.pireQuoi) {
      const ligne = `     bouton hors d'atteinte ${sec(m.pireRetard)} au plus : ${m.pireQuoi}`;
      console.log(bloque ? rouge(ligne) : ligne);
    }
    for (const [quoi, combien] of m.panneaux) {
      console.log(`     panneau rencontré ${combien} fois : ${quoi}`);
    }
  }
} finally {
  await contexte.close();
  await navigateur.close();
}

for (const f of new Set(fautes)) {
  rate = true;
  console.log(rouge(`     ${f}`));
}

const durees = mesures.map((m) => m.secondes);
const pire = Math.max(0, ...mesures.map((m) => m.pireRetard));
const resume =
  `${mesures.length} service${mesures.length > 1 ? 's' : ''} joué${mesures.length > 1 ? 's' : ''} : ` +
  `${mesures.every((m) => m.etoiles === 3) ? 'trois étoiles partout' : 'étoiles manquantes'}, ` +
  `durées entre ${sec(Math.min(...durees))} et ${sec(Math.max(...durees))}, ` +
  `bouton hors d'atteinte ${sec(pire)} au plus (toléré : ${sec(RETARD_TOLERE)}).`;
console.log(rate ? rouge(resume) : vert(resume));
process.exit(rate ? 1 : 0);
