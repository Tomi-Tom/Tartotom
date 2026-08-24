# Dessiner un gâteau sans un seul fichier image

Six formes, trois étages, cinq garnitures, sept glaçages, trois finitions, huit
décors, quatre cuissons : cent quatre-vingt mille gâteaux distincts environ. On
ne les dessine pas à la main. On écrit la fonction qui les dessine tous.

---

## Le contour est une équation

Chaque moule est une fonction polaire — un rayon pour un angle — dans
[`formes.ts`](../../packages/engine/src/formes.ts). Un cœur à trente-deux points
et un cœur à deux cent cinquante-six sont donc **la même équation** : on dessine
petit dans une carte de commande et grand dans la vitrine sans que rien ne
crénèle, et sans transporter deux fichiers.

Le carré est une superellipse d'exposant 4 ; l'étoile, une dent triangulaire
répétée cinq fois ; la fleur, une ondulation à six lobes ; le trèfle, trois
lobes obtenus par un cosinus à une fréquence de un et demi. Le cœur est le seul
qui ne soit pas donné par un rayon : c'est la courbe classique en sinus cubique,
et il faut la ramener à l'échelle après coup.

**Tous les contours sont normalisés au disque unité.** Deux d'entre eux
débordent naturellement — le cœur, et le carré adouci, qui sort de dix-neuf pour
cent dans ses coins. Les normaliser met les six moules au même encombrement, ce
qui est exactement ce qu'on veut d'un emplacement de tapis.

### Deux pièges du modulo

L'étoile a été fausse sur toute sa moitié gauche pendant une heure : `%` garde
en JavaScript le signe de son opérande, donc `(angle - π/2) * 5 % 2π` rend des
valeurs négatives dès que l'angle passe sous π/2, et la dent se retourne. Le
recadrage est explicite dans le code, avec la raison écrite en face.

Elle a aussi eu ses pointes en bas et ses creux en haut, parce que la phase
était décalée d'une demi-période. Le test compte les sommets de rayon — cinq
pour l'étoile, six pour la fleur — et vérifie que la pointe du cœur est en bas.
Un test qui vérifie « ça ressemble à une étoile » est possible : il suffit de
mesurer ce qui fait une étoile.

## Le volume est une extrusion vers le bas

On trace le dessus de l'étage, aplati à 0,42 pour la perspective. On recopie le
même contour vingt pour cent plus bas. On remplit la bande entre les deux.

La bande se construit à partir des **seules arêtes dont la normale sortante
descend** — c'est `aretesDuBas`. Pour un contour parcouru dans le sens
trigonométrique, la normale sortante d'une arête est `(dy, -dx)` ; on garde
celles dont la composante verticale est positive.

Ce détour évite un test de convexité. **Une étoile a cinq silhouettes basses
distinctes**, et la règle les trouve toutes sans savoir qu'elle est concave.
Un algorithme qui aurait cherché « le point le plus bas à gauche et le point le
plus bas à droite » aurait donné une tranche correcte pour le rond et fausse
pour trois formes sur six.

### Le trou au milieu de l'étage

La tranche, le dessous et le dessus sont peints en **trois appels séparés**, et
non en un seul chemin. Avec la règle de remplissage par défaut de `canvas`, deux
sous-chemins de sens opposés se soustraient l'un l'autre : on obtient un trou au
milieu de l'étage, et l'on cherche longtemps pourquoi.

## Les décors ne dépassent jamais

Les positions viennent d'une spirale d'angle d'or — répartition sans grumeaux,
sans tirage au sort — filtrée par `dedans()`, un lancer de rayon sur le contour.
Un décor semé dans un creux de trèfle est donc simplement rejeté, et l'on n'a
rien eu à écrire de particulier pour le trèfle.

## Ce qui se dresse compte dans l'encombrement

`encombrement()` a d'abord rendu le haut de la **pâte** au lieu du haut du
**dessin**. Sur un gâteau d'anniversaire, la bougie dépasse de vingt pour cent
au-dessus, et un cadre calculé sur la pâte la coupe. La mesure inclut désormais
ce qui se dresse, et un test le vérifie sur les six formes croisées avec six
recettes.

## Les couleurs sont dans le moteur

Trois écrans dessinent le même gâteau — la vitrine, la carte de commande et le
carnet. Un chocolat qui changerait de brun entre la commande et la livraison
ferait douter le joueur de ce qu'il a lu. La palette est donc dans
[`palette.ts`](../../packages/engine/src/palette.ts), au même endroit que le
modèle.

Chaque parfum porte **trois** valeurs : la mie, la croûte et le glaçage. Ce sont
trois matières, pas une couleur et deux réglages d'opacité — un chocolat
éclairci vire au rose, et il fallait le peindre.
