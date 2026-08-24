import { describe, expect, it } from 'vitest';
import {
  DERNIER_SERVICE,
  ETOILES_POUR_LA_NUIT,
  SERVICES,
  evaluer,
  nuitOuverte,
  service,
  serviceOuvert,
  totalEtoiles,
} from './services';
import type { Bilan } from './services';
import { PALIERS } from './paliers';

const bilanNeuf: Bilan = {
  termine: false,
  livrees: 0,
  parfaits: 0,
  faches: 0,
  jetes: 0,
  score: 0,
};

describe('SERVICES', () => {
  it('en compte un par palier, avec le même numéro et le même titre', () => {
    expect(SERVICES).toHaveLength(PALIERS.length);
    SERVICES.forEach((s, i) => {
      expect(s.numero).toBe(PALIERS[i]?.numero);
      expect(s.titre).toBe(PALIERS[i]?.titre);
    });
  });

  it('demande toujours plus de clients qu’au service précédent, ou autant', () => {
    for (let i = 1; i < SERVICES.length; i += 1) {
      expect((SERVICES[i]?.commandes ?? 0)).toBeGreaterThanOrEqual(SERVICES[i - 1]?.commandes ?? 0);
      expect((SERVICES[i]?.parfaits ?? 0)).toBeGreaterThanOrEqual(SERVICES[i - 1]?.parfaits ?? 0);
    }
  });

  it('ne demande jamais plus de parfaits que de clients', () => {
    for (const s of SERVICES) {
      expect(s.parfaits, `service ${s.numero}`).toBeLessThanOrEqual(s.commandes);
    }
  });

  it('reste atteignable : jamais plus de la moitié des clients en parfaits', () => {
    // Au-delà, la deuxième étoile demanderait un sans-faute déguisé, et la
    // troisième — celle qui exige vraiment de ne fâcher personne — n'aurait plus
    // rien à ajouter.
    for (const s of SERVICES) {
      expect(s.parfaits / s.commandes, `service ${s.numero}`).toBeLessThanOrEqual(0.55);
    }
  });

  it('borne le numéro plutôt que de rendre undefined', () => {
    expect(service(0).numero).toBe(1);
    expect(service(999).numero).toBe(DERNIER_SERVICE);
  });
});

describe('evaluer', () => {
  it('n’accorde rien à une journée non terminée, même impeccable', () => {
    const s = service(3);
    const { etoiles } = evaluer(s, {
      ...bilanNeuf,
      termine: false,
      livrees: s.commandes - 1,
      parfaits: s.commandes,
    });
    expect(etoiles).toBe(0);
  });

  it('accorde la première étoile pour être allé au bout', () => {
    const s = service(3);
    const { etoiles } = evaluer(s, { ...bilanNeuf, termine: true, livrees: s.commandes, faches: 2 });
    expect(etoiles).toBe(1);
  });

  it('accorde la deuxième aux parfaits et la troisième au sans-faute', () => {
    const s = service(3);
    const deux = evaluer(s, {
      ...bilanNeuf,
      termine: true,
      livrees: s.commandes,
      parfaits: s.parfaits,
      faches: 1,
    });
    expect(deux.etoiles).toBe(2);

    const trois = evaluer(s, {
      ...bilanNeuf,
      termine: true,
      livrees: s.commandes,
      parfaits: s.parfaits,
      faches: 0,
    });
    expect(trois.etoiles).toBe(3);
  });

  it('rend toujours trois objectifs, dans le même ordre', () => {
    const { objectifs } = evaluer(service(1), bilanNeuf);
    expect(objectifs.map((o) => o.cle)).toEqual(['terminer', 'parfaits', 'personne']);
  });

  it('montre l’avancement de ce qui se compte', () => {
    const s = service(5);
    const { objectifs } = evaluer(s, { ...bilanNeuf, livrees: 4, parfaits: 2 });
    expect(objectifs[0]?.avancement).toEqual({ fait: 4, sur: s.commandes });
    expect(objectifs[1]?.avancement).toEqual({ fait: 2, sur: s.parfaits });
  });

  it('ne montre pas un avancement supérieur au but', () => {
    const s = service(1);
    const { objectifs } = evaluer(s, { ...bilanNeuf, livrees: 999 });
    expect(objectifs[0]?.avancement?.fait).toBe(s.commandes);
  });

  it('accorde la troisième même en ayant jeté des gâteaux : c’est le but de la poubelle', () => {
    const s = service(4);
    const { etoiles } = evaluer(s, {
      ...bilanNeuf,
      termine: true,
      livrees: s.commandes,
      parfaits: s.parfaits,
      faches: 0,
      jetes: 5,
    });
    expect(etoiles).toBe(3);
  });
});

describe('la progression', () => {
  it('ouvre toujours le premier service', () => {
    expect(serviceOuvert(1, {})).toBe(true);
  });

  it('n’ouvre le suivant qu’avec une étoile au précédent', () => {
    expect(serviceOuvert(2, {})).toBe(false);
    expect(serviceOuvert(2, { 1: 1 })).toBe(true);
    expect(serviceOuvert(3, { 1: 3 })).toBe(false);
  });

  it('compte le total des étoiles sur le total possible', () => {
    expect(totalEtoiles({})).toEqual({ obtenues: 0, sur: SERVICES.length * 3 });
    expect(totalEtoiles({ 1: 3, 2: 2 }).obtenues).toBe(5);
  });

  it('ignore une étoile attribuée à un service qui n’existe pas', () => {
    expect(totalEtoiles({ 99: 3 }).obtenues).toBe(0);
  });

  it('ouvre la nuit blanche au seuil, pas avant', () => {
    const juste: Record<number, number> = {};
    for (let n = 1; n <= 4; n += 1) juste[n] = 3;
    expect(totalEtoiles(juste).obtenues).toBe(ETOILES_POUR_LA_NUIT);
    expect(nuitOuverte(juste)).toBe(true);
    expect(nuitOuverte({ 1: 3, 2: 3, 3: 3 })).toBe(false);
  });
});
