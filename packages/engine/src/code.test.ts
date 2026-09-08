import { describe, expect, it } from 'vitest';
import { semer } from './alea';
import { BITS_DISPONIBLES, CHAMPS, coder, codeValide, decoder, depaqueter, empaqueter } from './code';
import { canoniser, memeGateau } from './gateau';
import type { Gateau } from './gateau';
import { PALIERS } from './paliers';
import { tirerGateau } from './commande';
import { RECETTES } from './recettes';

const exemple: Gateau = {
  forme: 'trefle',
  couches: ['myrtille', 'citron', 'pistache'],
  cuisson: 'pale',
  glacage: 'chocolat',
  decors: ['vermicelles', 'bougie'],
};

describe('CHAMPS', () => {
  it('tient dans les trente-cinq bits que sept signes en base 32 portent', () => {
    const utilises = CHAMPS.reduce((somme, c) => somme + c.bits, 0);
    expect(utilises).toBeLessThanOrEqual(BITS_DISPONIBLES);
  });

  it('garde sept bits de marge : la place que les deux postes supprimés rendent', () => {
    // v1 en avait deux, et le README avertissait que le jour où ils
    // manqueraient il faudrait un huitième signe, pas un rognage. La garniture
    // et la finition en rendent cinq. Ce test échoue avant qu’on ne rogne.
    const utilises = CHAMPS.reduce((somme, c) => somme + c.bits, 0);
    expect(BITS_DISPONIBLES - utilises).toBe(7);
  });

  it('donne à chaque champ assez de bits pour son catalogue', () => {
    for (const champ of CHAMPS) {
      expect(2 ** champ.bits, champ.nom).toBeGreaterThanOrEqual(champ.valeurs);
    }
  });

  it('ne décrit plus ni garniture ni finition', () => {
    const noms = CHAMPS.map((c) => c.nom);
    expect(noms).not.toContain('garniture');
    expect(noms).not.toContain('finition');
  });
});

describe('empaqueter / depaqueter', () => {
  it('rend un entier non signé qui tient dans les signes disponibles', () => {
    const n = empaqueter(exemple);
    expect(Number.isInteger(n)).toBe(true);
    expect(n).toBeGreaterThanOrEqual(0);
    expect(n).toBeLessThan(2 ** BITS_DISPONIBLES);
  });

  it('fait l’aller-retour sans rien perdre', () => {
    expect(depaqueter(empaqueter(exemple))).toEqual(canoniser(exemple));
  });

  it('fait l’aller-retour sur mille gâteaux tirés au hasard', () => {
    const alea = semer(2026);
    const dernier = PALIERS[PALIERS.length - 1];
    if (!dernier) throw new Error('aucun palier');
    for (let i = 0; i < 1000; i += 1) {
      const g = tirerGateau(alea, dernier);
      expect(memeGateau(depaqueter(empaqueter(g)), g)).toBe(true);
    }
  });
});

describe('coder / decoder', () => {
  it('rend huit signes présentés en deux groupes', () => {
    const code = coder(exemple);
    expect(code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/);
  });

  it('se relit', () => {
    expect(decoder(coder(exemple))).toEqual(canoniser(exemple));
  });

  it('relit les douze recettes de la maison', () => {
    for (const recette of RECETTES) {
      expect(decoder(coder(recette.gateau)), recette.nom).toEqual(recette.gateau);
    }
  });

  it('pardonne les minuscules, les espaces et les tirets en trop', () => {
    const code = coder(exemple);
    const abime = ` ${code.toLowerCase().replace('-', ' -- ')} `;
    expect(decoder(abime)).toEqual(canoniser(exemple));
  });

  it('pardonne les I, L et O recopiés à la place des 1 et des 0', () => {
    const code = coder(exemple).replace(/-/g, '');
    const brouille = code.replace(/1/g, 'I').replace(/0/g, 'O');
    expect(decoder(brouille)).toEqual(canoniser(exemple));
  });

  it('refuse un code d’une longueur impossible', () => {
    expect(decoder('ABC')).toBeNull();
    expect(decoder('ABCDEFGHIJKL')).toBeNull();
    expect(decoder('')).toBeNull();
  });

  it('attrape un signe de travers grâce à la somme de contrôle', () => {
    const code = coder(exemple).replace(/-/g, '');
    let attrapes = 0;
    let essais = 0;
    for (let i = 0; i < 7; i += 1) {
      for (const remplacant of ['2', '7', 'K', 'Z']) {
        if (code[i] === remplacant) continue;
        essais += 1;
        const faux = code.slice(0, i) + remplacant + code.slice(i + 1);
        if (decoder(faux) === null) attrapes += 1;
      }
    }
    // Une somme sur trente-deux valeurs laisse passer une faute sur trente-deux ;
    // on demande qu'elle en attrape l'écrasante majorité, pas la totalité.
    expect(attrapes / essais).toBeGreaterThan(0.9);
  });

  it('attrape une inversion de deux signes voisins', () => {
    const code = coder(exemple).replace(/-/g, '');
    let attrapes = 0;
    let essais = 0;
    for (let i = 0; i < 6; i += 1) {
      if (code[i] === code[i + 1]) continue;
      essais += 1;
      const permute = code.slice(0, i) + code[i + 1] + code[i] + code.slice(i + 2);
      if (decoder(permute) === null) attrapes += 1;
    }
    expect(attrapes).toBe(essais);
  });

  it('dit si un code est lisible sans le décoder deux fois', () => {
    expect(codeValide(coder(exemple))).toBe(true);
    expect(codeValide('ZZZZ-ZZZZ')).toBe(false);
  });

  it('ne rend jamais deux codes identiques pour deux gâteaux différents', () => {
    const alea = semer(7);
    const dernier = PALIERS[PALIERS.length - 1];
    if (!dernier) throw new Error('aucun palier');
    const vus = new Map<string, Gateau>();
    for (let i = 0; i < 2000; i += 1) {
      const g = canoniser(tirerGateau(alea, dernier));
      const code = coder(g);
      const deja = vus.get(code);
      if (deja) expect(memeGateau(deja, g)).toBe(true);
      else vus.set(code, g);
    }
  });
});
