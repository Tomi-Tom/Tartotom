/**
 * Le chemin du retour vers l'arcade.
 *
 * Convention de la collection : chaque jeu ramène au hub depuis son écran
 * d'accueil et depuis sa fin de partie. Sans cela il devient un cul-de-sac —
 * on y arrive, on n'en repart pas, et les neuf autres n'existent plus.
 *
 * Avec `id`, le lien ramène **à la cartouche** du jeu dans le rack, pas à la
 * racine du hub : c'est ce que `<LienArcade id="TBP-011" />` de `@tombp/arcade`
 * fera quand le paquet sera publié (tâche 6.3). Ce composant tient sa place en
 * attendant, avec la même adresse.
 */

/** L'identifiant de Tartotom dans la collection. */
export const IDENTIFIANT = 'TBP-011';

export function LienHub({ discret = false, id }: { discret?: boolean; id?: string }) {
  return (
    <a
      className="lien-arcade"
      href={id ? `https://arcade.tombp.fr/#${id}` : 'https://arcade.tombp.fr'}
      style={discret ? { opacity: 0.8 } : undefined}
    >
      <span aria-hidden="true">←</span>
      <span>L’arcade</span>
    </a>
  );
}
