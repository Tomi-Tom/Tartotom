/**
 * L'aiguillage, vu d'en haut.
 *
 * Deux sujets ici, et ce sont ceux que ni `Accueil` ni `Repetition` ne peuvent
 * tenir seuls, parce qu'ils vivent entre les écrans.
 *
 * **La répétition faite se retient.** Le carnet est au-dessus des écrans, la
 * répétition est en dessous, et le fil qui va de l'un à l'autre est exactement
 * le genre de câblage qu'on oublie de brancher — l'écran marche, le test de
 * l'écran passe, et le joueur refait la répétition à chaque lancement.
 *
 * **Un service fermé ramène à la carte, adresse comprise.** Ce fichier dit en
 * tête que « l'écran courant se lit dans l'adresse et rien d'autre » : le jour
 * où l'écran montré cesse d'être celui que l'adresse nomme, la promesse est
 * fausse et tout ce qu'elle achetait — le bouton « précédent », le lien qui se
 * partage, le rechargement qui retombe juste — l'est avec elle.
 */
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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

  it('ramène à la carte quand l’adresse demande un service fermé — l’écran et l’adresse', async () => {
    window.location.hash = '#/service/9';
    render(<App />);
    // L'écran d'abord : c'est ce que le joueur voit.
    expect(await screen.findByRole('heading', { name: /les services/i })).toBeInTheDocument();
    expect(screen.queryByTestId('tapis')).not.toBeInTheDocument();
    // L'adresse ensuite : sans elle, un rechargement rejoue la redirection, le
    // bouton « précédent » ment, et un lien partagé dit ce qu'il ne fait pas.
    await waitFor(() => expect(window.location.hash).toBe('#/services'));
  });
});
