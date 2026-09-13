import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Carnet } from '@tartotom/engine';
import { carnetVide, cloturer } from '@tartotom/engine';
import CSS from '../app.css?raw';
import { CarteDesServices } from './CarteDesServices';

function carnetAvec(etoiles: Record<number, number>): Carnet {
  let c = carnetVide();
  for (const [n, e] of Object.entries(etoiles)) {
    c = cloturer(c, { mode: 'service', score: 500, meilleureSerie: 2, service: { numero: Number(n), etoiles: e } });
  }
  return c;
}

describe('la carte des services', () => {
  it('met dix vignettes en file, et la nuit blanche au bout', () => {
    render(<CarteDesServices carnet={carnetVide()} aller={vi.fn()} />);
    const file = screen.getByRole('list', { name: /dix services/ });
    const vignettes = within(file).getAllByRole('listitem');
    expect(vignettes).toHaveLength(11);
    expect(within(vignettes[10] as HTMLElement).getByText('La nuit blanche')).toBeInTheDocument();
  });

  it('marque les services fermés par aria-disabled, sans les cacher', () => {
    render(<CarteDesServices carnet={carnetAvec({ 1: 2 })} aller={vi.fn()} />);
    const boutons = screen.getAllByRole('button', { name: /Service|étoile|🔒/ });
    const ouverts = boutons.filter((b) => b.getAttribute('aria-disabled') === 'false');
    const fermes = boutons.filter((b) => b.getAttribute('aria-disabled') === 'true');
    expect(ouverts.length).toBe(2); // les services 1 et 2
    expect(fermes.length).toBe(9); // huit services et la nuit
  });

  it('annonce les étoiles en texte', () => {
    render(<CarteDesServices carnet={carnetAvec({ 1: 2 })} aller={vi.fn()} />);
    expect(screen.getByRole('img', { name: '2 étoiles sur 3' })).toBeInTheDocument();
  });

  it('ne peint jamais une étoile acquise en laiton de meuble sur la crème', () => {
    // P1 de l’audit : 2,06:1 mesuré, alors que palette.test.ts l’affirme sous 3:1.
    render(<CarteDesServices carnet={carnetAvec({ 1: 2 })} aller={vi.fn()} />);
    const etoile = screen.getByRole('img', { name: '2 étoiles sur 3' }).querySelector('.etoile--acquise');
    expect(etoile).not.toBeNull();
    const regle = /\.etoile--acquise\s*\{([^}]*)\}/.exec(CSS);
    expect(regle?.[1]).toMatch(/var\(--laiton-vitrine\)/);
    expect(regle?.[1]).not.toMatch(/var\(--laiton\)/);
  });

  it('défile dans son conteneur, jamais dans le corps de page', () => {
    const regle = /\.trottoir\s*\{([^}]*)\}/.exec(CSS);
    expect(regle?.[1]).toMatch(/overflow-x:\s*auto/);
    const vignette = /\.service-vignette\s*\{([^}]*)\}/.exec(CSS);
    expect(vignette?.[1]).toMatch(/min-height:\s*var\(--cible\)/);
  });

  it('mène au service choisi, et refuse un service fermé', async () => {
    const aller = vi.fn();
    render(<CarteDesServices carnet={carnetAvec({ 1: 3 })} aller={aller} />);
    await userEvent.click(screen.getByRole('button', { name: /Prendre le service 2/ }));
    expect(aller).toHaveBeenCalledWith({ nom: 'service', numero: 2 });
    const bouton3 = screen.getAllByRole('button').find((b) => b.textContent?.includes('🔒'));
    await userEvent.click(bouton3 as HTMLElement);
    expect(screen.getByRole('button', { name: /Prendre le service 3/ })).toBeDisabled();
  });
});
