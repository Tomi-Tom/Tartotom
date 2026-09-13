import { describe, expect, it } from 'vitest';
import { SEUIL_CRU, SEUIL_PALE, ZONE_DOREE, defourner, zoneDuPoste } from '@tartotom/engine';
import type { Piece } from '@tartotom/engine';
import { partieAuPoste } from '../test/fixtures';
import { contexteFactice } from '../test/canvas';
import { dessinerFour } from './four';
import { planifier, zonePeinte } from './plan';

/** Une pièce au four, à cette fraction de la zone. */
function pieceAuFour(fraction: number): Piece {
  const z = zoneDuPoste('four');
  const p = partieAuPoste(1, 4, z.debut + fraction * (z.fin - z.debut));
  return p.chaine.pieces[0] as Piece;
}

function pieceDefournee(): Piece {
  const z = zoneDuPoste('four');
  const p = partieAuPoste(1, 4, z.debut + 0.6 * (z.fin - z.debut));
  return defourner(p.chaine).pieces[0] as Piece;
}

describe('le four', () => {
  it('place les secteurs de l’arc aux seuils exacts du moteur', () => {
    // Sans quoi la jauge et la bande se contrediraient d’un ou deux pixels —
    // et c’est de ce genre de contradiction qu’on accuse ensuite ses doigts.
    const ctx = contexteFactice();
    dessinerFour(ctx.ctx, planifier(1280, 800), pieceAuFour(0.5), false);
    const secteurs = ctx.arcs.filter((a) => a.nom === 'arc:four').map((a) => a.part);
    expect(secteurs[0]).toBeCloseTo(SEUIL_CRU, 5);
    expect(secteurs[1]).toBeCloseTo(SEUIL_PALE, 5);
    expect(secteurs[2]).toBeCloseTo(ZONE_DOREE.fin, 5);
  });

  it('peint la bande sur la zone du four, et pas ailleurs', () => {
    const ctx = contexteFactice();
    const plan = planifier(1280, 800);
    dessinerFour(ctx.ctx, plan, pieceAuFour(0.5), false);
    const bande = ctx.rectangles.find((r) => r.nom === 'bande:four');
    const z = zonePeinte(plan, 'four');
    expect(bande?.x).toBeCloseTo(z.x, 2);
    expect(bande?.largeur).toBeCloseTo(z.largeur, 2);
  });

  it('n’affiche pas d’arc sur un gâteau déjà défourné', () => {
    const ctx = contexteFactice();
    dessinerFour(ctx.ctx, planifier(1280, 800), pieceDefournee(), false);
    expect(ctx.arcs.filter((a) => a.nom === 'arc:four')).toHaveLength(0);
  });

  it('ne fait pas battre la braise en mode calme', () => {
    const a = contexteFactice();
    const b = contexteFactice();
    dessinerFour(a.ctx, planifier(800, 600), undefined, true, 0);
    dessinerFour(b.ctx, planifier(800, 600), undefined, true, 1.3);
    expect(a.rectangles).toEqual(b.rectangles);
  });
});
