# La vitrine du soir

*Comment Tartopom a cessé de « ne ressembler à rien ».*

---

## Le constat

Le jeu marchait. Trois cent quatorze tests étaient verts, la mécanique était
juste, les dix services s'enchaînaient. Et l'écran ne voulait rien dire.

Trois causes, découvertes en mesurant plutôt qu'en regardant.

### Le gâteau n'avait pas de contour

`dessinerDalle` ne traçait aucun trait. Sur le halo de vitrine `#f6ecd9`, une
mie vanille `#f7e2ad` donne **1,09:1**. À cette distance-là, un gâteau n'est pas
discret : il est absent.

L'erreur suivante aurait été de chercher un meilleur fond. Elle est impossible :
les huit parfums vont de 9 % de luminance (chocolat) à 77 % (vanille). Assombrir
la scène pour la vanille perd le chocolat, et réciproquement. Aucune couleur de
fond ne peut porter cet écart-là.

**La lisibilité passe donc par le trait, et jamais par le fond.** Cerné d'encre,
chaque gâteau emporte son contraste avec lui, où qu'il aille — sur la carte de
commande, sur le tapis, dans la vitrine, dans le carnet. Et un objet cerné est
un objet *dessiné* : le registre rétro venait avec, gratuitement.

Un test garde l'invariant, et il est formulé comme une disjonction, parce que
c'est la seule formulation vraie : *la matière ou son trait tranche sur le
fond*. Exiger que le trait contraste avec la matière elle-même serait une
impossibilité géométrique — cinq matières du jeu sont des demi-tons, et un
demi-ton à 18 % de luminance ne peut atteindre 4,5:1 ni contre l'encre ni contre
la craie.

### La carte demandait un travail impossible

Elle était un *portrait* du gâteau voulu. Jouer consistait donc à comparer deux
dessins de tête, critère par critère, sept fois par gâteau et jusqu'à trois
gâteaux à la fois, en vingt secondes. Personne ne peut faire cela.

Or `Piece.passes` savait depuis toujours ce qui est **scellé**. L'information
existait, elle n'était montrée nulle part. La carte devient une fiche : le
portrait reste — c'est lui qui dit d'un coup d'œil ce qu'on attend — plus une
case par critère, et une seule ligne écrite en toutes lettres, celle du poste où
le moule est en train d'entrer.

Les cases sont codées **par la forme** et non par la couleur. Le jeu demande
déjà de distinguer fraise de framboise et pistache de citron ; lui demander en
plus de distinguer un rouge d'un vert sur huit pixels serait de trop.

### L'instant de la règle était muet

Toute la mécanique tient dans une phrase : *le réglage appartient à la machine,
pas au gâteau*. Cette phrase s'applique à une milliseconde précise — celle où un
moule franchit une molette.

Cette milliseconde ne produisait **rien**. Ni son, ni particule, ni texte, quand
verser, défourner et poser un décor en produisent tous trois. Le gâteau changeait
de couleur au passage d'un trait invisible, et l'on découvrait l'erreur cinq
secondes plus tard, dans la vitrine, quand plus rien ne la reliait au geste.

`avancer` rend désormais ses `franchissements`. La correction ne change pas une
ligne de mécanique ; elle change seulement qui la comprend.

---

## L'identité

**La pâtisserie a fermé. Le meuble de noyer est dans la pénombre, la vitrine est
restée allumée.**

Tout ce qui **commande** est le meuble : barres, molettes, rangées, pages — bois
sombre, filets de laiton, boutons à lèvre dure. Tout ce qui **se regarde** est la
vitrine : le tapis, les gâteaux, les cartes — crème chaude sous une lampe.

### Ce que le meuble règle, et ce qu'il ne règle pas

Il faut être précis, parce que la première version de cette note se trompait.

Le châssis sombre **ne rend pas les gâteaux lisibles**. Le gâteau n'est jamais
sur le noyer : il est sur le halo de vitrine peint dans le canvas, où la vanille
reste à 1,09:1 quelle que soit la feuille de style. C'est le trait d'encre qui
règle cela, et lui seul.

Ce que le meuble règle est autre chose, et cela suffit : **le contraste vit entre
les deux zones et jamais à l'intérieur d'une zone**. Rien ne heurte dans le champ
de lecture — c'est le « cosy » — et la scène tranche franchement sur son châssis,
ce qui la fait retrouver d'un coup d'œil sous pression. Il donne en outre au
canvas un fond qui ne concurrence aucun parfum, ce qu'un mur crème ne pouvait pas
faire.

### Les trois lois

1. **Les parfums possèdent la couleur, le décor possède la matière.** Les huit
   parfums occupent toute la roue chromatique ; l'interface n'a donc droit qu'aux
   neutres chauds et à trois accents pris hors des bandes de fruit.

2. **L'urgence change de nature, pas de degré.** L'alarme est le seul endroit du
   jeu qui ait un bord dur, une capitale et un clignotement franc.

3. **L'opacité ne sert jamais à nuancer du texte.** Chaque niveau est une couleur
   nommée et mesurée.

### Aucun accent ne s'emploie sur les deux fonds

`laiton #c9a227` donne 6,3:1 sur le noyer et **2,1:1** sur la crème : sur une
plaque émaillée, ce n'est plus un accent, c'est un jaune posé sur un beige. Le
même problème frappait le vert. Chaque accent a donc sa version de vitrine —
`laitonVitrine #7a5f12` à 5,3:1, `okSombre #2f6b5a` à 5,3:1 — et un test de
`palette.test.ts` exige que toute constante de `MAISON` tienne sur au moins une
des trois surfaces du jeu.

Ce test a d'ailleurs appris quelque chose : l'alarme donne 4,81:1 sur la **nuit**
et seulement 4,12:1 sur le noyer. Elle a bien un fond, mais ce n'est pas celui
qu'on croirait, et le noter évite de la reposer un jour sur un pupitre.

### L'alarme est une inversion vidéo

La première version alternait `alerte` et `alerteSombre`. Mesuré ensuite,
`#7a2413` sur `#2e2420` donne **1,50:1** : la moitié du clignotement disparaissait
purement et simplement, ce qui ressemble à un défaut d'affichage plutôt qu'à une
alarme.

Le fond et le texte **échangent leurs rôles** : le rouge est présent aux deux
phases, et l'alternance se perçoit même sans distinguer les couleurs.

---

## Ce que seule une partie jouée révèle

Aucun test unitaire n'a trouvé les défauts suivants. Ils ont tous été vus en
pilotant la page publiée avec un automate, ou en la regardant.

- **La barre du haut passait à la ligne** sur un écran de 390 px : cent pixels de
  haut pour six informations, pris à la vitrine, qui n'en avait plus que deux
  cent soixante-dix.
- **Le déplié d'une molette était dans le flux** : neuf glaçages sur quatre
  colonnes repoussaient toute la scène le temps qu'on choisisse, puis la
  laissaient retomber.
- **La bulle de didacticiel, posée en bas, recouvrait exactement la rangée des
  plaques**, c'est-à-dire les étiquettes des postes dont elle parlait.
- **Sur une tablette, cinq cent cinquante pixels de dégradé vide** séparaient la
  file d'attente de la scène. La composition ne paraissait pas aérée : elle
  paraissait cassée. Le surplus se partage désormais entre un mur et une
  devanture de comptoir — on obtient une boutique.
- **La plaque du four virait au vert pendant que la rangée écrivait « le four est
  vide »** et que son bouton était éteint : deux affirmations contraires à
  quarante pixels l'une de l'autre, sur le seul geste du jeu qui décide de la
  qualité. Les deux lisent maintenant la même règle.
- **Le remède de molette était tronqué** : « sans → myrtille » se coupait après
  le troisième mot, et un avertissement tronqué est exactement l'inverse d'un
  remède.
- **Le canvas composait en police de secours** depuis un chantier entier : douze
  `ctx.font` réclamaient une famille qui n'était plus installée, et une chaîne
  qui nomme une police absente ne lève rien du tout.

Un dernier, qui vise l'outillage lui-même : **l'audit mobile de la collection
mesurait douze boutons de menu en croyant mesurer le jeu.** Il navigue vers
`#/service/9`, mais un service tardif est verrouillé quand le carnet est vide :
la page redirige vers la liste, et l'audit passe au vert sur un écran qui n'est
pas celui qu'on lui a demandé. En semant un carnet avant de mesurer, on trouve
vingt-trois cibles au lieu de douze — dont huit à trente-huit pixels de large.

C'est la même leçon qu'au premier passage, et elle mérite d'être répétée : **un
jeu se vérifie en le jouant, pas en lisant son code — ni en lisant le rapport
d'un outil qui n'a pas ouvert la bonne page.**

---

## Ce qui a été refusé

- **Rendre les plaques du tapis tactiles.** La fonction existait, importée et
  jamais appelée. La faire vivre coûterait un gestionnaire de pointeur, la
  conversion de coordonnées, la déduplication doigt/souris et une vérification
  des 44 px qu'aucun script ne sait mesurer dans un canvas — pour doubler, sur
  une seconde technologie, la navigation que la barre HTML assure déjà. Elle a
  été supprimée plutôt que gardée « au cas où ».
- **Remplacer les mots des molettes par des jetons.** Une pastille rose dit
  « rose », pas « fraise », et fraise / framboise / barbe à papa sont trois roses.
- **Une teinte par client.** Cinquième famille de couleur dans un écran qui n'a
  plus une seule bande libre, et quatre teintes pour douze clients finiraient par
  en poser deux identiques sur le même tapis. Remplacée par l'**initiale**,
  gravée sur la lèvre du moule et sur l'onglet de sa carte — le même signe des
  deux côtés, lisible en gris, lisible à dix pixels.
- **La rangée de décor sur une seule ligne de huit.** Les vignettes dessinées
  rendaient les mots dispensables, et l'on gagnait cinquante pixels de vitrine.
  L'audit a mesuré des cibles de **trente-huit pixels de large** sur un Android
  de 360 : la loi des quarante-quatre pixels n'a pas d'exemption, surtout pas
  pour les commandes qu'on croit mineures. Le gain réel a été conservé — la
  pastille montre ce que le bouton pose — et la hauteur rendue.
- **Filtrer les boutons de décor sur la commande en cours.** Un bouton qui se
  déplace sous un doigt déjà en mouvement est un piège. Les huit gardent leur
  place ; ce sont leurs *étiquettes* qui s'effacent, puisque leurs vignettes
  peignent désormais le décor lui-même.
- **La trame demi-teinte de sérigraphie et le décalage de repérage du logotype.**
  Trois métaphores d'imprimerie sur un meuble de menuisier verni — et le décalage
  était écrit dans la couleur de l'alarme, celle qu'on venait de jurer de
  réserver.
