import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CSS from '../app.css?raw';
import { partieAu, partieAuPoste, regler, vueDe } from '../test/fixtures';
import { Pupitre } from './Pupitre';

const RIEN = {
  reglerMoule: () => {},
  reglerGlacage: () => {},
  verser: () => {},
  defourner: () => {},
  decorer: () => {},
};

describe('le pupitre', () => {
  it('montre un groupe par poste ouvert, dans l’ordre du tapis', () => {
    render(<Pupitre vue={vueDe(partieAu(10, 4, 1))} actions={RIEN} />);
    const groupes = screen.getAllByRole('group');
    expect(groupes.map((g) => g.getAttribute('aria-label'))).toEqual([
      'Moule',
      'Pâte',
      'Four',
      'Glaçage',
      'Décor',
    ]);
  });

  it('grise les boutons d’action quand aucun moule n’est sous la main', () => {
    render(<Pupitre vue={vueDe(partieAu(1, 4, 0.2))} actions={RIEN} />);
    expect(screen.getByRole('button', { name: /Défourner|four est vide/i })).toBeDisabled();
  });

  it('allume les boutons de pâte au moment exact où un moule entre dans la zone', () => {
    // C’est la faute qui avait rendu v1 injouable avec un moteur parfait :
    // la signature de re-rendu ne contenait pas ce que l’écran affiche.
    // Ici il n’y a plus de signature à tenir — la vue est recalculée, et le
    // test regarde le bouton.
    render(<Pupitre vue={vueDe(partieAuPoste(1, 4, 0.25))} actions={RIEN} />);
    expect(screen.getByRole('button', { name: 'vanille' })).toBeEnabled();
  });

  it('porte l’échéance en secondes sur le groupe, pas dans un coin de l’écran', () => {
    const v = vueDe(partieAuPoste(1, 4, 0.3));
    render(<Pupitre vue={v} actions={RIEN} />);
    const groupe = screen.getByRole('group', { name: 'Pâte' });
    expect(groupe.style.getPropertyValue('--echeance')).not.toBe('');
    expect(groupe).toHaveTextContent(/2[,.]\d ?s/);
  });

  it('marque le groupe urgent quand il reste moins d’une seconde et demie', () => {
    const v = vueDe(partieAuPoste(1, 4, 0.375));
    render(<Pupitre vue={v} actions={RIEN} />);
    expect(screen.getByRole('group', { name: 'Pâte' })).toHaveClass('groupe--urgent');
  });

  it('affiche le remède et non le reproche sur une molette fautive', () => {
    const v = vueDe(partieAu(1, 4, 1));
    const avec = {
      ...v,
      pupitre: v.pupitre.map((g) =>
        g.poste === 'moule' ? { ...g, remede: { affiche: 'rond', voulu: 'cœur' } } : g,
      ),
    };
    render(<Pupitre vue={avec} actions={RIEN} />);
    const groupe = screen.getByRole('group', { name: 'Moule' });
    expect(groupe).toHaveTextContent('rond');
    expect(groupe).toHaveTextContent('cœur');
    expect(groupe.querySelector('s')).toHaveTextContent('rond');
  });

  it('appelle l’action du bouton pressé, une seule fois', async () => {
    const verser = vi.fn();
    render(<Pupitre vue={vueDe(partieAuPoste(1, 4, 0.3))} actions={{ ...RIEN, verser }} />);
    await userEvent.click(screen.getByRole('button', { name: 'chocolat' }));
    expect(verser).toHaveBeenCalledTimes(1);
    expect(verser).toHaveBeenCalledWith('chocolat');
  });

  it('marque la valeur que la molette porte, par aria-pressed et pas par la couleur', () => {
    render(<Pupitre vue={vueDe(partieAu(1, 4, 1))} actions={RIEN} />);
    const boutons = screen.getAllByRole('button', { pressed: true });
    expect(boutons).toHaveLength(1);
  });

  it('ne montre qu’un groupe et une rangée d’onglets en mode étroit', () => {
    render(<Pupitre vue={vueDe(partieAuPoste(10, 4, 0.3), true)} actions={RIEN} />);
    expect(screen.getAllByRole('group')).toHaveLength(1);
    expect(screen.getAllByRole('tab')).toHaveLength(5);
  });

  it('laisse forcer un autre groupe par son onglet : la machine conseille, elle n’impose pas', async () => {
    const Sous = () => {
      const v = vueDe(partieAuPoste(10, 4, 0.3), true);
      return <Pupitre vue={v} actions={RIEN} />;
    };
    render(<Sous />);
    await userEvent.click(screen.getByRole('tab', { name: /Glaçage/ }));
    expect(screen.getByRole('group', { name: 'Glaçage' })).toBeInTheDocument();
  });

  it('tourne la couronne d’un cran exactement quand la valeur change', () => {
    // « Une molette qui ne tourne pas n’est pas une molette, c’est une liste. »
    const p = partieAu(1, 4, 1);
    const { rerender } = render(<Pupitre vue={vueDe(p)} actions={RIEN} />);
    const molette = () =>
      screen.getByRole('group', { name: 'Moule' }).querySelector('.molette') as HTMLElement;
    const avant = Number(molette().style.getPropertyValue('--cran'));
    expect(avant).toBe(p.chaine.palier.formes.indexOf(p.chaine.reglages.moule));
    const suivante = p.chaine.palier.formes[1]!;
    rerender(<Pupitre vue={vueDe({ ...p, chaine: regler(p.chaine, 'moule', suivante) })} actions={RIEN} />);
    expect(Number(molette().style.getPropertyValue('--cran')) - avant).toBe(1);
  });

  it('déclare le ressort de la couronne, et le coupe en mode calme', () => {
    const couronne = /\.molette::before\s*\{([^}]*)\}/.exec(CSS);
    expect(couronne?.[1]).toMatch(/transform:\s*rotate\(calc\(var\(--cran\) \* 18deg\)\)/);
    expect(couronne?.[1]).toMatch(/transition:\s*transform var\(--ressort\)/);
    const calme = /\.pupitre-service--calme \.molette::before\s*\{([^}]*)\}/.exec(CSS);
    expect(calme?.[1]).toMatch(/transition:\s*none/);
    render(<Pupitre vue={vueDe(partieAu(1, 4, 1))} actions={RIEN} calme />);
    expect(screen.getByTestId('pupitre')).toHaveClass('pupitre-service--calme');
  });

  it('rend chaque bouton adressable par son poste et sa clé', () => {
    // C'est par ce couple que l'automate de la tâche 8.2 retrouve dans le DOM
    // le bouton que la stratégie du moteur désigne. Viser au libellé ferait
    // dépendre la mesure d'un mot que la maquette peut changer demain.
    const vue = vueDe(partieAu(10, 4, 1));
    render(<Pupitre vue={vue} actions={RIEN} />);
    for (const groupe of vue.pupitre) {
      const section = document.querySelector(`[data-poste="${groupe.poste}"]`);
      expect(section, groupe.poste).not.toBeNull();
      for (const bouton of groupe.boutons) {
        expect(
          section?.querySelector(`button[data-cle="${bouton.cle}"]`),
          `${groupe.poste}/${bouton.cle}`,
        ).not.toBeNull();
      }
    }
  });
});
