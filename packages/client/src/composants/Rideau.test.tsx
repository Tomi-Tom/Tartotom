/**
 * Le rideau de fer.
 *
 * C'est la transition d'écran de toute la collection : 320 ms à la descente,
 * 320 ms à la remontée, et l'écran ne change qu'entre les deux. Un écran qui
 * change pendant que le rideau descend ferait voir la coupure qu'il est là
 * pour cacher.
 */
import { describe, expect, it, vi } from 'vitest';
import { act, render, renderHook } from '@testing-library/react';
import type { Ecran } from '../ecrans';
import { RIDEAU_MS, Rideau, useRideau } from './Rideau';

const ACCUEIL: Ecran = { nom: 'accueil' };
const SERVICES: Ecran = { nom: 'services' };

describe('le rideau de fer', () => {
  it('est celui du paquet, dure 320 ms, et n’est annoncé à personne', () => {
    // Le geste appartient à la collection : le jeu n'en écrit pas un autre,
    // sans quoi le hub et lui ne se rejoindraient pas au milieu.
    const { container } = render(<Rideau sens="fermeture" />);
    const bande = container.querySelector('.arcade-rideau');
    expect(bande).toBeTruthy();
    expect(bande).toHaveClass('arcade-rideau--fermeture');
    expect(bande).toHaveAttribute('aria-hidden', 'true');
    expect(RIDEAU_MS).toBe(320);
  });

  it('se pose, change l’écran, puis se lève', () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(({ e }) => useRideau(e, false), {
        initialProps: { e: ACCUEIL as Ecran },
      });
      expect(result.current.sens).toBeNull();
      expect(result.current.affiche).toEqual(ACCUEIL);

      rerender({ e: SERVICES });
      expect(result.current.sens).toBe('fermeture');
      expect(result.current.affiche).toEqual(ACCUEIL);

      act(() => void vi.advanceTimersByTime(RIDEAU_MS));
      expect(result.current.sens).toBe('ouverture');
      expect(result.current.affiche).toEqual(SERVICES);

      act(() => void vi.advanceTimersByTime(RIDEAU_MS));
      expect(result.current.sens).toBeNull();
      expect(result.current.affiche).toEqual(SERVICES);
    } finally {
      vi.useRealTimers();
    }
  });

  it('en mode calme, change d’écran sans rideau du tout', () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(({ e }) => useRideau(e, true), {
        initialProps: { e: ACCUEIL as Ecran },
      });
      rerender({ e: SERVICES });
      expect(result.current.sens).toBeNull();
      expect(result.current.affiche).toEqual(SERVICES);
    } finally {
      vi.useRealTimers();
    }
  });

  it('ne bouge pas quand l’adresse est la même', () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(({ e }) => useRideau(e, false), {
        initialProps: { e: ACCUEIL as Ecran },
      });
      rerender({ e: { nom: 'accueil' } as Ecran });
      expect(result.current.sens).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
