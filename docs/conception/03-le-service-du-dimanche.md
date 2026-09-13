# Le service du dimanche matin

La conception de v2, telle que le code la tient au 13 septembre 2026. Les deux
notes précédentes — [`00-arbitrages.md`](00-arbitrages.md) et
[`02-la-vitrine-du-soir.md`](02-la-vitrine-du-soir.md) — décrivent v1 ; elles
restent, parce qu'on ne réécrit pas l'histoire, et trois de leurs arbitrages
portent désormais un bandeau qui dit quand elle a changé.

**Chaque nombre de cette page vient d'une commande, et la commande est écrite à
côté.** C'est la règle qui manquait : le README annonçait 575 Kio dont 430 de
police quand la construction en donnait 616 dont 259, et personne ne pouvait le
savoir sans mesurer.

---

## Les cinq lois

Elles se lisent dans l'ordre, et la première l'emporte.

1. **La commande ne bouge jamais.** En haut, grande, dessinée, une par client,
   reliée à son moule par un fil de couleur. Comparer deux images fixes est la
   tâche la plus simple qui soit ; comparer une image à un objet qui glisse
   sous une autre échelle est impossible.
2. **Le gâteau se construit sous les yeux.** Ce qu'on voit sur le tapis est
   l'état exact du gâteau. Un poste dont le résultat ne se voit pas sur le
   gâteau fini n'existe pas.
3. **Peu d'options par poste.** Deux à quatre choix, jamais plus. La richesse
   vient de la combinaison et de la densité, pas du catalogue.
4. **La règle est vraie dans la première minute.** Deux moules sur le tapis dès
   le premier service ; sinon Tartotom n'est pas joué, il est attendu.
5. **Chaque geste a une réponse, chaque échec a une raison.** Un son et un
   mouvement par action ; un verdict qui montre côte à côte le commandé et le
   livré, avec le critère raté en toutes lettres.

## Ce qui a été jeté, et pourquoi

| Jeté | Pourquoi |
|---|---|
| **La garniture et la finition** (deux des sept postes) | On ne les voit pas sur le gâteau fini. Loi 2 : un critère invisible ne se joue pas, il se devine. Le gâteau perd deux champs, le code cinq bits, et la chaîne descend à cinq postes. |
| **Les quatre bulles d'apprentissage** (1 122 mots d'aide) | Une leçon qui interrompt le geste qu'elle explique arrive toujours trop tard. Remplacées par la répétition : trente secondes, tapis à l'arrêt, une flèche sur le bouton à presser. |
| **Le guichet unique du téléphone** (un pupitre à la fois, choisi par la machine) | Il cachait quatre postes sur cinq pour en montrer un, et le joueur perdait au four le moule qu'il était allé regarder au décor. Les cinq postes sont là, en trois bandes, à toutes les largeurs. |
| **Les cinq canaux de compensation** (cases, remèdes, file d'avance, arc, plaques) | Chacun était bien motivé ; c'est l'empilement qui tuait. La correction n'a pas été un sixième canal, mais la suppression de la cause — la comparaison impossible. |
| **La comparaison cuisson / carte** | Personne ne commande un gâteau brûlé. La cuisson pèse sur la note comme une qualité de fabrication, pas comme un critère de conformité. *(Cet arbitrage-là, le 5, tient toujours.)* |

## La table des paliers

Mesurée par `simulation.ts`, qui joue les dix services à information parfaite,
cinq graines chacun. La stratégie est déterministe : les cinq graines donnent la
même durée à la seconde près.

```
cd Tartotom && npm run test -w @tartotom/engine -- simulation
```

| Service | Titre | Postes | Traversée | Écart | Commandes | Parfaits exigés | Durée | Étoiles |
|---:|---|---:|---:|---:|---:|---:|---:|:--:|
| 1 | Apprenti | 3 | 30 s | 0,50 | 6 | 1 | 105 s | ★★★ |
| 2 | Commis | 3 | 30 s | 0,50 | 7 | 2 | 120 s | ★★★ |
| 3 | Tourier | 4 | 30 s | 0,50 | 8 | 3 | 135 s | ★★★ |
| 4 | Pâtissier | 4 | 27 s | 0,50 | 8 | 3 | 122 s | ★★★ |
| 5 | Chef de partie | 5 | 27 s | 0,50 | 9 | 4 | 135 s | ★★★ |
| 6 | Second | 5 | 27 s | 0,33 | 9 | 4 | 99 s | ★★★ |
| 7 | Chef | 5 | 25 s | 0,33 | 10 | 5 | 100 s | ★★★ |
| 8 | Chef de cuisine | 5 | 23 s | 0,33 | 10 | 5 | 92 s | ★★★ |
| 9 | Chef étoilé | 5 | 21,5 s | 0,33 | 12 | 6 | 100 s | ★★★ |
| 10 | Le coup de feu | 5 | 20 s | 0,33 | 12 | 6 | 93 s | ★★★ |

Les dix tiennent la cible de la conception — entre 1 min 30 et 3 min — et les
dix rendent trois étoiles à information parfaite. Le jeu est gagnable ; ce que
la simulation ne dit pas, c'est si l'**écran** laisse gagner, et c'est ce que
l'automate de la tâche 8.2 va chercher.

**Une question reste ouverte pour Tom : `ecart`.** L'écart minimal entre deux
moules vaut 0,50 du tapis aux services 1 à 5, et 0,33 ensuite. À 0,50, le
second moule n'entre qu'à mi-tapis du premier, et un joueur seul n'a rien à
faire pendant la moitié d'une traversée — jusqu'à 11 s au service 1. C'est ce
qui empêche de tenir « un geste toutes les trois secondes » avant le sixième
service, et c'est une décision de conception (« deux moules dès la première
minute » — mais à quelle distance ?), pas un réglage. Voir
[`../refonte/README.md`](../refonte/README.md).

## Les huit gestes signature

Chacun a son test, et le mode calme les coupe tous — c'est une condition de
recette, pas une option.

| # | Le geste | Où |
|---:|---|---|
| 1 | Une clochette tinte, et la carte du client glisse dans la file par la gauche | `File.tsx`, `bruitages.clochette` |
| 2 | Le distributeur lâche le moule, qui tombe de 22 px, rebondit et claque | `rendu/moules.ts`, `bruitages.clac` |
| 3 | La molette tourne d'un cran de 18°, avec un ressort et un clic sec | `Pupitre.tsx`, `--ressort` |
| 4 | Le prélèvement claque : un obturateur passe, la couleur tombe comme un tampon | `rendu/moules.ts` |
| 5 | Le four respire, et **l'écran se réchauffe** quand un moule est dans le doré | `rendu/four.ts`, `service--au-four` |
| 6 | Chaque gâteau parfait vient se poser en vitrine par un arc de 420 ms | `rendu/vitrine.ts`, `bruitages.poser` |
| 7 | Le client fâché sort par la porte, qui claque, et l'écran tremble d'un pixel | `File.tsx`, `bruitages.porteQuiClaque` |
| 8 | Les étoiles tombent une par une, et la troisième scintille deux fois | `Fin.tsx`, `etoile--eclat` |

Et le rideau de fer, qui n'est pas un geste du jeu mais celui de la
collection : `<Rideau>` de `@tombp/arcade`, 320 ms à l'aller comme au retour.
L'écran ne change qu'une fois la plaque posée.

## Le son

Tout est synthétisé — oscillateurs et bruit blanc filtré —, il n'y a **pas un
octet de son** dans le paquet livré, et `check-catalogue.mjs` le vérifie à
chaque construction. Dix-huit bruitages, dont cinq écrits par v2 :
`clochette`, `clac`, `poser`, `porteQuiClaque` et `alerte`.

`alerte` part quand une échéance passe sous 1,5 s, **une fois par moule et par
poste**, et sa hauteur dit lequel des cinq postes réclame. Un avertissement
permanent n'avertit de rien : il apprend à ignorer le signal qui le porte.

Le volume est celui de toute la collection, sous la clé `tombp.volume`
(`useVolume()` de `@tombp/arcade`) : le couper ici le coupe au hub.

## L'identité

« Une pâtisserie de quartier à sept heures du matin : la vitrine est encore
vide, le four est chaud, et la file grandit sur le trottoir. » Le noyer de la
vitrine du soir reste ; on lui ajoute le matin.

| | hex | rôle | contraste |
|---|---|---|---|
| Noyer nuit | `#241C18` | le meuble, les pupitres, le hors-champ | — |
| Crème de vitrine | `#F7EEDC` | la scène, les cartes, tout ce qui se regarde | — |
| Laiton chaud | `#C9A227` | filets et étoiles, **sur le noyer seulement** | 6,9:1 sur noyer |
| Laiton de vitrine | `#7A5F12` | filets, étoiles et chiffres **sur la crème** | 5,2:1 sur crème |
| Bleu de faïence | `#3C6E8F` | le carrelage, le tablier, la file — la couleur neuve | 4,8:1 sur crème |
| Cerise d'alarme | `#F04A2A` | l'urgence, et rien d'autre | — |

Aucun accent ne s'emploie sur les deux fonds, et c'est tenu par un test
(`palette.test.ts`) : `laiton` tombe à 2,1:1 sur la crème, où il devient un
jaune posé sur un beige.

Typographie : **Bree Serif** pour les titres et l'enseigne, **Fraunces** en
graisse variable pour les plaques de poste — une boutique n'écrit pas ses
enseignes en grotesque —, **Instrument Sans** pour le corps de texte, **DM
Mono** pour les chiffres et les codes. Cinq `@font-face` écrites à la main, le
sous-ensemble latin, du `.woff2` et rien d'autre.

## Le procès-verbal de l'enfant de huit ans

L'audit de v1 s'ouvre sur ces quatre questions, et c'est lui qui a tout décidé.
Elles sont refaites sur v2 à la tâche 8.5 du plan de refonte ; cette section
les portera.

1. Y a-t-il quelque chose de cliquable dans les trois premières secondes ?
   *(v1 : non.)*
2. Sait-on ce qu'on a raté, la première fois qu'on rate ? *(v1 : non — une
   seule phrase, « Ce n'est pas ce que j'avais commandé ».)*
3. A-t-on vu deux moules sur le tapis dans la première minute ? *(v1 : non, et
   il fallait dix-huit minutes.)*
4. Combien de fois a-t-on dû lever les yeux du pupitre vers le tapis pour
   comparer ? *(v1 : à chaque critère, et la référence bougeait.)*
