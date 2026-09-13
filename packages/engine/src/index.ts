/**
 * Tout ce que le client a le droit de connaître du moteur.
 *
 * Le client ne fabrique jamais un gâteau à la main ni ne recalcule une note :
 * il appelle, il affiche. C'est ce qui permet de tester le jeu en entier sans
 * navigateur, et c'est la seule discipline d'architecture que ce dépôt
 * s'impose.
 */

export * from './alea';
export * from './bilan';
export * from './carnet';
export * from './chaine';
export * from './clientele';
export * from './code';
export * from './commande';
export * from './criteres';
export * from './formes';
export * from './gateau';
export * from './nom';
export * from './note';
export * from './palette';
export * from './paliers';
export * from './partie';
export * from './postes';
export * from './recettes';
export * from './services';
export * from './simulation';
