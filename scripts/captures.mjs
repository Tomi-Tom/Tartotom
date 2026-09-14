#!/usr/bin/env node
/**
 * Les vingt-sept écrans, aux trois formats — pour les regarder.
 *
 *   npm run build && npx vite preview --port 5196 -w @tartotom/client
 *   node scripts/captures.mjs http://localhost:5196 [dossier]
 *
 * La tâche 8.4 du plan ne demande pas un test de plus : elle demande des
 * images qu'un œil parcourt une par une. Ce que l'œil cherche et que le test
 * ne voit pas : un libellé rogné, une carte qui déborde, une zone peinte qui
 * ne tombe pas sous son poste, un contraste qui a échappé au calcul. Ce que
 * l'œil trouve doit repartir en test — c'est la discipline qui a manqué à v1.
 *
 * Deux écrans ne s'atteignent pas par une adresse : le **verdict de livraison**
 * (il dure trois secondes après un gâteau servi) et la **fin de service**. Le
 * banc d'essai les atteint en jouant vraiment un service, avec la stratégie du
 * moteur — c'est plus long, et c'est le seul moyen de les photographier dans
 * l'état où le joueur les voit.
 *
 * Les images vont dans le bac à sable, jamais dans le dépôt : elles pèsent, et
 * `check:catalogue` interdit à juste titre toute image livrée.
 */

import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = (process.argv[2] ?? 'http://localhost:5196').replace(/\/$/, '');
const SORTIE =
  process.argv[3] ??
  '/tmp/claude-1000/-home-tomi-tom-Desktop-MiniJeux/88a8b375-a8df-4b5c-b37e-664c7fd32c01/scratchpad/verif/Tartotom/captures';

const FORMATS = [
  { nom: '390x844', l: 390, h: 844 },
  { nom: '820x1180', l: 820, h: 1180 },
  { nom: '1280x800', l: 1280, h: 800 },
];

/** Les écrans qu'une adresse suffit à atteindre, carnet semé. */
const PAR_ADRESSE = [
  ['accueil', '#/'],
  ['services', '#/services'],
  ['repetition', '#/repetition'],
  ['service-1', '#/service/1'],
  ['service-10', '#/service/10'],
  ['atelier', '#/atelier'],
  ['carnet', '#/carnet'],
  ['reglages', '#/reglages'],
  ['nuit', '#/nuit'],
];

mkdirSync(SORTIE, { recursive: true });

const prises = [];
async function prendre(page, nom, format) {
  const chemin = `${SORTIE}/${nom}-${format.nom}.png`;
  await page.screenshot({ path: chemin });
  prises.push(`${nom}-${format.nom}.png`);
  console.log(`  ${nom.padEnd(14)} ${format.nom}`);
}

/**
 * Joue un service jusqu'au premier verdict, puis jusqu'à la fin, en
 * photographiant les deux. C'est le seul chemin vers ces écrans-là.
 */
async function jouerEtPhotographier(page, format) {
  await page.goto(`${BASE}/?banc=1&semer=1&capture=1#/service/6`, { waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(window.__tartotom), null, { timeout: 15_000 });

  let verdictPris = false;
  const debut = Date.now();
  for (;;) {
    const etat = await page.evaluate(() => {
      const b = window.__tartotom;
      const p = b.partie();
      if (p.finie) return { finie: true, verdict: false };
      if (b.pause()) {
        const d = document.querySelector('[role="dialog"] button');
        d?.click();
        return { finie: false, verdict: false };
      }
      const g = b.geste();
      if (g) {
        const bt = document
          .querySelector(`[data-poste="${g.poste}"]`)
          ?.querySelector(`button[data-cle="${g.cle}"]`);
        if (bt && !bt.disabled) bt.click();
      }
      return { finie: false, verdict: Boolean(b.vue().verdict) };
    });
    if (etat.verdict && !verdictPris) {
      verdictPris = true;
      await prendre(page, 'verdict', format);
    }
    if (etat.finie) break;
    if (Date.now() - debut > 240_000) {
      console.log(`  (service 6 pas fini en 240 s à ${format.nom} : pas de capture de fin)`);
      return;
    }
    await page.waitForTimeout(40);
  }
  // Les étoiles se posent une par une : on laisse l'écran de fin s'installer.
  await page.waitForTimeout(2200);
  await prendre(page, 'fin', format);
}

const navigateur = await chromium.launch({ headless: true });
try {
  for (const format of FORMATS) {
    console.log(`\n${format.nom}`);
    const contexte = await navigateur.newContext({
      viewport: { width: format.l, height: format.h },
      deviceScaleFactor: 1,
    });
    const page = await contexte.newPage();
    for (const [nom, hachage] of PAR_ADRESSE) {
      await page.goto(`${BASE}/?banc=1&semer=1${hachage}`, { waitUntil: 'load' });
      // Laisser les polices arriver et la première image se peindre.
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1400);
      await prendre(page, nom, format);
    }
    await jouerEtPhotographier(page, format);
    await contexte.close();
  }
} finally {
  await navigateur.close();
}
console.log(`\n${prises.length} captures dans ${SORTIE}`);
