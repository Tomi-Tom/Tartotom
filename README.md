# Tartopom

**La chaîne de pâtisserie où le gâteau ne vous attend pas.**
→ [tartopom.tombp.fr](https://tartopom.tombp.fr) · TBP-011 de la collection
[arcade.tombp.fr](https://arcade.tombp.fr)

Un client commande un gâteau. Sa carte voyage **au-dessus du moule**, sur le
tapis, et montre le gâteau voulu — dessiné, pas décrit, avec la tête de celui
qui l'attend. Vous avez la longueur du tapis pour que les deux se ressemblent.

**Dix services**, chacun avec un nombre fini de clients et trois objectifs qui
valent une, deux ou trois étoiles. Une étoile ouvre le suivant ; les deux autres
se cherchent quand on veut, et chaque journée se rejoue. Douze étoiles ouvrent
**la nuit blanche**, le mode sans fin où les dix paliers s'enchaînent.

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

Cette règle n'a pas été ajoutée pour faire une difficulté : c'est **la** règle,
et tout le reste en découle. La montée en paliers ne fait qu'augmenter le nombre
de moules qui se disputent les mêmes molettes.

## Les trois postes qui n'obéissent pas

Verser la pâte, défourner, poser les décors ne se pré-règlent pas : il faut être
là quand le moule passe. Ces trois-là donnent son tempo à la chaîne, et ce sont
eux qu'on rate en regardant ailleurs.

Un appui sur un bec à pâte = un étage. C'est donc **le nombre d'appuis** qui
fait la hauteur du gâteau, et non une molette — il fallait au moins un poste où
le geste soit lui-même le réglage.

## Le four n'a pas de cadran

La zone de cuisson est peinte **sur le tapis** : pâle à gauche, dorée au milieu,
brûlée à droite. Le gâteau la traverse sous vos yeux, et vous défournez quand il
est sur la bande dorée.

Ce n'est pas une coquetterie graphique. Une jauge posée ailleurs à l'écran
obligerait à regarder deux endroits en même temps, et l'on ne peut pas tenir le
four, la pâte et les décors si chacun réclame un coin d'écran différent. Ici, on
regarde l'endroit où il se passe quelque chose.

Personne ne commande un gâteau brûlé : la cuisson ne se compare donc pas à la
carte. Elle pèse à part, comme une qualité de fabrication — et c'est elle qui
vous prive de la cinquième étoile sur un gâteau par ailleurs exact.

## La note

Chaque critère est **juste ou faux**, jamais « presque ». Un glaçage myrtille au
lieu de fraise vaut exactement autant qu'un glaçage chocolat : faux. Un barème
qui donnerait des points de proximité apprendrait au joueur qu'à peu près
suffit.

La cinquième étoile demande tous les critères justes **et** la cuisson dorée.
C'est le seul gâteau qui entre au carnet, et le seul qui fasse monter la série —
laquelle ne multiplie que les parfaits.

---

## Ce qui n'est pas chargé

**Rien.** Pas une image, pas un son, pas une police extérieure.
`npm run check:catalogue` le vérifie sur le paquet livré plutôt que de le
promettre : 701 Kio au total, dont 560 de fichiers de police.

| Ce qu'on voit | D'où ça vient |
|---|---|
| Les huit moules | Sept fonctions polaires dans [`formes.ts`](packages/engine/src/formes.ts), plus une lune construite comme un disque moins un autre |
| Les visages des clients | Six décisions tirées d'un entier — teint, coiffure, couleur, yeux, accessoire, vêtement : dix mille têtes, dans [`visage.ts`](packages/client/src/rendu/visage.ts) |
| La farine, la vapeur, les étincelles | Quelques centaines de points sans collision, dans [`particules.ts`](packages/client/src/rendu/particules.ts) |
| Le volume des étages | Une extrusion vers le bas construite sur les seules arêtes dont la normale descend — ce qui donne une tranche correcte à une étoile sans qu'on ait à savoir qu'elle est concave |
| Les décors et la vitrine | Du canvas 2D, dans [`rendu/`](packages/client/src/rendu) |
| Les bruitages | Du bruit blanc filtré et des oscillateurs, dans [`audio/bruitages.ts`](packages/client/src/audio/bruitages.ts) |
| La musique | Seize mesures **écrites à la main** dans une notation degré/octave/durée, jouées par un synthétiseur écrit à la main : [`audio/musique.ts`](packages/client/src/audio/musique.ts) |
| Les noms des recettes | Une grammaire française — genre de la forme, élision, accord du participe, énumération — dans [`nom.ts`](packages/engine/src/nom.ts) |

Ce n'est pas de la génération procédurale : aucun algorithme n'invente les notes
ni les phrases. C'est une notation composée à la main que le code exécute. La
différence est celle qui sépare un pianiste d'un tirage au sort.

## Un gâteau tient en huit caractères

Trente-trois bits, exactement, sur les trente-cinq que sept signes en base 32
portent : trois pour la forme, deux pour le nombre d'étages, trois par étage,
trois pour la garniture, deux pour la cuisson, quatre pour le glaçage, deux pour
la finition, huit pour les décors. L'alphabet est celui de Crockford, sans I, L,
O ni U — les trois premiers se confondent avec 1 et 0 quand on recopie, le
dernier fabrique des gros mots par accident — plus un signe de contrôle.

Il reste **deux bits libres**, et un test l'affirme : le jour où la marge tombe à
zéro, il échouera avant que quelqu'un n'ait rogné un champ pour faire tenir un
catalogue de plus, ce qui invaliderait tous les codes déjà partagés.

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

Au clavier : les chiffres agissent sur le pupitre ouvert, l'espace défourne, le
retour arrière jette le gâteau visé, les flèches changent de pupitre, Échap met
en pause. Au doigt, le pupitre suit tout
seul le moule qui a le plus besoin de vous ; taper une plaque sous le tapis, ou
un onglet, force l'affichage pour quelques secondes.

## Vérifier

```
npm run check
```

Enchaîne, dans cet ordre :

| Contrôle | Ce qu'il tient |
|---|---|
| `typecheck` | TypeScript strict, `noUncheckedIndexedAccess` compris |
| `check:purete` | Le moteur ne connaît ni `window`, ni `Math.random`, ni `Date.now` — le hasard se sème, le temps entre par `dt` |
| `check:cibles` | Toutes les familles de cibles tactiles font 44 px ou plus, sans exemption pour les commandes « mineures » |
| `test` | 314 tests, moteur et client |
| `build` | Le paquet |
| `check:catalogue` | Le paquet livré : aucune image, aucun son, aucune requête extérieure, et le lien de retour vers le hub bien présent |

## L'architecture, en deux paquets

**`packages/engine`** — le gâteau, la commande, la note, le tapis, le carnet.
Pur, déterministe, sans navigateur. On y simule cent secondes de chaîne en une
milliseconde de test, et une graine rejoue une partie à l'identique.

**`packages/client`** — Vite, React 19, canvas 2D. Le canvas rend soixante
images par seconde depuis une référence mutable, sans passer par React ; les
pupitres sont du HTML, donc de vraies cibles tactiles avec de vrais libellés
pour un lecteur d'écran, et ne se refont que lorsqu'une *signature* change.

> Ce partage a coûté un bogue qui vaut d'être raconté : la première signature
> ne contenait que le score, les molettes et les postes franchis. Un moule
> pouvait donc entrer dans la zone du bec à pâte sans qu'aucune valeur suivie ne
> bouge — le HTML n'était pas refait, les boutons restaient gris toute la
> traversée, et le jeu était **strictement injouable** alors que le moteur, lui,
> fonctionnait parfaitement et que ses deux cent vingt tests étaient verts.
> `occupations()` est né de là, et un test tient la porte fermée. La leçon vaut
> au-delà d'ici : **une signature de re-rendu doit contenir ce que l'écran
> affiche, et non ce que l'état contient.**

Les notes de conception sont dans [`docs/conception/`](docs/conception).
