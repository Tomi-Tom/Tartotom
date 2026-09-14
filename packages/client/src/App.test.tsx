/**
 * L'aiguillage, vu d'en haut.
 *
 * Un seul sujet ici, et c'est celui que ni `Accueil` ni `Repetition` ne peuvent
 * tenir seuls : **la répétition faite se retient**. Le carnet est au-dessus des
 * écrans, la répétition est en dessous, et le fil qui va de l'un à l'autre est
 * exactement le genre de câblage qu'on oublie de brancher — l'écran marche, le
 * test de l'écran passe, et le joueur refait la répétition à chaque lancement.
 */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { ETAPES } from './repetition';
import { chargerCarnet } from './stockage';

/** Le bouton que la flèche désigne, à cet instant. */
function designe() {
  return document.querySelector('[data-designe]') as HTMLElement | null;
}

describe('l’aiguillage', () => {
  it('monte la vraie répétition à `#/repetition`, et non un écran en travaux', () => {
    window.location.hash = '#/repetition';
    render(<App />);
    expect(screen.getByText(ETAPES[0]!.consigne)).toBeInTheDocument();
    expect(screen.queryByText(/en travaux/i)).not.toBeInTheDocument();
  });

  it('retient au carnet que la répétition est faite', async () => {
    const joueur = userEvent.setup();
    window.location.hash = '#/repetition';
    render(<App />);
    expect(chargerCarnet().appris).not.toContain('repetition');

    for (let i = 0; i < ETAPES.length - 1; i += 1) {
      await joueur.click(designe() as HTMLElement);
    }
    await joueur.click(screen.getByRole('button', { name: /j’ai compris/i }));

    expect(screen.getByText(/vous savez jouer/i)).toBeInTheDocument();
    expect(chargerCarnet().appris).toContain('repetition');
  });
});
