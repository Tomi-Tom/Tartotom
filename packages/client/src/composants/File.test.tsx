import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import { vue } from '../vue';
import { partieAu, partieAuPoste, premiereLivraisonFachee, vueDe } from '../test/fixtures';
import { File } from './File';

describe('la file', () => {
  it('écrit chaque critère en toutes lettres, pas en glyphes de douze pixels', () => {
    // v1 affichait « ⊗⊗⊗⊗✓○ » : six symboles muets de 12,6 px pour dire que
    // quatre choses étaient ratées. Sept mots valent mieux que sept ronds.
    const v = vueDe(partieAu(10, 33, 6));
    render(<File vue={v} onJeter={() => {}} score={0} vies={3} reste={12} />);
    const cartes = screen.getAllByRole('listitem');
    const lignes = within(cartes[0] as HTMLElement).getAllByRole('term');
    expect(lignes.length).toBeGreaterThanOrEqual(4);
    for (const l of lignes) expect(l.textContent?.trim().length).toBeGreaterThan(2);
  });

  it('nomme le client et porte le fil de sa couleur', () => {
    const v = vueDe(partieAu(1, 21, 5));
    render(<File vue={v} onJeter={() => {}} score={0} vies={3} reste={6} />);
    const carte = screen.getAllByRole('listitem')[0] as HTMLElement;
    expect(within(carte).getByText(v.file[0]!.nom)).toBeInTheDocument();
    expect(carte.style.getPropertyValue('--fil')).toBe(v.file[0]!.couleur);
  });

  it('marque la ligne juste et la ligne fausse par autre chose que la couleur', () => {
    // Le jeu demande déjà de distinguer huit parfums à la teinte ; le verdict
    // d’une ligne ne peut pas être un treizième signal de couleur.
    const p = partieAuPoste(1, 33, 0.2);
    const v = vueDe(p);
    render(<File vue={v} onJeter={() => {}} score={0} vies={3} reste={6} />);
    const marques = screen.getAllByTestId('marque-critere');
    for (const m of marques) expect(['·', '✓', '✕']).toContain(m.textContent);
  });

  it('vide le liseré de patience à mesure que le moule avance', () => {
    const tot = vueDe(partieAu(1, 5, 3));
    const { rerender } = render(<File vue={tot} onJeter={() => {}} score={0} vies={3} reste={6} />);
    const avant = Number(
      (screen.getAllByRole('listitem')[0] as HTMLElement).style.getPropertyValue('--patience'),
    );
    const tard = vueDe(partieAu(1, 5, 18));
    rerender(<File vue={tard} onJeter={() => {}} score={0} vies={3} reste={6} />);
    const apres = Number(
      (screen.getAllByRole('listitem')[0] as HTMLElement).style.getPropertyValue('--patience'),
    );
    expect(apres).toBeLessThan(avant);
  });

  it('affiche le score, les bougies et les clients restants', () => {
    const v = vueDe(partieAu(1, 5, 3));
    render(<File vue={v} onJeter={() => {}} score={1234} vies={2} reste={4} />);
    expect(screen.getByText('1 234')).toBeInTheDocument();
    expect(screen.getByLabelText('2 clients à ne pas fâcher')).toBeInTheDocument();
    expect(screen.getByLabelText('4 clients à servir')).toBeInTheDocument();
  });

  it('n’allume la poubelle que lorsque jeter est une bonne idée', () => {
    const v = vueDe(partieAu(1, 5, 3));
    render(<File vue={{ ...v, aJeter: null }} onJeter={() => {}} score={0} vies={3} reste={6} />);
    expect(screen.getByRole('button', { name: /jeter/i })).toBeDisabled();
  });

  it('nomme le client dont le gâteau partirait, et pas son initiale', () => {
    // v1 affichait « M » quand le bouton devenait utile. Personne ne sait ce
    // qu’est M, et deux Samir simultanés collisionnaient exactement pareil.
    const v = vueDe(partieAu(1, 5, 3));
    const avec = { ...v, aJeter: { pieceId: 1, nom: 'Paloma', compromis: true } };
    render(<File vue={avec} onJeter={() => {}} score={0} vies={3} reste={6} />);
    expect(screen.getByRole('button', { name: /Paloma/ })).toBeEnabled();
  });

  it('fait entrer une carte neuve avec la classe d’entrée, une seule fois', () => {
    const v = vueDe(partieAu(6, 9, 40));
    const moins = { ...v, file: v.file.slice(0, -1) };
    const { rerender } = render(<File vue={moins} onJeter={() => {}} score={0} vies={3} reste={6} />);
    rerender(<File vue={v} onJeter={() => {}} score={0} vies={3} reste={6} />);
    const neuve = screen.getAllByRole('listitem').at(-1);
    expect(neuve).toHaveClass('carte-client--entre');
    expect(screen.getAllByRole('listitem')[0]).not.toHaveClass('carte-client--entre');
    rerender(<File vue={v} onJeter={() => {}} score={0} vies={3} reste={6} />);
    expect(screen.getAllByRole('listitem').at(-1)).not.toHaveClass('carte-client--entre');
  });

  it('ne fait rien bouger en mode calme', () => {
    const v = vueDe(partieAu(6, 9, 40));
    const moins = { ...v, file: v.file.slice(0, -1) };
    const { rerender } = render(<File vue={moins} onJeter={() => {}} score={0} vies={3} reste={6} calme />);
    rerender(<File vue={v} onJeter={() => {}} score={0} vies={3} reste={6} calme />);
    expect(screen.getAllByRole('listitem').at(-1)).not.toHaveClass('carte-client--entre');
  });

  describe('le client fâché part', () => {
    afterEach(() => vi.useRealTimers());

    /** La file juste avant et juste après le départ d'un client fâché. */
    function departFache(calme = false) {
      const { avant, apres, livraison } = premiereLivraisonFachee(1, 4);
      expect(livraison.bulletin.fache).toBe(true);
      const a = vueDe(avant);
      const b = vue({ partie: apres, vitrine: [], verdict: { livraison, age: 0 }, etroit: false });
      const { rerender } = render(<File vue={a} onJeter={() => {}} score={0} vies={3} reste={6} calme={calme} />);
      rerender(<File vue={b} onJeter={() => {}} score={0} vies={2} reste={5} calme={calme} />);
      return { nom: livraison.piece.commande.client.nom, b };
    }

    it('fait sortir sa carte par la porte, cinq cents millisecondes, puis la retire de la liste', () => {
      // v1 : une bougie s'éteignait dans un coin, et la carte disparaissait
      // entre deux images. Personne ne voyait qui était parti, ni pourquoi.
      vi.useFakeTimers();
      const { nom, b } = departFache();
      const carte = screen.getByText(nom).closest('li') as HTMLElement;
      expect(carte).toHaveClass('carte-client--part');
      // Elle est encore à l'écran, mais plus pour un lecteur d'écran : le client est parti.
      expect(carte).toHaveAttribute('aria-hidden', 'true');
      expect(document.querySelectorAll('.carte-client')).toHaveLength(b.file.length + 1);
      act(() => {
        vi.advanceTimersByTime(499);
      });
      expect(screen.getByText(nom).closest('li')).toHaveClass('carte-client--part');
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.queryByText(nom)).not.toBeInTheDocument();
      expect(document.querySelectorAll('.carte-client')).toHaveLength(b.file.length);
    });

    it('la retire sur-le-champ en mode calme', () => {
      const { nom } = departFache(true);
      expect(screen.queryByText(nom)).not.toBeInTheDocument();
    });

    it('ne retient pas la carte d’un client content', () => {
      const { avant, apres, livraison } = premiereLivraisonFachee(1, 4);
      const content = { ...livraison, bulletin: { ...livraison.bulletin, fache: false, etoiles: 3 } };
      const a = vueDe(avant);
      const b = vue({ partie: apres, vitrine: [], verdict: { livraison: content, age: 0 }, etroit: false });
      const { rerender } = render(<File vue={a} onJeter={() => {}} score={0} vies={3} reste={6} />);
      rerender(<File vue={b} onJeter={() => {}} score={0} vies={3} reste={5} />);
      expect(screen.queryByText(livraison.piece.commande.client.nom)).not.toBeInTheDocument();
    });
  });
});
