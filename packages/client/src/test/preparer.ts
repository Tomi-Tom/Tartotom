/**
 * Ce que jsdom ne fournit pas, et dont les écrans ont besoin.
 *
 * Trois manques, tous rencontrés : `matchMedia` (le réglage « mouvement
 * réduit » l'interroge au premier rendu), `ResizeObserver` (les vignettes de
 * gâteau s'y abonnent), et `canvas.getContext` (jsdom rend `null`, ce qui est
 * juste — on rend donc un contexte muet plutôt que d'installer un vrai canvas
 * de 40 Mo : aucun test d'écran n'affirme quoi que ce soit sur des pixels,
 * c'est le rôle des captures Playwright de la partie 8).
 */
import { afterEach, beforeAll, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

beforeAll(() => {
  if (!window.matchMedia) {
    window.matchMedia = ((requete: string) => ({
      matches: false,
      media: requete,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }

  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }

  const muet = new Proxy(
    {},
    {
      get: (_, nom) => {
        if (nom === 'canvas') return { width: 0, height: 0 };
        if (nom === 'measureText') return () => ({ width: 0 });
        if (nom === 'createLinearGradient' || nom === 'createRadialGradient') {
          return () => ({ addColorStop: () => {} });
        }
        return () => undefined;
      },
      set: () => true,
    },
  );
  HTMLCanvasElement.prototype.getContext = (() => muet) as never;

  if (!globalThis.requestAnimationFrame) {
    globalThis.requestAnimationFrame = ((f: FrameRequestCallback) =>
      setTimeout(() => f(0), 16) as unknown as number) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((h: number) =>
      clearTimeout(h)) as typeof cancelAnimationFrame;
  }

  vi.stubGlobal('scrollTo', () => {});
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});
