#!/usr/bin/env node
/**
 * Quarante-quatre pixels, partout, sans exemption.
 *
 * C'est la deuxième loi de `docs/mobile.md` de la collection, et elle a été
 * payée par un audit où **les trois quarts des cibles trop petites étaient des
 * commandes jugées mineures** — un onglet, une pastille de réglage, un bouton
 * de son. C'est précisément parce qu'on les croit secondaires qu'on ne les
 * mesure pas.
 *
 * Le contrôle est statique : il lit la feuille de style et vérifie que chaque
 * classe qui habille quelque chose de cliquable déclare une hauteur minimale
 * suffisante. Il ne remplace pas l'audit au navigateur — il l'anticipe, et il
 * tourne en une milliseconde à chaque `npm run check`.
 *
 * Il se méfie de lui-même : une classe absente de la feuille est signalée comme
 * une faute du script, pas comme une cible conforme. Un contrôle qui ne trouve
 * rien parce qu'il cherche au mauvais endroit est pire qu'un contrôle absent.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = fileURLToPath(new URL('../packages/client/src/app.css', import.meta.url));
const MINIMUM = 44;

/**
 * Les classes qui habillent quelque chose sur quoi on tape.
 *
 * C'est une **liste blanche** : elle ne découvre rien toute seule. Un sélecteur
 * de commande entre donc ici au moment exact où il entre dans le JSX, et pas
 * plus tard — sinon le contrôle passe au vert en ne regardant rien, ce qui est
 * la seule façon dont il puisse nuire.
 *
 * (Les sélecteurs suivent les noms de classe, jamais l'inverse : la liste a
 * été refaite à la tâche 3.8 de la refonte, quand `.molette`, `.choix` du
 * pupitre et `.service-tete` ont disparu du JSX avec les écrans de v1.)
 */
const CIBLES = [
  '.bouton',
  '.lien-arcade',
  '.bouton-icone',
  '.molette-cran',
  '.bouton-action',
  '.onglet-poste',
  '.champ-code',
  '.code-partage code',
  '.bouton-jeter',
  '.bascule',
  '.service-vignette',
  '.curseur',
  // L'atelier garde ses `.choix` jusqu'à son rhabillage (tâche 6.2) : tant
  // qu'ils sont dans le JSX, ils se mesurent.
  '.choix',
];

const source = readFileSync(CSS, 'utf8');

/** Le corps de la première règle qui porte exactement ce sélecteur. */
function corpsDe(selecteur) {
  const echappe = selecteur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regle = new RegExp(`(^|,|\\})\\s*${echappe}\\s*\\{([^}]*)\\}`, 'm');
  const trouve = regle.exec(source);
  return trouve ? trouve[2] : null;
}

function hauteurDe(corps) {
  const trouve = /min-height\s*:\s*([^;]+);/.exec(corps);
  if (!trouve) return null;
  const valeur = trouve[1].trim();
  if (valeur === 'var(--cible)') return MINIMUM;
  const px = /^(\d+(?:\.\d+)?)px$/.exec(valeur);
  return px ? Number.parseFloat(px[1]) : null;
}

let fautes = 0;

// La variable de la maison doit valoir ce qu'elle promet.
const racine = corpsDe(':root');
const declaree = racine ? /--cible\s*:\s*(\d+)px/.exec(racine) : null;
if (!declaree || Number.parseInt(declaree[1], 10) < MINIMUM) {
  console.error(`:root — --cible vaut ${declaree ? declaree[1] : 'rien'}, il faut au moins ${MINIMUM}px`);
  fautes += 1;
}

for (const selecteur of CIBLES) {
  const corps = corpsDe(selecteur);
  if (corps === null) {
    console.error(`${selecteur} — introuvable dans app.css : le script cherche au mauvais endroit`);
    fautes += 1;
    continue;
  }
  const hauteur = hauteurDe(corps);
  if (hauteur === null) {
    console.error(`${selecteur} — aucune min-height lisible ; une cible se mesure, elle ne se devine pas`);
    fautes += 1;
  } else if (hauteur < MINIMUM) {
    console.error(`${selecteur} — ${hauteur}px, il en faut ${MINIMUM}`);
    fautes += 1;
  }
}

// Une barre de navigation ne se répare pas en cachant ce qui déborde : la
// sortie qu'on ne peut plus atteindre est pire que la barre encombrée.
if (/\.(barre|onglets)[^{]*\{[^}]*overflow\s*:\s*hidden/.test(source)) {
  console.error('.barre ou .onglets — overflow: hidden sur une barre de navigation');
  fautes += 1;
}

if (fautes > 0) {
  console.error(`\n${fautes} cible${fautes > 1 ? 's' : ''} en dessous de la règle.`);
  process.exit(1);
}
console.log(`${CIBLES.length} familles de cibles vérifiées : toutes à ${MINIMUM} px ou plus.`);
