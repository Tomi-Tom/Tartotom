/**
 * L'atelier.
 *
 * C'est lui qui transforme un jeu solo en quelque chose qui se passe de main
 * en main : un gâteau, huit signes, un lien. Ce test tient les trois choses
 * qui, si elles cassent, cassent le partage — la forme du code, sa relecture,
 * et la phrase qu'on doit lire quand on s'est trompé en le recopiant.
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { coder, decoder } from '@tartotom/engine';
import type { ReglagesJoueur } from '../stockage';
import { Atelier } from './Atelier';

const REGLAGES: ReglagesJoueur = {
  son: true,
  volume: 0.7,
  libelles: true,
  calme: true,
  motifs: false,
};

function monter() {
  return render(<Atelier reglages={REGLAGES} aller={() => {}} />);
}

describe('l’atelier', () => {
  it('donne à chaque gâteau un code de huit signes en deux groupes de quatre', () => {
    monter();
    const code = screen.getByText(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(code).toBeInTheDocument();
    expect(decoder(code.textContent as string)).not.toBeNull();
  });

  it('relit un code qu’on lui colle, et montre le gâteau qu’il décrit', async () => {
    const joueur = userEvent.setup();
    monter();
    const depart = screen.getByText(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/).textContent as string;
    const autre = coder({
      forme: 'coeur',
      couches: ['chocolat', 'chocolat'],
      cuisson: 'dore',
      glacage: 'aucun',
      decors: [],
    });
    expect(autre).not.toBe(depart);

    await joueur.type(screen.getByLabelText(/ouvrir un code reçu/i), autre);
    await joueur.click(screen.getByRole('button', { name: /^ouvrir$/i }));
    expect(screen.getByText(autre)).toBeInTheDocument();
  });

  it('dit une phrase quand le code est faux, au lieu de ne rien dire', async () => {
    const joueur = userEvent.setup();
    monter();
    await joueur.type(screen.getByLabelText(/ouvrir un code reçu/i), 'ZZZZ-ZZZZ');
    // Un code recopié de travers est le cas nominal, pas une erreur : l'écran
    // doit le dire calmement, et la commande qui l'ouvrirait reste morte.
    expect(screen.getByText(/ne se relit pas/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^ouvrir$/i })).toBeDisabled();
  });

  it('n’écrit aucune couleur en dur : elles viennent toutes de la maison', () => {
    // `palette.ts` le pose en règle et v1 l'avait perdue : dix-huit couleurs
    // peintes hors de la palette, qu'un changement d'identité laissait sur
    // place.
    const source = String(Atelier);
    expect(source).not.toMatch(/#[0-9a-f]{6}/i);
  });

  it('compose sans jamais lever, quel que soit le nombre d’étages', async () => {
    const joueur = userEvent.setup();
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {});
    monter();
    await joueur.click(screen.getByRole('button', { name: /3 étages/i }));
    await joueur.click(screen.getByRole('button', { name: /^1 étage$/i }));
    expect(erreur).not.toHaveBeenCalled();
  });
});
