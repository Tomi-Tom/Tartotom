import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Partie } from '@tartotom/engine';
import { ZONE_DOREE, carnetVide, zoneDuPoste } from '@tartotom/engine';
import CSS from '../app.css?raw';
import { REGLAGES_PAR_DEFAUT } from '../stockage';
import { CLE_REPRISE } from '../reprise';
import * as bruit from '../audio/bruitages';
import { partieAu, partieAuPoste, partieAvantEntree, premiereLivraisonFachee } from '../test/fixtures';
import { Nuee, Secousse } from '../rendu/particules';
import { Service } from './Service';

vi.mock('../audio/bruitages', async (importer) => {
  const vrai = await importer<typeof import('../audio/bruitages')>();
  return { ...vrai, clochette: vi.fn(), clac: vi.fn(), porteQuiClaque: vi.fn() };
});

function props(numero: number) {
  return {
    mode: 'service' as const,
    numeroService: numero,
    graine: 4,
    carnet: carnetVide(),
    majCarnet: vi.fn(),
    reglages: { ...REGLAGES_PAR_DEFAUT, son: false },
    majReglages: vi.fn(),
    aller: vi.fn(),
  };
}

/** Une partie en cours, telle que la reprise l'écrit toutes les cinq secondes. */
function instantane(): Partie {
  return partieAu(3, 5, 10);
}

describe('l’écran de service', () => {
  it('monte les trois bandes et rien d’autre', () => {
    render(<Service {...props(1)} />);
    expect(screen.getByRole('banner')).toBeInTheDocument(); // la file
    expect(screen.getByTestId('tapis')).toBeInTheDocument(); // le canvas
    expect(screen.getByTestId('pupitre')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('donne au canvas une alternative textuelle qui dit l’état du tapis', () => {
    // v1 : role null, aria-label null, aucun aria-live, aucun titre. Toute
    // l’information de décision était invisible pour un lecteur d’écran.
    render(<Service {...props(1)} />);
    const canvas = screen.getByRole('img', { name: /tapis/i });
    expect(canvas.tagName).toBe('CANVAS');
  });

  it('porte la voix du tapis dans une zone vivante, et la même sur le canvas', () => {
    render(<Service {...props(1)} depart={partieAuPoste(1, 4, 0.3)} />);
    const statut = screen.getByRole('status');
    expect(statut).toHaveClass('pour-lecteur');
    expect(statut).toHaveAttribute('aria-live', 'polite');
    expect(statut.textContent).toMatch(/sur le tapis\./);
    const canvas = screen.getByRole('img', { name: /tapis/i });
    expect(canvas.getAttribute('aria-label')).toContain(statut.textContent);
  });

  it('agit sur la partie quand on presse un bouton d’action', async () => {
    // L’écran expose sa référence par une prop de test `onEtat`.
    let derniere: Partie | null = null;
    const onEtat = (p: Partie) => {
      derniere = p;
    };
    render(<Service {...props(1)} depart={partieAuPoste(1, 4, 0.3)} onEtat={onEtat} />);
    await userEvent.click(screen.getByRole('button', { name: 'chocolat' }));
    await waitFor(() => {
      expect(derniere?.chaine.pieces[0]?.gateau.couches).toEqual(['chocolat']);
    });
  });

  it('n’ouvre pas la pause sur Échap : Échap ferme, il ne gèle pas', async () => {
    // v1 : un Échap de trop au service 9 a gelé la partie de l’automate
    // pendant 165 secondes.
    render(<Service {...props(1)} />);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Pause' })).not.toBeInTheDocument();
  });

  it('ouvre la pause sur P, et sur le bouton', async () => {
    render(<Service {...props(1)} />);
    await userEvent.keyboard('p');
    expect(screen.getByRole('dialog', { name: 'Pause' })).toBeInTheDocument();
    // Échap ferme ce qui est ouvert, et rien de plus.
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Pause' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByRole('dialog', { name: 'Pause' })).toBeInTheDocument();
  });

  it('met en pause quand l’onglet est caché', () => {
    render(<Service {...props(1)} />);
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    act(() => {
      fireEvent(document, new Event('visibilitychange'));
    });
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    expect(screen.getByRole('dialog', { name: 'Pause' })).toBeInTheDocument();
  });

  it('propose une reprise après un rechargement en pleine partie', () => {
    // P2 de l’audit : F5 = trois minutes perdues sans avertissement.
    window.localStorage.setItem(CLE_REPRISE, JSON.stringify(instantane()));
    render(<Service {...props(3)} />);
    expect(screen.getByRole('button', { name: /Reprendre le service/ })).toBeInTheDocument();
  });

  it('ne propose pas la reprise d’un autre service que celui demandé', () => {
    window.localStorage.setItem(CLE_REPRISE, JSON.stringify(instantane()));
    render(<Service {...props(1)} />);
    expect(screen.queryByRole('button', { name: /Reprendre le service/ })).not.toBeInTheDocument();
  });

  it('fait tinter la clochette une fois par client qui entre', async () => {
    const clochette = vi.mocked(bruit.clochette);
    clochette.mockClear();
    const depart = partieAvantEntree(1, 4);
    const combien = depart.chaine.pieces.length;
    let derniere: Partie = depart;
    render(<Service {...props(1)} depart={depart} onEtat={(p) => (derniere = p)} />);
    await waitFor(() => expect(derniere.chaine.pieces.length).toBe(combien + 1), { timeout: 3000 });
    expect(clochette).toHaveBeenCalledTimes(1);
  });

  it('fait tomber le moule avec un clac et un nuage de farine, une fois par entrée', async () => {
    const clac = vi.mocked(bruit.clac);
    clac.mockClear();
    const emettre = vi.spyOn(Nuee.prototype, 'emettre');
    const depart = partieAvantEntree(1, 4);
    const combien = depart.chaine.pieces.length;
    let derniere: Partie = depart;
    render(<Service {...props(1)} depart={depart} onEtat={(p) => (derniere = p)} />);
    await waitFor(() => expect(derniere.chaine.pieces.length).toBe(combien + 1), { timeout: 3000 });
    expect(clac).toHaveBeenCalledTimes(1);
    expect(emettre.mock.calls.filter((c) => c[0] === 'farine')).toHaveLength(1);
  });

  it('réchauffe l’écran exactement quand un moule non défourné est dans la zone dorée', async () => {
    const z = zoneDuPoste('four');
    const dans = (t: number) => partieAuPoste(1, 4, z.debut + t * (z.fin - z.debut));
    const { unmount } = render(<Service {...props(1)} depart={dans(0.1)} />);
    expect(screen.getByRole('banner').parentElement).not.toHaveClass('service--au-four');
    unmount();
    render(<Service {...props(1)} depart={dans((ZONE_DOREE.debut + ZONE_DOREE.fin) / 2)} />);
    const service = screen.getByRole('banner').parentElement as HTMLElement;
    await waitFor(() => expect(service).toHaveClass('service--au-four'));
    await userEvent.click(screen.getByRole('button', { name: 'Défourner' }));
    await waitFor(() => expect(service).not.toHaveClass('service--au-four'));
    const regle = /\.service--au-four \.tapis\s*\{([^}]*)\}/.exec(CSS);
    expect(regle?.[1]).toMatch(/filter:\s*sepia/);
  });

  it('claque la porte derrière le client fâché, et ne secoue l’écran que d’un pixel', async () => {
    // v1 secouait sept pixels sur un gâteau raté : la secousse forte est
    // réservée à la dernière bougie, celle qui ferme la boutique.
    const porte = vi.mocked(bruit.porteQuiClaque);
    porte.mockClear();
    const declencher = vi.spyOn(Secousse.prototype, 'declencher');
    const { avant, livraison } = premiereLivraisonFachee(1, 4);
    expect(livraison.bulletin.fache).toBe(true);
    let derniere: Partie = avant;
    render(<Service {...props(1)} depart={avant} onEtat={(p) => (derniere = p)} />);
    await waitFor(() => expect(derniere.livrees).toBe(avant.livrees + 1), { timeout: 3000 });
    expect(porte).toHaveBeenCalledTimes(1);
    const amplitudes = declencher.mock.calls.map((c) => c[0]);
    expect(amplitudes).toContain(1);
    expect(amplitudes).not.toContain(7);
    declencher.mockRestore();
  });
});
