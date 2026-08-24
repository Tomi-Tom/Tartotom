# Les arbitrages

Ce que Tartopom a décidé, et ce qu'il a refusé. Chaque entrée dit **pourquoi**,
parce que la décision se reprend un jour et que la raison est ce qui manque
toujours à ce moment-là.

---

## 1. La molette appartient à la machine

**Décidé.** Un poste de réglage garde sa position ; chaque moule qui le franchit
emporte la valeur affichée à cet instant-là.

L'alternative évidente — attacher un réglage au gâteau qu'on désigne — donne un
jeu plus confortable et sans aucun intérêt : il suffit de tout régler d'avance,
et la difficulté ne peut plus venir que de la vitesse. Avec la molette partagée,
la difficulté vient du **nombre de gâteaux simultanés**, ce qui est une montée
en difficulté qualitative et non un curseur qu'on pousse.

C'est aussi ce que fait la machine de *Comfy Cakes*, et ce que personne ne
remarque en y jouant tant qu'il n'y a qu'un moule.

## 2. Trois postes exigent d'être là

**Décidé.** Verser la pâte, défourner et poser les décors ne se pré-règlent pas.

Sept postes tous pré-réglables donneraient un jeu où l'on ne fait jamais rien à
un instant précis — donc sans tempo, donc sans tension. Trois postes d'action
suffisent à en créer un, et les répartir au début, au milieu et à la fin du
tapis fait que le regard doit balayer toute la chaîne.

**Refusé :** en faire quatre ou cinq. Au-delà de trois choses à surveiller en
même temps, le jeu cesse d'être exigeant pour devenir aléatoire.

## 3. Un appui de pâte = un étage

**Décidé.** La hauteur du gâteau est le nombre d'appuis, pas une molette.

C'est le seul endroit où le geste *est* le réglage, et cela donne au poste le
plus fréquenté du tapis une texture que les autres n'ont pas. Cela résout aussi
proprement le choix du parfum par étage : six boutons, un appui, un étage de ce
parfum-là.

## 4. Le four n'a pas de cadran

**Décidé.** La zone de cuisson est peinte sur le tapis, en dégradé.

Une jauge posée ailleurs à l'écran obligerait à regarder deux endroits à la
fois. Avec la bande peinte, on regarde l'endroit où il se passe quelque chose —
et c'est la seule façon de tenir en même temps le four, la pâte et les décors.

**Conséquence assumée :** la précision demandée dépend de la vitesse du tapis,
donc du palier. C'est cohérent : au dernier palier, la fenêtre dorée dure une
seconde et demie au lieu de deux.

## 5. La cuisson ne se compare pas à la carte

**Décidé.** Elle pèse sur la note comme une qualité de fabrication.

Personne ne commande un gâteau brûlé. En faire un critère de conformité aurait
demandé d'écrire « doré » sur chaque carte, ce qui est du bruit ; en faire une
mesure séparée donne deux axes orthogonaux — *ai-je fait ce qu'on demandait* et
*l'ai-je bien fait* — dont la conjonction seule ouvre la cinquième étoile.

## 6. Chaque critère est juste ou faux

**Décidé.** Aucun demi-point de proximité.

Un glaçage myrtille au lieu de fraise vaut exactement autant qu'un glaçage
chocolat. Un barème de proximité apprendrait au joueur qu'à peu près suffit,
alors que tout le jeu consiste à lire une carte exactement.

## 7. Les postes s'ouvrent un par un

**Décidé.** Trois postes au premier palier, sept au sixième.

Les sept pupitres au complet, servis d'un bloc à quelqu'un qui découvre, donnent
un tableau de bord d'avion. Chaque palier ajoute exactement une chose et la fait
pratiquer avant d'en ajouter une autre. Les trois derniers paliers n'ajoutent
plus rien : ils enlèvent du temps, puis de la mémoire.

**Corollaire technique :** une commande ne demande jamais ce qu'un poste fermé
devrait fabriquer, et un test le vérifie sur les dix paliers. Reprocher un
glaçage manquant à quelqu'un dont le pupitre à glaçage n'existe pas encore
serait une faute de conception déguisée en difficulté.

## 8. Un seul pupitre sur téléphone, choisi par la machine

**Décidé.** En dessous de 900 px de large, un pupitre à la fois, choisi par
`conseil.ts`, avec des onglets pour forcer.

La première loi de `docs/mobile.md` de la collection interdit de tout réduire
jusqu'à ce que ça rentre. Sept rangées de boutons de trente pixels seraient
parfaitement visibles et parfaitement invisables.

**Le choix manuel tient trois secondes et demie**, puis le suivi automatique
reprend. Sans cette reprise, un joueur qui a ouvert les décors pour regarder
perd son gâteau au four sans comprendre.

## 9. Un gâteau tient en trente-deux bits

**Décidé.** Le codage est exact, pas approché, et `check:catalogue` refuse la
construction si un catalogue dépasse son champ.

C'est ce qui rend l'atelier utile : une recette se recopie dans un message, se
colle dans une adresse, se lit au téléphone. Un dépassement silencieux rendrait
faux **tous les codes déjà partagés** — d'où le contrôle, et non un commentaire.

## 10. Douze recettes écrites à la main

**Décidé.** Le tirage au hasard ne fait que des gâteaux corrects, jamais un
gâteau que quelqu'un a voulu.

Douze recettes nommées, avec une histoire, tombent une fois sur six environ —
seulement si le palier a de quoi les fabriquer. Elles sont aussi le seul
objectif du jeu qui ne soit pas un chiffre.

**Une erreur trouvée par le contrôle :** « Le Trèfle à quatre » portait quatre
décors, alors que la chaîne n'en accepte que trois. Elle n'aurait donc jamais pu
être servie, à aucun palier. Le test qui exige que chaque recette soit servable
quelque part l'a attrapée avant la première partie.

---

## Ce qui a été refusé

**Un mode à deux joueurs.** Le jeu est une course contre une machine, pas contre
quelqu'un. Un second joueur demanderait un serveur, et la collection en a déjà
six qui en dépendent.

**Des ingrédients à acheter, une boutique, une monnaie.** Cela allonge une
partie sans rien ajouter à la seule question du jeu — *le gâteau ressemble-t-il
à la carte ?* — et transforme la progression en attente.

**Un quatrième étage.** La vitrine ne sait plus le montrer en entier, et trois
étages saturent déjà le codage à trente-deux bits.

**Des visages de clients dessinés à la main.** Un prénom et une graine
suffisent ; le reste se déduit. Voir `clientele.ts`.
