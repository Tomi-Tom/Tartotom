import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { noter, nouvellePartie } from '@tartopom/engine';
import type { Gateau, Livraison } from '@tartopom/engine';
import { vue } from '../vue';
import type { VerdictVue } from '../vue';
import { VerdictLivraison } from './VerdictLivraison';

const NATURE: Gateau = { forme: 'rond', couches: ['vanille'], cuisson: 'dore', glacage: 'aucun', decors: [] };

function livraisonDe(commande: Gateau, livre: Gateau): Livraison {
  const c = {
    id: 1,
    criteres: ['forme', 'etages', 'glacage'] as const,
    client: { nom: 'Alix', graine: 7, humeur: 1 },
    gateau: commande,
  };
  const piece = { id: 1, x: 1, passes: ['moule', 'pate', 'four', 'glacage'], defourneA: 0.6, gateau: livre, commande: c };
  return { piece: piece as never, bulletin: noter(c as never, livre) };
}

function verdictDe(commande: Gateau, livre: Gateau, age = 0.3): VerdictVue {
  const p = nouvellePartie('service', 4, { numeroService: 3 });
  const v = vue({ partie: p, vitrine: [], verdict: { livraison: livraisonDe(commande, livre), age }, etroit: false });
  return v.verdict as VerdictVue;
}

const verdictFraise = () => verdictDe({ ...NATURE, glacage: 'fraise' }, NATURE);
const verdictParfait = () => verdictDe({ ...NATURE, glacage: 'fraise' }, { ...NATURE, glacage: 'fraise' });

describe('le verdict de livraison', () => {
  it('montre le commandé et le livré côte à côte', () => {
    render(<VerdictLivraison verdict={verdictFraise()} />);
    expect(screen.getByLabelText('Ce qu’il avait commandé')).toBeInTheDocument();
    expect(screen.getByLabelText('Ce que vous avez livré')).toBeInTheDocument();
  });

  it('écrit la ligne ratée en rouge et en toutes lettres', () => {
    render(<VerdictLivraison verdict={verdictFraise()} />);
    const ratee = screen.getByText('glaçage : sans glaçage, il voulait fraise');
    expect(ratee.closest('li')).toHaveClass('verdict-ligne--fausse');
  });

  it('n’écrit rien d’autre quand tout est juste', () => {
    render(<VerdictLivraison verdict={verdictParfait()} />);
    expect(screen.getByText(/Parfait/)).toBeInTheDocument();
    expect(screen.queryByText(/il voulait/)).not.toBeInTheDocument();
  });

  it('s’annonce à un lecteur d’écran sans voler le focus', () => {
    render(<VerdictLivraison verdict={verdictFraise()} />);
    const boite = screen.getByRole('status');
    expect(boite).toHaveAttribute('aria-live', 'polite');
    expect(document.activeElement).toBe(document.body);
  });

  it('s’efface : à l’âge 1, il n’affiche plus rien', () => {
    const { container } = render(<VerdictLivraison verdict={{ ...verdictFraise(), age: 1 }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
