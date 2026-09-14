# Tartotom

**La chaîne de pâtisserie où le gâteau ne vous attend pas.**
→ [tartotom.tombp.fr](https://tartotom.tombp.fr) · TBP-011 de la collection
[arcade.tombp.fr](https://arcade.tombp.fr)

Un client entre, une clochette tinte, et sa commande s'affiche **en haut de
l'écran, où elle ne bougera plus** : le gâteau voulu, dessiné, avec la tête de
celui qui l'attend. Un moule tombe sur le tapis, relié à sa carte par un fil de
couleur. Vous avez la longueur du tapis pour que les deux se ressemblent.

**Dix services**, chacun avec un nombre fini de clients et trois objectifs qui
valent une, deux ou trois étoiles. Une étoile ouvre le suivant ; les deux autres
se cherchent quand on veut, et chaque journée se rejoue. Douze étoiles ouvrent
**la nuit blanche**, le mode sans fin où les dix paliers s'enchaînent.

> **Cette branche est `v2`.** Le jeu a été refondu de fond en comble en
> septembre 2026 — cinq postes au lieu de sept, la commande fixe, la répétition
> à la place de l'écran d'aide — et renommé de Tartopom en Tartotom. Le plan,
> tâche par tâche, est dans [`docs/refonte/`](docs/refonte) ; la conception qui
> fait autorité est
> [`docs/conception/03-le-service-du-dimanche.md`](docs/conception/03-le-service-du-dimanche.md).

---

## La seule chose à comprendre

**Un réglage appartient à la machine, pas au gâteau.**

Quand vous mettez la molette du glaçage sur « fraise », vous ne glacez rien :
vous réglez le poste. Chaque moule qui passera devant emportera la valeur
affichée *à cet instant-là*.

Tant qu'il n'y a qu'un moule sur le tapis, cela ne se remarque pas — on règle
tout d'avance, tranquillement, et le jeu paraît facile. Dès qu'il y en a deux
qui veulent des choses différentes, chaque molette devient un objet qu'on se
dispute avec soi-même. À trois, c'est un métier.

C'est **la** règle, et tout le reste en découle. Elle est vraie dès la première
minute du premier service : deux moules sur le tapis d'emblée, sinon Tartotom
n'est pas joué, il est attendu.

## Cinq postes, dont trois qui n'obéissent pas

| Poste | Genre | Ce qu'on y fait |
|---|---|---|
| **Moule** | réglage | Une molette, deux à trois formes. Elle s'emporte au passage. |
| **Pâte** | action | Un appui = un étage. C'est le nombre d'appuis qui fait la hauteur. |
| **Four** | action | Défourner quand l'aiguille est dans la bande dorée. |
| **Glaçage** | réglage | Une molette, deux à quatre parfums. |
| **Décor** | action | Un appui = un décor, jusqu'à trois. |

Verser, défourner et décorer ne se pré-règlent pas : il faut être là quand le
moule passe. Ces trois-là donnent son tempo à la chaîne, et ce sont eux qu'on
rate en regardant ailleurs.

## L'écran, en trois bandes

**La commande en haut** — une carte par client, fixe, avec une ligne par
critère écrite en toutes lettres (« cœur », « 2 étages chocolat », « sans
glaçage ») et son état : à faire, juste, faux. **Le tapis au milieu**, où les
zones sont peintes à leur vraie largeur, à l'aplomb du poste qui les nomme.
**Les cinq postes en bas**, chacun sous sa zone, avec son échéance en secondes
sur le bouton qu'on va presser.

Rien ne bascule, rien ne se cache, à aucune largeur. C'est le changement qui
rend v2 jouable là où v1 ne l'était pas : la référence ne bouge plus, et l'on
n'a plus à comparer deux dessins de tête.

## Le four n'a pas de cadran, il a un arc

La zone de cuisson est peinte **sur le tapis** : pâle à gauche, dorée au milieu,
brûlée à droite. Et pendant la traversée, un arc porté **par le gâteau lui-même**
place ses secteurs aux seuils exacts du moteur, avec une aiguille qui tourne.

Sans l'arc, le seul geste d'adresse du jeu demanderait d'estimer si un objet
mobile recoupe une bande fixe peinte trente pixels plus bas : un alignement
entre deux repères distincts, difficile pour de mauvaises raisons. Avec lui, la
jauge et sa cible sont le même objet.

Ni la pâte ni le décor n'ont d'arc : le même glyphe au même endroit voudrait
dire « il y a un bon moment » ici et « plus c'est plein, mieux c'est » là-bas.
Leur échéance est sur le bouton qu'on va presser, ce qui est sa place.

## Le verdict dit ce qui a raté

Au comptoir, le commandé et le livré sont montrés **côte à côte**, et chaque
critère manqué est nommé en toutes lettres : « glaçage : sans glaçage, il
voulait fraise ». v1 disait « Ce n'est pas ce que j'avais commandé », et l'on
ne savait pas quoi corriger.

Chaque critère est **juste ou faux**, jamais « presque ». Un glaçage myrtille au
lieu de fraise vaut exactement autant qu'un glaçage chocolat : faux. Un barème
de proximité apprendrait au joueur qu'à peu près suffit.

Personne ne commande un gâteau brûlé : la cuisson ne se compare pas à la carte,
elle pèse à part comme une qualité de fabrication. Un gâteau **parfait** — tous
les critères justes *et* doré — est le seul qui entre au carnet.

Et l'on a le droit de **jeter** un gâteau qu'on sait raté : quarante points et
une commande de plus, mais personne ne se fâche. Trois clients fâchés ferment
la boutique.

## Trente secondes valent mieux que 1 122 mots

Au premier lancement, on passe par la **répétition** : tapis à l'arrêt, un
client, une flèche qui désigne le bouton à presser, et qui recommence quand on
se trompe. Cinq étapes, une trentaine de secondes. C'est ce qui remplace
l'écran d'aide de v1, que personne ne lisait — et les quatre bulles qui
interrompaient le geste qu'elles expliquaient.

La flèche est un élément du DOM ancré au bouton, jamais un dessin de canvas :
la mise en page change avec la largeur, et une flèche peinte à des coordonnées
désignerait le vide sur un téléphone. Elle est reliée à la consigne par
`aria-describedby`, pour qu'un lecteur d'écran dise la phrase avant le bouton,
et en mode calme elle ne bat pas.

C'est un chemin, pas un péage : *Passer* est là dès la première étape, et
qu'on la fasse ou qu'on la passe, le carnet s'en souvient — on ne repose pas
la question à chaque lancement.

---

## Ce qui n'est pas chargé

**Rien.** Pas une image, pas un son, pas une police extérieure.
`npm run check:catalogue` le vérifie sur le paquet livré plutôt que de le
promettre.

```
npm run build && npm run check:catalogue
→ Paquet livré : 468 Kio, 9 fichiers, aucune image, aucun son,
  aucune requête extérieure.
```

Dont 96 Kio de police, en cinq `.woff2` latin déclarés à la main : Bree Serif,
Fraunces (variable), Instrument Sans en deux graisses, DM Mono. Les feuilles de
Fontsource déclarent chaque face deux fois, `.woff2` puis `.woff` de repli — le
repli suivait dans le paquet, et aucun navigateur capable de faire tourner
React 19 ne le télécharge. C'était 21 % du paquet.

| Ce qu'on voit | D'où ça vient |
|---|---|
| Les huit moules | Sept fonctions polaires dans [`formes.ts`](packages/engine/src/formes.ts), plus une lune construite comme un disque moins un autre |
| Les visages des clients | Six décisions tirées d'un entier — teint, coiffure, couleur, yeux, accessoire, vêtement : dix mille têtes, dans [`visage.ts`](packages/client/src/rendu/visage.ts) |
| La farine, la vapeur, les étincelles | Quelques centaines de points sans collision, dans [`particules.ts`](packages/client/src/rendu/particules.ts) |
| Le volume des étages | Une extrusion vers le bas construite sur les seules arêtes dont la normale descend — ce qui donne une tranche correcte à une étoile sans qu'on ait à savoir qu'elle est concave |
| Les décors et la vitrine | Du canvas 2D, dans [`rendu/`](packages/client/src/rendu) — et les boutons du poste Décor peignent le décor avec **la même fonction** que le gâteau, si bien qu'ils ne peuvent pas mentir sur ce qu'ils posent |
| Le contour de chaque gâteau | Un liseré d'encre tracé sur la silhouette exacte de l'extrusion. Sans lui, une mie vanille sur le halo de la vitrine donne **1,09:1** : le gâteau n'est pas discret, il est absent |
| Les bruitages | Du bruit blanc filtré et des oscillateurs, dans [`audio/bruitages.ts`](packages/client/src/audio/bruitages.ts) |
| La musique | Seize mesures **écrites à la main** dans une notation degré/octave/durée, jouées par un synthétiseur écrit à la main : [`audio/musique.ts`](packages/client/src/audio/musique.ts) |
| Les noms des recettes | Une grammaire française — genre de la forme, élision, accord du participe, énumération — dans [`nom.ts`](packages/engine/src/nom.ts) |

Ce n'est pas de la génération procédurale : aucun algorithme n'invente les notes
ni les phrases. C'est une notation composée à la main que le code exécute.

## Un gâteau tient en huit caractères

Sept signes en base 32 portent trente-cinq bits, et le gâteau en occupe
**vingt-huit** : trois pour la forme, deux pour le nombre d'étages, trois par
étage, deux pour la cuisson, quatre pour le glaçage, huit pour les décors.
L'alphabet est celui de Crockford, sans I, L, O ni U — les trois premiers se
confondent avec 1 et 0 quand on recopie, le dernier fabrique des gros mots par
accident — plus un signe de contrôle, d'où les huit caractères affichés.

Il reste **sept bits libres**, et un test l'affirme : le jour où la marge tombe
à zéro, il échouera avant que quelqu'un n'ait rogné un champ pour faire tenir
un catalogue de plus, ce qui invaliderait tous les codes déjà partagés.

D'où l'**atelier** : on y compose un gâteau sans chrono, on copie son lien, on
l'envoie. Celui qui l'ouvre a quatre-vingt-dix secondes pour en produire le plus
de copies exactes possible. Aucun serveur, aucun compte, aucune base de données :
juste une ligne de texte qui décrit un gâteau.

---

## Jouer

```
npm install
npm run dev          # http://localhost:5183
```

Au clavier, les touches d'**action** agissent toujours, sans qu'aucun panneau
n'ait à être ouvert :

| | |
|---|---|
| `1` à `4` | verser ce parfum |
| `A` à `D` | poser ou retirer ce décor |
| `Espace` | défourner |
| `M` | faire tourner la molette du moule d'un cran |
| `L` | faire tourner la molette du glaçage d'un cran |
| `Retour arrière` | jeter le gâteau visé |
| `P` | mettre en pause · `Échap` referme, sinon met en pause |

Au doigt, les cinq postes sont **toujours à l'écran**, chacun sous sa zone du
tapis : rien ne bascule tout seul, et chaque cible fait 44 px au moins.

## Vérifier

```
npm run check
```

Enchaîne, dans cet ordre :

| Contrôle | Ce qu'il tient |
|---|---|
| `typecheck` | TypeScript strict, `noUncheckedIndexedAccess` compris |
| `check:purete` | Le moteur ne connaît ni `window`, ni `Math.random`, ni `Date.now` — le hasard se sème, le temps entre par `dt` |
| `check:cibles` | 13 familles de cibles tactiles, toutes à 44 px ou plus, sans exemption pour les commandes « mineures » |
| `test` | 557 tests — 321 au moteur, 236 au client |
| `build` | Le paquet |
| `check:catalogue` | Le paquet livré : aucune image, aucun son, aucune requête extérieure hors de la famille `tombp.fr`, le lien de retour vers le hub bien présent, et les cinq faces de police déclarées avec leur fichier |

### Ce que `check` ne peut pas tenir : le navigateur

Trois contrôles demandent un serveur et un vrai navigateur. Ils ne sont **pas**
dans `check` — un contrôle qui exige un serveur fait échouer les autres pour
rien le jour où le serveur n'est pas là. On les lance à la main, après un
`build`, sur `vite preview` :

```
npm run build
(cd packages/client && npx vite preview --port 5196 --strictPort &)

npm run check:jeu     # l'automate joue les dix services sur les vrais boutons
npm run captures      # les vingt-sept écrans, aux trois formats, à regarder
```

| Contrôle | Ce qu'il tient |
|---|---|
| `check:jeu` | Les dix services joués dans Chromium, chacun entre 90 et 180 s avec trois étoiles. Il échoue aussi si un bouton que la stratégie du moteur désigne est absent ou éteint : c'est **l'écran** qu'il mesure, pas le moteur |
| `captures` | Vingt-sept images dans le bac à sable. Elles ne s'assertent pas, elles se regardent : un libellé rogné, une carte qui déborde, un contraste qui a échappé au calcul |

Les deux passent par le **banc d'essai** (`src/banc.ts`) : la page publie
`window.__tartotom` — l'état vivant, la vue, et le geste qu'un joueur parfait
ferait — mais **seulement** servie depuis cette machine et avec `banc=1` dans
l'adresse. En ligne, le banc n'existe pas. `semer=1` ajoute un carnet complet en
mémoire, pour ouvrir le service 10 sans avoir joué les neuf premiers.

## L'architecture, en deux paquets

**`packages/engine`** — le gâteau, la commande, la note, le tapis, le carnet.
Pur, déterministe, sans navigateur. On y simule cent secondes de chaîne en une
milliseconde de test, et une graine rejoue une partie à l'identique.

**`packages/client`** — Vite, React 19, canvas 2D. Le canvas rend soixante
images par seconde depuis une référence mutable, sans passer par React ; les
postes sont du HTML, donc de vraies cibles tactiles avec de vrais libellés pour
un lecteur d'écran, et ne se refont que lorsqu'une *signature* change.

Entre les deux, **`vue.ts`** : une fonction pure qui traduit l'état en ce que
l'écran montre, testée comme le moteur et sans navigateur. « Au tick 312, le
bouton chocolat est vivant et porte l'échéance 1,4 s » y est une assertion, pas
une impression.

> Cette couche est née d'un bogue qui vaut d'être raconté : la première
> signature de re-rendu ne contenait que le score, les molettes et les postes
> franchis. Un moule pouvait donc entrer dans la zone du bec à pâte sans
> qu'aucune valeur suivie ne bouge — le HTML n'était pas refait, les boutons
> restaient gris toute la traversée, et le jeu était **strictement injouable**
> alors que le moteur fonctionnait parfaitement et que ses deux cent vingt
> tests étaient verts. La leçon : **une signature de re-rendu doit contenir ce
> que l'écran affiche, et non ce que l'état contient** — et la traduction état →
> affichage se teste comme un moteur.

Le cadre commun de la collection — le lien de retour, le bouton de son, le
rideau de transition, l'écran de fin, le catalogue — vient de
[`@tombp/arcade`](https://github.com/Tomi-Tom/hub-mini-games/tree/main/packages/arcade).
Tant que le paquet n'est pas publié sur npm, son archive voyage avec le jeu
dans [`vendor/`](vendor) ; c'est provisoire.

Les notes de conception sont dans [`docs/conception/`](docs/conception).
