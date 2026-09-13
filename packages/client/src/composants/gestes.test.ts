import { describe, expect, it, vi } from 'vitest';
import { MAISON, carnetVide, jouer } from '@tartotom/engine';
import type { Franchissement, Partie } from '@tartotom/engine';
import { REGLAGES_PAR_DEFAUT } from '../stockage';
import { partieAuPoste } from '../test/fixtures';
import { DUREE_OBTURATEUR, atelierNeuf, obturateurs, prelever, vieillir } from './gestes';

/** Le premier franchissement d'un service : le moule est prélevé. */
function premierFranchissement(): { partie: Partie; f: Franchissement } {
  let p = partieAuPoste(1, 4, 0.1);
  for (let i = 0; i < 60 * 10; i += 1) {
    const r = jouer(p, 1 / 60);
    p = r.partie;
    if (r.franchissements[0]) return { partie: p, f: r.franchissements[0] };
  }
  throw new Error('aucun franchissement en dix secondes');
}

describe('les gestes — le prélèvement', () => {
  it('pousse un effet dans la liste, avec la couleur du verdict', () => {
    const { partie, f } = premierFranchissement();
    const a = atelierNeuf(partie, carnetVide(), REGLAGES_PAR_DEFAUT);
    prelever(a, f);
    expect(a.effets.current).toHaveLength(1);
    expect(a.effets.current[0]?.texte).toBe(f.valeur);
    expect(a.effets.current[0]?.couleur).toBe(f.juste ? MAISON.okSombre : MAISON.alerte);
  });

  it('fait passer un obturateur de 0 à 1 en 220 ms, qui remonte de la pièce', () => {
    const { partie, f } = premierFranchissement();
    const a = atelierNeuf(partie, carnetVide(), REGLAGES_PAR_DEFAUT);
    prelever(a, f);
    expect(obturateurs(a)[f.piece.id]?.progression).toBe(0);
    vieillir(a, DUREE_OBTURATEUR / 2);
    expect(obturateurs(a)[f.piece.id]?.progression).toBeCloseTo(0.5, 5);
    vieillir(a, DUREE_OBTURATEUR / 2);
    expect(obturateurs(a)[f.piece.id]).toBeUndefined();
  });

  it('ne fait rien d’un franchissement sans valeur', () => {
    const { partie, f } = premierFranchissement();
    const a = atelierNeuf(partie, carnetVide(), REGLAGES_PAR_DEFAUT);
    const muet = { ...f, valeur: null };
    prelever(a, muet);
    expect(a.effets.current).toHaveLength(0);
    expect(vi.fn()).not.toHaveBeenCalled();
  });
});
