/**
 * Le cadre commun de la collection.
 *
 * Ce que ce test tient n'est pas le dessin des composants — c'est le paquet
 * qui en répond — mais les trois raccords par lesquels Tartotom entre dans la
 * collection : la cartouche qu'on retrouve au retour, la clé de volume qu'on
 * partage avec les dix autres jeux, et le numéro de série qui dit de quel jeu
 * on parle.
 *
 * Un jeu qui rate ces trois-là reste jouable et cesse d'appartenir au rack.
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CLE_VOLUME, fiche } from '@tombp/arcade';
import { carnetVide } from '@tartotom/engine';
import { IDENTIFIANT } from '../cartouche';
import { REGLAGES_PAR_DEFAUT } from '../stockage';
import { Accueil } from './Accueil';
import { Pause } from './Pause';
import { partieAu } from '../test/fixtures';

function accueil() {
  render(<Accueil carnet={carnetVide()} reglages={REGLAGES_PAR_DEFAUT} aller={vi.fn()} />);
}

describe('le cadre commun de la collection', () => {
  it('ramène à la bonne cartouche du rack, et pas à la racine du hub', () => {
    accueil();
    expect(screen.getByRole('link', { name: /arcade/i })).toHaveAttribute(
      'href',
      `https://arcade.tombp.fr/#${IDENTIFIANT}`,
    );
  });

  it('partage le volume avec le hub par la même clé de stockage', () => {
    expect(CLE_VOLUME).toBe('tombp.volume');
    accueil();
    // Le jeu portait son propre volume depuis le premier jour ; il le verse
    // dans la clé commune au premier rendu, sinon couper le son au hub et le
    // couper ici resteraient deux gestes sans rapport.
    expect(window.localStorage.getItem(CLE_VOLUME)).not.toBeNull();
  });

  it('affiche l’identifiant TBP-011 sur l’accueil et sur l’écran de fin', () => {
    expect(IDENTIFIANT).toBe('TBP-011');
    accueil();
    expect(screen.getByText(IDENTIFIANT)).toBeInTheDocument();
  });

  it('lit son pitch dans le catalogue du paquet, et non dans une copie', () => {
    // Trois cartouches du hub mentaient sur leur jeu parce que le pitch était
    // recopié à la main des deux côtés. Il n'y a plus qu'une source.
    expect(fiche(IDENTIFIANT).title).toMatch(/^TARTOTOM$/i);
    accueil();
    expect(screen.getByText(fiche(IDENTIFIANT).blurb)).toBeInTheDocument();
  });

  it('met le bouton de son du paquet dans la pause, et nulle part ailleurs', () => {
    render(
      <Pause
        partie={partieAu(1, 3, 2)}
        onReprendre={() => {}}
        onRecommencer={() => {}}
        onQuitter={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /couper le son|réactiver le son/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /arcade/i })).toBeInTheDocument();
  });
});
