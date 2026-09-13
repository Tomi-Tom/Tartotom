/**
 * Le carnet.
 *
 * Il ne contient aucun contenu écrit : chaque fiche est un gâteau réussi,
 * redessiné depuis son code. Ce que ce test tient, c'est donc l'arithmétique —
 * le nombre annoncé sur l'onglet doit être le nombre de fiches en dessous,
 * sans quoi le seul objectif du jeu qui ne soit pas un chiffre devient faux.
 */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Carnet } from '@tartotom/engine';
import { RECETTES, carnetVide, coder } from '@tartotom/engine';
import type { ReglagesJoueur } from '../stockage';
import { CarnetEcran } from './CarnetEcran';

const REGLAGES: ReglagesJoueur = {
  son: true,
  volume: 0.7,
  libelles: true,
  calme: true,
  motifs: false,
};

/** Trois recettes de la maison réussies : un carnet qui a vécu. */
function carnetAvecTrois(): Carnet {
  const trois = RECETTES.slice(0, 3);
  return {
    ...carnetVide(),
    codes: trois.map((r) => coder(r.gateau)),
    signatures: trois.map((r) => r.cle),
  };
}

function monter(carnet: Carnet) {
  render(<CarnetEcran carnet={carnet} reglages={REGLAGES} aller={() => {}} />);
}

describe('le carnet', () => {
  it('compte les recettes distinctes, et les douze de la maison à part', () => {
    monter(carnetAvecTrois());
    expect(screen.getByRole('tab', { name: 'Recettes (3)' })).toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: `La maison (3/${RECETTES.length})` }),
    ).toBeInTheDocument();
    expect(RECETTES).toHaveLength(12);
  });

  it('montre une fiche par recette trouvée, et pas une de plus', () => {
    const carnet = carnetAvecTrois();
    monter(carnet);
    expect(document.querySelectorAll('.grille-carnet .fiche')).toHaveLength(carnet.codes.length);
    for (const code of carnet.codes) expect(screen.getByText(code)).toBeInTheDocument();
  });

  it('dit ce qu’il faut faire quand il est vide, au lieu de montrer un trou', () => {
    monter(carnetVide());
    expect(screen.getByText(/le carnet est vide/i)).toBeInTheDocument();
    expect(screen.getByText(/parfaits/i)).toBeInTheDocument();
  });

  it('montre les douze de la maison en creux tant qu’elles ne sont pas faites', async () => {
    const joueur = userEvent.setup();
    monter(carnetAvecTrois());
    await joueur.click(screen.getByRole('tab', { name: /la maison/i }));
    expect(document.querySelectorAll('.grille-carnet .fiche')).toHaveLength(RECETTES.length);
    // Les neuf qui manquent se nomment quand même : une case vide n'apprend
    // rien, un nom donne une raison de rejouer.
    for (const recette of RECETTES) {
      expect(screen.getByText(recette.nom)).toBeInTheDocument();
    }
    expect(screen.getAllByText(/pas encore réussie/i)).toHaveLength(RECETTES.length - 3);
  });
});
