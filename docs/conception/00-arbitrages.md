# Les arbitrages

Ce que Tartotom a décidé, et ce qu'il a refusé. Chaque entrée dit **pourquoi**,
parce que la décision se reprend un jour et que la raison est ce qui manque
toujours à ce moment-là.

> **Trois de ces arbitrages ont été révoqués par la v2** (13 septembre 2026) :
> le 5 en partie, le 8 et le 14 en entier. Ils portent chacun un bandeau à leur
> place, avec la raison et le renvoi. On ne réécrit pas l'histoire ; on dit
> quand elle a changé. La conception qui fait autorité aujourd'hui est
> [`03-le-service-du-dimanche.md`](03-le-service-du-dimanche.md).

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

> **Toujours vrai, mais la moitié est tombée.** La cuisson reste une qualité de
> fabrication et non un critère de conformité — c'est la bonne moitié. Ce qui
> est révoqué, c'est la « cinquième étoile » : v2 en compte trois, une par
> objectif de service, et la note n'en distribue plus cinq par gâteau.
> Voir [`03-le-service-du-dimanche.md`](03-le-service-du-dimanche.md).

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

> **Révoqué par v2** (tâche 3.4 de la refonte). Le guichet unique cachait
> quatre postes sur cinq pour en montrer un, et le joueur perdait au four le
> moule qu'il était allé regarder au décor. Le remède était pire que le mal
> qu'il soignait : à sept postes il fallait bien cacher, à cinq il ne le faut
> plus. L'écran de service est en **trois bandes** — la commande en haut, le
> tapis au milieu, les cinq postes en bas — à toutes les largeurs, et chaque
> bouton est à l'aplomb de sa zone.
> Voir [`03-le-service-du-dimanche.md`](03-le-service-du-dimanche.md).

**Décidé.** En dessous de 900 px de large, un pupitre à la fois, choisi par
`conseil.ts`, avec des onglets pour forcer.

La première loi de `docs/mobile.md` de la collection interdit de tout réduire
jusqu'à ce que ça rentre. Sept rangées de boutons de trente pixels seraient
parfaitement visibles et parfaitement invisables.

**Le choix manuel tient trois secondes et demie**, puis le suivi automatique
reprend. Sans cette reprise, un joueur qui a ouvert les décors pour regarder
perd son gâteau au four sans comprendre.

## 9. Un gâteau tient en sept signes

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
étages coûtent déjà neuf des trente-trois bits du codage.

**Des visages de clients dessinés à la main.** Un prénom et une graine
suffisent ; le reste se déduit. Voir `clientele.ts`.

---

## Ce que la deuxième passe a changé, et pourquoi

La première version tenait la boucle mais pas le jeu. Elle avait une carrière
sans fin, trois vies, un score — et rien d'autre. Ce qui manquait n'était pas
du contenu, c'était une **raison de revenir**.

### 11. Dix services, pas une partie sans fin

**Décidé.** Chaque journée a un nombre fini de clients et trois objectifs qui
valent une, deux ou trois étoiles.

Une partie sans fin ne donne qu'un chiffre : on joue jusqu'à perdre, et le
seul progrès possible est de perdre plus tard. Avec des services numérotés, on
peut **rejouer le quatrième** parce qu'on veut ses trois étoiles, ce qui est un
tout autre motif. Le mode sans fin existe toujours — c'est la nuit blanche —
mais il est devenu ce qu'il aurait dû être dès le début : la récompense de
douze étoiles, et non la totalité du jeu.

**Les trois objectifs sont les mêmes partout**, et seuls les nombres bougent.
Un joueur n'apprend pas dix barèmes : il apprend qu'il faut finir, réussir
exactement, et ne fâcher personne — et il sait dès le premier service ce qu'on
lui demandera au dixième.

**Une étoile ouvre le suivant, pas trois.** Exiger la perfection pour avancer
bloquerait quelqu'un au service 4 sur un objectif facultatif, et il ne verrait
jamais les six autres.

### 12. La poubelle

**Décidé.** Passé le milieu du tapis, on peut jeter le gâteau visé : quarante
points et une commande de plus, mais aucun client fâché.

C'est la seule décision du jeu qui ne soit pas un geste d'adresse, et elle
existe pour une raison précise : sans elle, l'objectif « personne ne repart
fâché » n'est qu'une exigence de perfection, c'est-à-dire une exigence qu'on
subit. Avec elle, c'est une stratégie qu'on choisit — et le troisième objectif
devient le plus intéressant des trois.

**Pas avant le milieu du tapis :** plus tôt, on ne sait pas encore si le gâteau
est raté, et la poubelle deviendrait un bouton « recommencer » qu'on presserait
dès qu'une molette a servi de travers.

### 13. Les clients ont un visage

**Décidé.** Le modèle portait une graine depuis le premier jour et personne ne
la dessinait.

Une commande n'était qu'un prénom, et l'on ne se souvenait pas de qui attendait
quoi. Six décisions tirées de la graine — teint, coiffure, couleur, yeux,
accessoire, vêtement — font dix mille têtes pour zéro octet livré. La bouche,
elle, ne vient pas de la graine mais de l'**humeur** : c'est la seule partie du
visage qui change entre la commande et la livraison, donc la seule qu'on
regarde.

### 14. On apprend en jouant, pas dans un menu

> **Révoqué par v2** (partie 7 de la refonte). Le principe était juste et
> l'exécution le trahissait : une bulle qui s'ouvre au moment exact où la règle
> se joue interrompt le geste qu'elle explique, et le moule passe pendant
> qu'on lit. Les quatre bulles et les 1 122 mots d'aide sont remplacés par la
> **répétition** — trente secondes, tapis à l'arrêt, un client, une flèche sur
> le bouton à presser, et l'on recommence quand on se trompe. On apprend
> toujours en jouant ; on apprend maintenant **avant** que le chrono ne coure.
> Voir [`03-le-service-du-dimanche.md`](03-le-service-du-dimanche.md).

**Décidé.** Quatre bulles, déclenchées par la situation, closes par le geste.

La règle centrale du jeu est contre-intuitive, et personne ne la lit dans un
écran d'aide. Elle s'explique au moment exact où elle se joue.

**Une leçon non suivie n'est pas une leçon reçue :** si le moment passe sans
que le geste soit fait, la bulle disparaît sans être marquée apprise, et
reviendra. Laisser l'explication à l'écran après coup commenterait un poste que
le moule a déjà quitté.

### 15. Le jeu doit être jouable sans distinguer les couleurs

**Décidé.** Un réglage écrit le signe de chaque parfum sur les pastilles **et
sur les gâteaux**.

Le jeu consiste à comparer des teintes — fraise contre framboise, pistache
contre citron. Sans repère, il est injouable à une personne sur douze. Le point
qui compte : le signe doit être des **deux** côtés de la comparaison, sur la
carte de commande comme sur la vitrine. Un repère d'un seul côté ne sert à rien.

### 16. Trois défauts trouvés en regardant l'écran, pas le code

Ils valent d'être notés parce qu'aucun test ne les aurait vus :

- **Le gâteau flottait.** `mesurer` centrait le dessin dans son cadre. Cela ne
  se voyait pas tant que tous les gâteaux faisaient la même hauteur — puis un
  moule vide, plus court, s'est mis à léviter au-dessus du tapis avec son ombre
  restée en bas. Un gâteau se cale **en bas** de son cadre : il se pose sur
  quelque chose.
- **Les plaques se rognaient l'une l'autre.** Posées à l'aplomb de leur poste,
  et les postes du tapis n'étant pas régulièrement espacés, « Finition »
  recouvrait la fin de « Glaçage ». Elles sont maintenant réparties
  régulièrement, avec un trait vers leur vraie position.
- **La vitrine cachait les commandes.** Un grand panneau au milieu de l'écran
  couvrait deux cartes pendant deux secondes et demie au neuvième service. Une
  récompense qui coûte de l'information n'est pas une récompense : c'est
  devenu un bandeau court, calé au-dessus de la bande des cartes.
