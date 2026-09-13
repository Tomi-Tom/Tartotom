import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

describe('le socle de test de rendu', () => {
  it('monte un composant et le retrouve par son texte', () => {
    render(<p>La vitrine est allumée</p>);
    expect(screen.getByText('La vitrine est allumée')).toBeInTheDocument();
  });

  it('fournit matchMedia, ResizeObserver et un contexte de canvas muet', () => {
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
    expect(new ResizeObserver(() => {})).toBeDefined();
    expect(document.createElement('canvas').getContext('2d')).not.toBeNull();
  });
});
