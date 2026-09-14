import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

/**
 * Deux environnements, et c'est délibéré.
 *
 * `vue.ts` n'a pas le droit de connaître le navigateur : il tourne donc en
 * `node`, comme le moteur, et un `document` qui s'y glisserait ferait échouer
 * son test. Les écrans, eux, se montent en `jsdom`.
 *
 * Deux exceptions à la règle « `.test.ts` en node » : `stockage.test.ts` touche
 * `localStorage`, et `banc.test.ts` remplace `window.location`. Les renommer en
 * `.test.tsx` serait un mensonge ; ils sont nommés ici, dans le projet jsdom,
 * et retirés du projet node.
 *
 * (Le plan écrivait `environmentMatchGlobs` ; Vitest 3.2 l'a déprécié au
 * profit de `projects`, qui dit la même chose sans avertir à chaque lancement.)
 */
const EN_JSDOM = ['src/**/*.test.tsx', 'src/stockage.test.ts', 'src/banc.test.ts'];

export default defineConfig({
  plugins: [react()],
  test: {
    globals: false,
    restoreMocks: true,
    // Sans cela, Vitest remplace toute feuille importée par une chaîne vide —
    // `app.css?raw` compris. Les tests qui lisent la feuille (les étoiles en
    // laiton de vitrine, le défilement du trottoir) ont besoin de son texte.
    css: true,
    /*
     * `@tombp/arcade` est transformé par Vite, pas chargé par Node.
     *
     * Le paquet publie du JavaScript de modules dont les imports relatifs n'ont
     * pas d'extension (`./fiches` et non `./fiches.js`) : le navigateur s'en
     * arrange parce que Vite résout, Node non — et Vitest sort les dépendances
     * du graphe par défaut. Les aligner ici plutôt que forker le paquet : le
     * dépôt du hub est en lecture seule pour cette vague, et la construction du
     * client, elle, passe déjà.
     */
    server: { deps: { inline: [/@tombp\/arcade/] } },
    projects: [
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: EN_JSDOM,
          setupFiles: ['./src/test/preparer.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['src/**/*.test.ts'],
          exclude: [...configDefaults.exclude, 'src/stockage.test.ts', 'src/banc.test.ts'],
        },
      },
    ],
  },
});
