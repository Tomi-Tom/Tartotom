/**
 * Les étoiles de la fin de service.
 *
 * Elles tombent une par une depuis v1, et c'est bon : trois étoiles qui
 * apparaissent d'un bloc se lisent comme une image, trois étoiles qui tombent
 * se comptent. Ce qui manquait, c'est que la **troisième** dise qu'elle est la
 * troisième — le score parfait n'a pas le droit de ressembler à un bon score.
 */
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import { carnetVide, objectifsDe } from '@tartotom/engine';
import { partieFinie } from '../test/fixtures';
import { Etoiles, Fin } from './Fin';

function monterLaFin(numero = 1, graine = 7) {
  const partie = partieFinie(numero, graine);
  render(
    <Fin
      partie={partie}
      carnet={carnetVide()}
      copies={0}
      suivantOuvert={false}
      calme
      onRejouer={() => {}}
      onQuitter={() => {}}
      aller={() => {}}
    />,
  );
  return partie;
}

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


describe('l’écran de fin de service', () => {
  it('liste les trois objectifs même ratés, avec leur avancement chiffré', () => {
    const partie = monterLaFin();
    const { objectifs } = objectifsDe(partie);
    expect(objectifs.length).toBeGreaterThanOrEqual(3);
    const liste = document.querySelector('.objectifs') as HTMLElement;
    expect(liste).toBeTruthy();
    const lignes = within(liste).getAllByRole('listitem');
    expect(lignes).toHaveLength(objectifs.length);
    // Un objectif raté dit de combien : « — 2 sur 3 ». Sans le chiffre, on ne
    // sait pas si l'on a manqué de peu ou de tout.
    const rates = objectifs.filter((o) => !o.atteint && o.avancement);
    expect(rates.length).toBeGreaterThan(0);
    for (const objectif of rates) {
      const ligne = lignes.find((l) => l.textContent?.includes(objectif.texte));
      expect(ligne, objectif.texte).toBeTruthy();
      expect(ligne?.textContent).toContain(
        `${objectif.avancement?.fait} sur ${objectif.avancement?.sur}`,
      );
    }
  });

  it('donne les quatre chiffres du tableau, chacun sous son étiquette', () => {
    const partie = monterLaFin();
    const tableau = document.querySelector('.tableau');
    expect(tableau).toBeTruthy();
    for (const etiquette of ['points', 'gâteaux livrés', 'parfaits', 'étoiles en moyenne']) {
      expect(within(tableau as HTMLElement).getByText(etiquette)).toBeInTheDocument();
    }
    expect(within(tableau as HTMLElement).getByText(String(partie.livrees))).toBeInTheDocument();
  });

  it('offre les sorties du cadre commun, dans leur ordre imposé', () => {
    monterLaFin();
    // REJOUER · ARCADE · PARTAGER viennent du paquet et gardent le même ordre
    // dans les onze jeux : trois boutons qui changent de place obligent à lire
    // au lieu de viser. Les sorties propres à Tartotom viennent après.
    const actions = document.querySelector('.arcade-fin-actions') as HTMLElement;
    expect(actions).toBeTruthy();
    const libelles = [...actions.children].map((e) => e.textContent?.trim());
    expect(libelles.slice(0, 3)).toEqual(['REJOUER', 'ARCADE', 'PARTAGER']);
    expect(libelles).toContain('LES SERVICES');
    expect(libelles).toContain('L’ACCUEIL');
    expect(within(actions).getByRole('link', { name: /arcade/i })).toHaveAttribute(
      'href',
      'https://arcade.tombp.fr/#TBP-011',
    );
  });

  it('porte l’identifiant de la cartouche, pour qu’on sache de quel jeu on parle', () => {
    monterLaFin();
    expect(screen.getByText('TBP-011')).toBeInTheDocument();
  });

  it('annonce les étoiles en toutes lettres, et pas seulement en glyphes', () => {
    const partie = monterLaFin();
    const { etoiles } = objectifsDe(partie);
    expect(
      screen.getByLabelText(`${etoiles} étoile${etoiles > 1 ? 's' : ''} sur 3`),
    ).toBeInTheDocument();
  });
});
