#!/usr/bin/env node
/**
 * Le moteur ne doit rien savoir du navigateur, ni du temps qui passe.
 *
 * Trois interdits, et chacun a une raison qu'on paye cher quand on l'oublie :
 *
 * — `window`, `document`, `localStorage` : le moteur tourne dans les tests sans
 *   navigateur, et une seule référence égarée fait échouer les deux cent vingt
 *   tests d'un coup avec un message qui ne dit pas où ;
 *
 * — `Math.random` : une commande doit pouvoir se rejouer à l'identique, sans
 *   quoi un défi ne se partage pas et un test ne peut rien affirmer de précis ;
 *
 * — `Date.now`, `performance.now` : le temps entre dans la chaîne par le `dt`
 *   d'`avancer`, jamais par une horloge. C'est ce qui permet de simuler cent
 *   secondes de tapis en une milliseconde de test.
 *
 * Ce script lit le source plutôt que d'inspecter l'exécution : une règle
 * grammaticale attrape aussi le chemin de code qu'aucun test ne visite.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// `fileURLToPath` et non `.pathname` : le dossier du projet s'appelle « Mini
// games », et un chemin qui traverse une URL en ressort avec un %20 que le
// système de fichiers ne reconnaît pas.
const RACINE = fileURLToPath(new URL('../packages/engine/src', import.meta.url));

/** Ce qu'on refuse, et la phrase qu'on écrit quand on le trouve. */
const INTERDITS = [
  { motif: /\bwindow\b/, quoi: 'window', pourquoi: 'le moteur tourne sans navigateur' },
  { motif: /\bdocument\b/, quoi: 'document', pourquoi: 'le moteur tourne sans navigateur' },
  { motif: /\blocalStorage\b/, quoi: 'localStorage', pourquoi: 'le stockage est l’affaire du client' },
  { motif: /\bnavigator\b/, quoi: 'navigator', pourquoi: 'le moteur tourne sans navigateur' },
  { motif: /Math\s*\.\s*random/, quoi: 'Math.random', pourquoi: 'le hasard doit se rejouer (voir alea.ts)' },
  { motif: /Date\s*\.\s*now/, quoi: 'Date.now', pourquoi: 'le temps entre par dt, pas par une horloge' },
  { motif: /\bperformance\s*\.\s*now/, quoi: 'performance.now', pourquoi: 'le temps entre par dt' },
  { motif: /\bnew\s+Date\b/, quoi: 'new Date', pourquoi: 'le temps entre par dt' },
  { motif: /\bfetch\s*\(/, quoi: 'fetch', pourquoi: 'le moteur ne parle à personne' },
  { motif: /\bconsole\s*\./, quoi: 'console', pourquoi: 'un moteur pur ne raconte rien, il rend des valeurs' },
];

function fichiers(dossier) {
  const trouves = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) {
      trouves.push(...fichiers(chemin));
    } else if (nom.endsWith('.ts') && !nom.endsWith('.test.ts')) {
      trouves.push(chemin);
    }
  }
  return trouves;
}

/**
 * Retire les commentaires et les chaînes avant de chercher.
 *
 * Sans cela, le commentaire de `alea.ts` qui *explique* pourquoi `Math.random`
 * est banni ferait échouer le contrôle qui applique ce bannissement — et l'on
 * finirait par retirer l'explication pour faire passer le script, ce qui est
 * exactement l'inverse de ce qu'on veut.
 */
function nettoyer(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/.*$/gm, ' ')
    .replace(/'(?:[^'\\\n]|\\.)*'/g, "''")
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '""')
    .replace(/`(?:[^`\\]|\\.)*`/g, '``');
}

let fautes = 0;
for (const chemin of fichiers(RACINE)) {
  const propre = nettoyer(readFileSync(chemin, 'utf8'));
  propre.split('\n').forEach((ligne, rang) => {
    for (const interdit of INTERDITS) {
      if (interdit.motif.test(ligne)) {
        const court = chemin.slice(chemin.indexOf('packages/'));
        console.error(
          `${court}:${rang + 1} — ${interdit.quoi} dans le moteur (${interdit.pourquoi})`,
        );
        fautes += 1;
      }
    }
  });
}

if (fautes > 0) {
  console.error(`\n${fautes} entorse${fautes > 1 ? 's' : ''} à la pureté du moteur.`);
  process.exit(1);
}
console.log('Moteur pur : ni navigateur, ni hasard non semé, ni horloge.');
