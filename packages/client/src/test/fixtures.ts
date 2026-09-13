/**
 * Les états de fixture des tests d'écran.
 *
 * Ils viennent du **moteur**, jamais d'un littéral écrit à la main : un état de
 * fixture inventé finit toujours par décrire une situation que le jeu ne produit
 * pas, et le test passe alors sur un écran qui n'existe pas.
 */
import { jouer, nouvellePartie, regler } from '@tartotom/engine';
import type { Livraison, Partie } from '@tartotom/engine';
import { vue } from '../vue';
import type { Vue } from '../vue';

export function partieAu(numero: number, graine: number, secondes: number): Partie {
  let p = nouvellePartie('service', graine, { numeroService: numero });
  for (let i = 0; i < Math.round(secondes * 60); i += 1) p = jouer(p, 1 / 60).partie;
  return p;
}

/** Une partie amenée exactement là où le premier moule entre dans une zone. */
export function partieAuPoste(numero: number, graine: number, x: number): Partie {
  let p = nouvellePartie('service', graine, { numeroService: numero });
  let garde = 0;
  while ((p.chaine.pieces[0]?.x ?? 0) < x && garde < 60 * 120) {
    p = jouer(p, 1 / 60).partie;
    garde += 1;
  }
  return p;
}

export function vueDe(partie: Partie, etroit = false): Vue {
  return vue({ partie, vitrine: [], verdict: null, etroit });
}

export { regler };

/**
 * La partie juste **avant** qu'un moule n'entre sur le tapis : l'image
 * suivante le fait apparaître. Sert aux gestes d'entrée (clochette, chute).
 */
export function partieAvantEntree(numero: number, graine: number): Partie {
  let p = nouvellePartie('service', graine, { numeroService: numero });
  let garde = 0;
  while (garde < 60 * 120) {
    const suivante = jouer(p, 1 / 60).partie;
    if (suivante.chaine.pieces.length > p.chaine.pieces.length) return p;
    p = suivante;
    garde += 1;
  }
  return p;
}

/**
 * Le premier client qui repart fâché d'un service joué sans toucher à rien :
 * `avant` est l'image qui précède sa sortie, `apres` celle qui la contient.
 * C'est ce que les gestes de départ ont besoin de voir.
 */
export function premiereLivraisonFachee(
  numero: number,
  graine: number,
): { avant: Partie; apres: Partie; livraison: Livraison } {
  let p = nouvellePartie('service', graine, { numeroService: numero });
  for (let garde = 0; garde < 60 * 180 && !p.finie; garde += 1) {
    const retour = jouer(p, 1 / 60);
    const livraison = retour.livraisons.find((l) => l.bulletin.fache);
    if (livraison) return { avant: p, apres: retour.partie, livraison };
    p = retour.partie;
  }
  throw new Error(`aucun client fâché en trois minutes (service ${numero}, graine ${graine})`);
}

/**
 * Un service joué jusqu'au bout, sans qu'on y touche.
 *
 * C'est l'état dont l'écran de fin a besoin : des objectifs, dont certains
 * ratés — un joueur qui ne fait rien livre des gâteaux vides — et les quatre
 * chiffres du tableau. Le produire par le moteur plutôt qu'à la main est la
 * règle de ce fichier : une partie inventée décrit une fin que le jeu ne donne
 * jamais.
 */
export function partieFinie(numero: number, graine: number): Partie {
  let p = nouvellePartie('service', graine, { numeroService: numero });
  for (let garde = 0; garde < 60 * 600 && !p.finie; garde += 1) p = jouer(p, 1 / 60).partie;
  if (!p.finie) throw new Error(`le service ${numero} ne finit pas (graine ${graine})`);
  return p;
}
