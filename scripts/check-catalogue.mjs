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
 * 4. **Les polices sont vraiment servies.** Les cinq faces sont déclarées dans
 *    la feuille livrée et chacune pointe sur un `.woff2` qui existe dans le
 *    paquet. Le défaut qui a valu ce contrôle a été trouvé ailleurs dans la
 *    collection : un `@import` de polices placé après un autre `@import` est
 *    **supprimé** par Vite à la construction (« @import must precede all other
 *    statements »), et le jeu était servi sans une seule de ses polices, sans
 *    que rien n'échoue. Ici les faces sont écrites à la main, donc le piège
 *    est structurellement absent — ce contrôle interdit son retour.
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

// 4. Les polices sont déclarées, et leurs fichiers sont là.
const FACES = [
  ['Bree Serif', 400],
  ['Instrument Sans', 400],
  ['Instrument Sans', 600],
  ['DM Mono', 500],
  ['Fraunces Variable', null],
];
const feuilles = contenu.filter((f) => extname(f.nom).toLowerCase() === '.css');
const styles = feuilles.map((f) => readFileSync(f.chemin, 'utf8')).join('\n');
const fichiersLivres = new Set(contenu.map((f) => f.nom));

if (feuilles.length === 0) {
  console.error('Aucune feuille de style dans le paquet livré.');
  fautes += 1;
} else {
  // Un `@import` survivant serait celui que Vite n'a pas su hisser, et il ne
  // chargerait rien : les faces s'écrivent ici, jamais par import.
  if (/@import/.test(styles)) {
    console.error(
      'La feuille livrée contient un `@import` : Vite supprime ceux qui ne précèdent pas tout le reste, et les polices ne seraient pas servies.',
    );
    fautes += 1;
  }
  const declarees = (styles.match(/@font-face\s*{[^}]*}/g) ?? []).length;
  if (declarees !== FACES.length) {
    console.error(`La feuille livrée déclare ${declarees} face${declarees > 1 ? 's' : ''} au lieu de ${FACES.length}.`);
    fautes += 1;
  }
  for (const [famille] of FACES) {
    if (!styles.includes(`font-family:${famille}`) && !styles.includes(`font-family: ${famille}`) && !styles.includes(`font-family:"${famille}"`) && !styles.includes(`font-family:'${famille}'`)) {
      console.error(`La famille « ${famille} » n'est pas déclarée dans la feuille livrée.`);
      fautes += 1;
    }
  }
  // Chaque `url()` de police doit désigner un fichier réellement livré.
  const reclames = [...styles.matchAll(/url\(\s*["']?([^"')]+\.woff2)["']?\s*\)/g)].map((m) =>
    m[1].split('/').pop(),
  );
  if (reclames.length !== FACES.length) {
    console.error(`La feuille livrée réclame ${reclames.length} fichiers de police au lieu de ${FACES.length}.`);
    fautes += 1;
  }
  for (const nom of new Set(reclames)) {
    if (!fichiersLivres.has(nom)) {
      console.error(`La feuille réclame « ${nom} », qui n'est pas dans le paquet.`);
      fautes += 1;
    }
  }
}

if (fautes > 0) {
  console.error(`\n${fautes} problème${fautes > 1 ? 's' : ''} dans le paquet livré.`);
  process.exit(1);
}
console.log(
  `Paquet livré : ${(poids / 1024).toFixed(0)} Kio, ${contenu.length} fichiers, ${FACES.length} faces servies, aucune image, aucun son, aucune requête extérieure.`,
);
