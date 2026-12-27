# Tartotom

**TBP-011** · La pâtisserie à la chaîne, en solo : chaque client commande un gâteau, et vous avez la
longueur du tapis pour que le moule ressemble à sa carte.

- En ligne : https://tartopom.tombp.fr (provisoire). **Le certificat HTTPS était expiré au 27 décembre
  2026** : le navigateur affiche une alerte. L'adresse `tartotom.tombp.fr` n'existe pas encore.
- Statut : jeu terminé en v1, mais **masqué de l'arcade** (`actif: false` dans le `rack.json` du hub)
- Dépôt : https://github.com/Tomi-Tom/Tartotom

**Deux noms, deux versions.** Le jeu s'appelait Tartopom. Sur `main` et `mobile`, c'est la v1 : tout le
code dit encore « tartopom ». Le renommage et la v2 sont sur la branche distante `v2`, pas fusionnée.

## Reprendre en 2 minutes

Prendre **Node 24**. Vitest, dans la version verrouillée, demande au moins 22.12.

```bash
npm install
npm run dev          # http://localhost:5183
```

Il n'y a ni serveur de jeu, ni variable d'environnement.

Avant de livrer. La première construction est nécessaire sur une copie neuve, car le contrôle des types
de la page lit le moteur compilé :

```bash
npm run build
npm run check
```

`npm run check` enchaîne :

| Contrôle | Ce qu'il garantit |
|---|---|
| `npm run typecheck` | les types, en mode strict |
| `npm run check:purete` | le moteur n'utilise ni navigateur, ni hasard, ni horloge |
| `npm run check:cibles` | tout ce qui se touche fait au moins 44 px |
| `npm test` | les tests du moteur et de la page |
| `npm run build` | la page de production |
| `npm run check:catalogue` | la page livrée : aucune image, aucun son, aucune requête extérieure, lien vers l'arcade présent |

## Où est quoi

```
packages/
  engine/   le gâteau, la commande, la note, le tapis, le carnet, en TypeScript pur
  client/   la page (React et Vite, scène dessinée en canvas 2D)
scripts/    les trois contrôles maison
docs/       notes de conception
```

À ouvrir en premier :

- **Règles** : `packages/engine/src/partie.ts` (déroulé), `chaine.ts` (tapis), `postes.ts`, `note.ts`, `services.ts`
- **Code d'un gâteau** : `packages/engine/src/code.ts` ; **formes** : `formes.ts` ; **noms** : `nom.ts`
- **Page** : `packages/client/src/main.tsx`, `App.tsx`, `ecrans.ts` (adresses des écrans)
- **Boucle de jeu** : `packages/client/src/composants/Jeu.tsx` ; **commandes** : `Pupitres.tsx`
- **Dessin** : `packages/client/src/rendu/scene.ts`, `gateau.ts`, `visage.ts`, `particules.ts`
- **Sons** : `packages/client/src/audio/` ; **sauvegarde** : `packages/client/src/stockage.ts`
- **Styles** : `packages/client/src/app.css`

## Comment ça marche

**La règle centrale : un réglage appartient à la machine, pas au gâteau.** Mettre la molette sur
« fraise » ne glace rien : chaque moule qui passe ensuite emporte la valeur affichée à cet instant. Avec
un moule, c'est facile ; avec trois, on se dispute chaque molette avec soi-même.

Trois postes font exception et demandent un geste au bon moment : verser la pâte (un appui = un étage),
défourner, poser les décors.

1. Un geste change les réglages ou agit sur le moule présent.
2. Le moteur avance le tapis selon le temps écoulé et fige la valeur emportée.
3. Le canvas dessine l'état à chaque image. Les boutons sont du HTML, refaits seulement si besoin.

**Note.** Chaque critère est juste ou faux, jamais « presque ». La cinquième étoile demande tout juste
et une cuisson dorée. **Progression** : dix services de trois étoiles ; douze étoiles ouvrent la nuit
blanche, sans fin. Tout est gardé dans le navigateur (`tartopom.carnet.v1`, `tartopom.reglages.v1`).

**Défi.** Un gâteau tient en huit caractères. L'atelier en fait un lien ; celui qui l'ouvre a 90 secondes
pour produire le plus de copies exactes. Aucun serveur n'est nécessaire.

| Touche | Action |
|---|---|
| `1` à `8` | verser ce parfum, ou choisir dans la molette ouverte |
| `A` à `H` | poser ou retirer un décor |
| `Espace` / `Retour arrière` | défourner / jeter le gâteau visé |
| `M` `G` `L` `F` | ouvrir une molette |
| `Échap` | refermer la molette, sinon pause |

## L'univers et le téléphone

« La vitrine du soir » : la boutique a fermé, la vitrine est restée allumée. Ce qui commande est en
noyer sombre, ce qui se regarde est en émail crème. **Aucune image, aucun son en fichier** : dessins,
visages, bruitages et musique sont écrits dans le code. Polices Bree Serif, DM Mono et Work Sans.

Sur téléphone, les trois postes d'action restent toujours à l'écran et les molettes se déplient par-dessus
sans changer la hauteur du tableau. Voir `packages/client/src/app.css` et `rendu/echelle.ts`.

## Mise en ligne

`vercel.json` prévoit une construction par Vercel à chaque push sur `main`. Rien d'autre à déployer.

Pour sortir la v2 à sa vraie adresse : créer d'abord le CNAME de `tartotom.tombp.fr`, **puis** l'attacher
au projet Vercel, changer l'adresse dans les fiches du hub, et remettre `actif: true` dans `rack.json`.
L'ordre compte ; il est expliqué dans le README du dépôt voisin `mini-games-docs`.

## Pièges connus

- **L'écran doit surveiller ce qu'il affiche, pas ce que l'état contient.** Un moule entrait dans une
  zone sans que les boutons soient refaits : le jeu était injouable, tous les tests au vert.
  `occupations()` corrige cela et un test le protège.
- Sans son liseré, un gâteau vanille disparaît sur le fond de vitrine : ne pas retirer le contour.
- Il ne reste que deux bits libres dans le code d'un gâteau. Rogner un champ casserait tous les liens
  déjà partagés ; un test prévient avant.
- Mesurer un écran tardif, comme `#/service/9`, avec un carnet vide renvoie au menu : remplir le carnet d'abord.
- `main` n'utilise pas encore le paquet commun `@tombp/arcade` ; la branche `v2`, si.

## Documentation

- [docs/conception/00-arbitrages.md](docs/conception/00-arbitrages.md) : les choix de jeu
- [docs/conception/01-dessiner-un-gateau.md](docs/conception/01-dessiner-un-gateau.md) : le dessin en volume
- [docs/conception/02-la-vitrine-du-soir.md](docs/conception/02-la-vitrine-du-soir.md) : l'identité visuelle
