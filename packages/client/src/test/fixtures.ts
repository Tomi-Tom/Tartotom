/**
 * Les états de fixture des tests d'écran.
 *
 * Ils viennent du **moteur**, jamais d'un littéral écrit à la main : un état de
 * fixture inventé finit toujours par décrire une situation que le jeu ne produit
 * pas, et le test passe alors sur un écran qui n'existe pas.
 */
import { jouer, nouvellePartie, regler } from '@tartotom/engine';
import type { Partie } from '@tartotom/engine';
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
