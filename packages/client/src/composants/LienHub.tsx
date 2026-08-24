/**
 * Le chemin du retour vers l'arcade.
 *
 * Convention de la collection : chaque jeu ramène au hub depuis son écran
 * d'accueil et depuis sa fin de partie. Sans cela il devient un cul-de-sac —
 * on y arrive, on n'en repart pas, et les neuf autres n'existent plus.
 */

export function LienHub({ discret = false }: { discret?: boolean }) {
  return (
    <a
      className="lien-hub"
      href="https://arcade.tombp.fr"
      style={discret ? { opacity: 0.8 } : undefined}
    >
      <span aria-hidden="true">←</span>
      <span>L’arcade</span>
    </a>
  );
}
