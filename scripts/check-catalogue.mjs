#!/usr/bin/env node
/**
 * Ce que le paquet livré promet, vérifié sur le paquet livré.
 *
 * Trois affirmations sont faites partout dans ce dépôt — dans le README, dans
 * le message du premier commit, dans la cartouche du hub. Ce script les
 * transforme en contrôles, parce qu'une affirmation qu'on ne mesure pas devient
 * fausse sans prévenir :
 *
 * 1. **Rien n'est chargé.** Pas une image, pas un son, pas une police
 *    extérieure. Le dossier `dist` ne doit donc contenir que du HTML, du CSS,
 *    du JavaScript, un SVG de favicon et les fichiers de police du dépôt.
 *
 * 2. **Le paquet reste petit.** Un jeu de la collection qui dépasse le
 *    mégaoctet a laissé passer quelque chose.
 *
 * 3. **Rien ne sort.** Aucune adresse extérieure dans le code livré, à
 *    l'exception du lien de retour vers l'arcade — qui, lui, est une
 *    convention de la maison et doit au contraire être présent.
 *
 * Il tourne après `build`, sur `dist`, et pas sur les sources : c'est ce qui
 * est servi qui compte.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../packages/client/dist', import.meta.url));
const POIDS_MAX = 1_100_000;
const EXTENSIONS_PERMISES = new Set(['.html', '.css', '.js', '.svg', '.woff', '.woff2', '.map', '.json', '.txt']);
const IMAGES_ET_SONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.mp3', '.ogg', '.opus', '.m4a', '.wav']);

function parcourir(dossier) {
  const trouves = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    const info = statSync(chemin);
    if (info.isDirectory()) trouves.push(...parcourir(chemin));
    else trouves.push({ chemin, taille: info.size, nom });
  }
  return trouves;
}

let fautes = 0;
let contenu;
try {
  contenu = parcourir(DIST);
} catch {
  console.error('Pas de dist : lancez `npm run build` avant ce contrôle.');
  process.exit(1);
}

// 1. Ni image, ni son.
for (const fichier of contenu) {
  const ext = extname(fichier.nom).toLowerCase();
  if (IMAGES_ET_SONS.has(ext)) {
    console.error(`${fichier.nom} — le jeu ne livre ni image ni son ; tout est peint et synthétisé`);
    fautes += 1;
  } else if (!EXTENSIONS_PERMISES.has(ext)) {
    console.error(`${fichier.nom} — extension inattendue dans le paquet livré (${ext || 'aucune'})`);
    fautes += 1;
  }
}

// 2. Le poids.
const poids = contenu.reduce((total, f) => total + f.taille, 0);
if (poids > POIDS_MAX) {
  console.error(
    `Le paquet pèse ${(poids / 1024).toFixed(0)} Kio, au-delà des ${(POIDS_MAX / 1024).toFixed(0)} Kio permis.`,
  );
  fautes += 1;
}

// 3. Rien ne sort, sauf le retour vers l'arcade.
const RETOUR = 'https://arcade.tombp.fr';
let retourTrouve = false;
for (const fichier of contenu) {
  if (!['.js', '.css', '.html'].includes(extname(fichier.nom).toLowerCase())) continue;
  const source = readFileSync(fichier.chemin, 'utf8');
  if (source.includes(RETOUR)) retourTrouve = true;
  const adresses = source.match(/https?:\/\/[a-z0-9.-]+/gi) ?? [];
  for (const adresse of new Set(adresses)) {
    /*
     * Le contrôle vise les **requêtes**, pas les liens.
     *
     * Depuis que le jeu lit son pitch dans `@tombp/arcade` (tâche 6.3), le
     * catalogue des onze jeux voyage dans le paquet : leurs onze adresses
     * `*.tombp.fr` y sont, plus la signature `www.tombp.fr` du pied de l'écran
     * de fin. Ce sont des destinations écrites dans du texte, jamais des
     * ressources chargées — et c'est précisément ce que le paquet vient
     * apporter : le rack se rouvre sur la bonne cartouche.
     *
     * La famille `tombp.fr` entre donc dans la liste blanche, et le reste du
     * monde en reste dehors : une image, une police ou un mouchard sur un
     * autre domaine ferait toujours échouer ce contrôle.
     */
    const maison = /^https:\/\/([a-z0-9-]+\.)?tombp\.fr$/i.test(adresse);
    const permise =
      adresse.startsWith(RETOUR) ||
      maison ||
      adresse.startsWith('http://www.w3.org') || // l'espace de noms SVG, qui n'est pas une requête
      adresse.startsWith('https://react.dev'); // React met ses pages d'erreur en dur dans ses messages
    if (!permise) {
      console.error(`${fichier.nom} — adresse extérieure dans le paquet livré : ${adresse}`);
      fautes += 1;
    }
  }
}

if (!retourTrouve) {
  console.error(
    `Aucun lien vers ${RETOUR} dans le paquet : un jeu de la collection qui ne ramène pas au hub est un cul-de-sac.`,
  );
  fautes += 1;
}

if (fautes > 0) {
  console.error(`\n${fautes} problème${fautes > 1 ? 's' : ''} dans le paquet livré.`);
  process.exit(1);
}
console.log(
  `Paquet livré : ${(poids / 1024).toFixed(0)} Kio, ${contenu.length} fichiers, aucune image, aucun son, aucune requête extérieure.`,
);
