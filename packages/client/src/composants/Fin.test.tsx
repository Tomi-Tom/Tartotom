/**
 * Les étoiles de la fin de service.
 *
 * Elles tombent une par une depuis v1, et c'est bon : trois étoiles qui
 * apparaissent d'un bloc se lisent comme une image, trois étoiles qui tombent
 * se comptent. Ce qui manquait, c'est que la **troisième** dise qu'elle est la
 * troisième — le score parfait n'a pas le droit de ressembler à un bon score.
 */
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { Etoiles } from './Fin';

function etoiles() {
  return screen.getAllByText('★');
}

describe('les étoiles de la fin de service', () => {
  it('fait scintiller la troisième, et elle seule', () => {
    render(<Etoiles combien={3} calme />);
    const vues = etoiles();
    expect(vues[2]).toHaveClass('etoile--eclat');
    expect(vues[0]).not.toHaveClass('etoile--eclat');
    expect(vues[1]).not.toHaveClass('etoile--eclat');
  });

  it('ne fait scintiller personne en dessous de trois', () => {
    for (const combien of [0, 1, 2]) {
      const { unmount } = render(<Etoiles combien={combien} calme />);
      for (const e of etoiles()) expect(e).not.toHaveClass('etoile--eclat');
      unmount();
    }
  });

  it('n’allume l’éclat qu’une fois la troisième posée', () => {
    vi.useFakeTimers();
    try {
      render(<Etoiles combien={3} calme={false} />);
      expect(etoiles()[2]).not.toHaveClass('etoile--acquise');
      act(() => void vi.advanceTimersByTime(320 + 340));
      expect(etoiles()[2]).not.toHaveClass('etoile--eclat');
      act(() => void vi.advanceTimersByTime(340));
      expect(etoiles()[2]).toHaveClass('etoile--acquise');
      expect(etoiles()[2]).toHaveClass('etoile--eclat');
    } finally {
      vi.useRealTimers();
    }
  });
});
