/**
 * Les réglages.
 *
 * Deux des cinq ne sont pas du confort mais de l'accès : les motifs rendent le
 * jeu jouable à qui ne distingue pas fraise de framboise, et le mode calme à
 * qui le mouvement gêne. C'est pour cela qu'ils se testent : un réglage qui
 * cesse d'appeler `majReglages` ne casse rien de visible, et rend le jeu
 * impraticable à une personne sur douze.
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { carnetVide } from '@tartotom/engine';
import CSS from '../app.css?raw';
import type { ReglagesJoueur } from '../stockage';
import { Reglages } from './Reglages';

const DEPART: ReglagesJoueur = {
  son: true,
  volume: 0.7,
  libelles: true,
  calme: false,
  motifs: false,
};

function monter(reglages: ReglagesJoueur = DEPART) {
  const majReglages = vi.fn();
  render(
    <Reglages
      reglages={reglages}
      majReglages={majReglages}
      carnet={carnetVide()}
      effacerLeCarnet={() => {}}
      aller={() => {}}
    />,
  );
  return majReglages;
}

describe('les réglages', () => {
  it('offre les cinq, et pas quatre', () => {
    monter();
    for (const nom of [/musique et bruitages/i, /signes sur les parfums/i, /mode calme/i, /noms sous les pastilles/i]) {
      expect(screen.getByRole('switch', { name: nom })).toBeInTheDocument();
    }
    expect(screen.getByRole('slider', { name: /volume/i })).toBeInTheDocument();
  });

  it('fait de chacun une cible de 44 px au moins', () => {
    monter();
    // jsdom ne mesure rien : c'est la feuille qui porte la hauteur, et
    // `check-cibles.mjs` la vérifie à chaque `npm run check`. Ici, on tient le
    // lien entre les deux — la commande porte bien la classe que le contrôle
    // mesure.
    for (const bascule of screen.getAllByRole('switch')) {
      expect(bascule).toHaveClass('bascule');
    }
    expect(screen.getByRole('slider', { name: /volume/i }).closest('.curseur')).toBeTruthy();
    for (const classe of ['bascule', 'curseur']) {
      const regle = new RegExp(`\\.${classe}\\s*\\{([^}]*)\\}`);
      const corps = regle.exec(CSS)?.[1] ?? '';
      const hauteur = /min-height:\s*([^;]+);/.exec(corps)?.[1]?.trim();
      expect(hauteur, classe).toBeDefined();
      const pixels =
        hauteur === 'var(--cible)' ? 44 : Number.parseFloat((hauteur ?? '0').replace('px', ''));
      expect(pixels, `${classe} : ${hauteur}`).toBeGreaterThanOrEqual(44);
    }
  });

  it('appelle majReglages une fois, et une seule, par bascule', async () => {
    const joueur = userEvent.setup();
    const majReglages = monter();
    await joueur.click(screen.getByRole('switch', { name: /mode calme/i }));
    expect(majReglages).toHaveBeenCalledTimes(1);
    expect(majReglages).toHaveBeenCalledWith({ ...DEPART, calme: true });
  });

  it('partage son volume avec la collection, et non avec lui-même', async () => {
    const joueur = userEvent.setup();
    monter();
    // Zéro veut dire coupé : le paquet ne porte pas un booléen à côté d'un
    // nombre, parce qu'un booléen à côté d'un nombre finit par le démentir.
    await joueur.click(screen.getByRole('switch', { name: /musique et bruitages/i }));
    expect(Number(window.localStorage.getItem('tombp.volume'))).toBe(0);
    expect(screen.getByRole('switch', { name: /musique et bruitages/i })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('demande confirmation avant d’effacer le carnet', async () => {
    const joueur = userEvent.setup();
    monter();
    await joueur.click(screen.getByRole('button', { name: /tout effacer et repartir/i }));
    expect(screen.getByRole('button', { name: /oui, tout effacer/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /non, garder/i })).toBeInTheDocument();
  });
});
