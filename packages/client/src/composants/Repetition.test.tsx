/**
 * L'écran de répétition.
 *
 * Ce qu'on tient ici : la consigne est lisible, **une** flèche désigne le bon
 * bouton, un geste faux ne fait pas avancer, et la fin donne les deux sorties.
 * La flèche est un élément du DOM ancré au bouton, jamais un dessin de canvas —
 * sinon elle glisse à côté dès que la mise en page change, et une flèche qui
 * désigne le vide vaut moins que rien.
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ETAPES } from '../repetition';
import { REGLAGES_PAR_DEFAUT } from '../stockage';
import { Repetition } from './Repetition';

function monter(reglages = REGLAGES_PAR_DEFAUT) {
  const aller = vi.fn();
  const surFin = vi.fn();
  render(<Repetition reglages={reglages} aller={aller} surFin={surFin} />);
  return { aller, surFin };
}

/** La flèche, et le bouton qu'elle désigne. */
function designe() {
  return document.querySelector('[data-designe]');
}

describe('l’écran de répétition', () => {
  it('montre la consigne de l’étape en cours, et une seule', () => {
    monter();
    expect(screen.getByText(ETAPES[0]!.consigne)).toBeInTheDocument();
    expect(screen.queryByText(ETAPES[1]!.consigne)).not.toBeInTheDocument();
  });

  it('désigne un bouton, un seul, et le relie à la consigne', () => {
    monter();
    expect(document.querySelectorAll('[data-designe]')).toHaveLength(1);
    const bouton = designe() as HTMLButtonElement;
    expect(bouton).toBeEnabled();
    const consigne = document.getElementById(bouton.getAttribute('aria-describedby') ?? '');
    expect(consigne?.textContent).toBe(ETAPES[0]!.consigne);
  });

  it('avance quand le geste est juste', async () => {
    const joueur = userEvent.setup();
    monter();
    await joueur.click(designe() as HTMLElement);
    expect(screen.getByText(ETAPES[1]!.consigne)).toBeInTheDocument();
  });

  it('ne fait pas avancer sur un geste faux, et redit la consigne', async () => {
    const joueur = userEvent.setup();
    monter();
    // Le premier bouton du poste du moule qui n'est pas celui qu'on désigne.
    const crans = [...document.querySelectorAll('.molette-cran')] as HTMLElement[];
    const mauvais = crans.find((b) => !b.hasAttribute('data-designe'));
    expect(mauvais).toBeTruthy();
    await joueur.click(mauvais as HTMLElement);
    expect(screen.getByText(ETAPES[0]!.consigne)).toBeInTheDocument();
    expect(screen.getByText(/essai 2/i)).toBeInTheDocument();
  });

  it('finit sur « Vous savez jouer » et deux sorties', async () => {
    const joueur = userEvent.setup();
    const { aller } = monter();
    for (let i = 0; i < ETAPES.length - 1; i += 1) {
      await joueur.click(designe() as HTMLElement);
    }
    await joueur.click(screen.getByRole('button', { name: /j’ai compris|passer/i }));
    expect(screen.getByText(/vous savez jouer/i)).toBeInTheDocument();
    const prendre = screen.getByRole('button', { name: /prendre le service 1/i });
    const refaire = screen.getByRole('button', { name: /recommencer la répétition/i });
    expect(prendre).toBeInTheDocument();
    expect(refaire).toBeInTheDocument();
    await joueur.click(prendre);
    expect(aller).toHaveBeenCalledWith({ nom: 'service', numero: 1 });
  });

  it('ne fait pas pulser la flèche en mode calme', () => {
    monter({ ...REGLAGES_PAR_DEFAUT, calme: true });
    expect(document.querySelector('.repetition')).toHaveClass('repetition--calme');
  });
});
