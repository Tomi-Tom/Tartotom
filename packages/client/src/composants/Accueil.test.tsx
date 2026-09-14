import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Carnet } from '@tartotom/engine';
import { carnetVide, cloturer, retenirLecon } from '@tartotom/engine';
import { REGLAGES_PAR_DEFAUT } from '../stockage';
import { Accueil } from './Accueil';

/** Un carnet où les trois premiers services ont leurs trois étoiles. */
function carnetAuService4(): Carnet {
  let c = carnetVide();
  for (let n = 1; n <= 3; n += 1) {
    c = cloturer(c, { mode: 'service', score: 900, meilleureSerie: 3, service: { numero: n, etoiles: 3 } });
  }
  return retenirLecon(c, 'repetition');
}

function props(carnet: Carnet) {
  return { carnet, reglages: REGLAGES_PAR_DEFAUT, aller: vi.fn() };
}

describe('l’accueil', () => {
  it('a les trois boutons du dos de la boîte : le service, l’atelier, le carnet', () => {
    render(<Accueil {...props(carnetAuService4())} />);
    expect(screen.getByRole('button', { name: /^Prendre le service/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /L’atelier/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Le carnet/ })).toBeInTheDocument();
  });

  it('écrit l’identifiant de la cartouche, TBP-011', () => {
    render(<Accueil {...props(carnetAuService4())} />);
    expect(screen.getByText('TBP-011')).toBeInTheDocument();
  });

  it('dit où l’on en est sur le bouton principal, et y mène', async () => {
    const p = props(carnetAuService4());
    render(<Accueil {...p} />);
    const bouton = screen.getByRole('button', { name: /Prendre le service 4/ });
    await userEvent.click(bouton);
    expect(p.aller).toHaveBeenCalledWith({ nom: 'service', numero: 4 });
  });

  it('ramène à la cartouche du rack, et pas à la racine de l’arcade', () => {
    render(<Accueil {...props(carnetAuService4())} />);
    expect(screen.getByRole('link', { name: /arcade/i })).toHaveAttribute(
      'href',
      'https://arcade.tombp.fr/#TBP-011',
    );
  });

  it('propose la répétition au premier lancement, et plus après', () => {
    const { unmount } = render(<Accueil {...props(carnetVide())} />);
    expect(screen.getByRole('button', { name: /Apprendre en trente secondes/ })).toBeInTheDocument();
    unmount();
    render(<Accueil {...props(carnetAuService4())} />);
    expect(screen.queryByRole('button', { name: /Apprendre en trente secondes/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Revoir la répétition/ })).toBeInTheDocument();
  });

  it('fait passer par la répétition au tout premier lancement', async () => {
    // Le bouton dit toujours « Prendre le service 1 » — c'est là que le joueur
    // veut aller, et c'est là qu'il ira. La répétition est le chemin, pas une
    // barrière : trente secondes, puis le service. Personne n'a jamais lu les
    // 1 122 mots de l'écran d'aide, et c'est bien pour cela qu'ils sautaient.
    const p = props(carnetVide());
    render(<Accueil {...p} />);
    await userEvent.click(screen.getByRole('button', { name: /Prendre le service 1/ }));
    expect(p.aller).toHaveBeenCalledWith({ nom: 'repetition' });
  });

  it('mène droit au service une fois la répétition faite', async () => {
    const p = props(retenirLecon(carnetVide(), 'repetition'));
    render(<Accueil {...p} />);
    await userEvent.click(screen.getByRole('button', { name: /Prendre le service 1/ }));
    expect(p.aller).toHaveBeenCalledWith({ nom: 'service', numero: 1 });
  });

  it('ne mène plus vers les règles : la répétition les remplace', () => {
    render(<Accueil {...props(carnetVide())} />);
    expect(screen.queryByText(/Comment on joue|Les règles/)).not.toBeInTheDocument();
  });
});
