/**
 * Un contexte de canvas factice, qui enregistre au lieu de peindre.
 *
 * C'est le seul moyen de tester un rendu canvas sans comparer des pixels, et
 * c'est exactement le trou que l'audit a nommé : « `rendu/scene.ts` — 1 326
 * lignes, zéro test ». Le code de dessin **nomme** ce qu'il peint juste avant
 * de le peindre (`ctx.__nom = 'zone:four'`), et le contexte range chaque
 * rectangle, texte, trait et arc sous ce nom. Les gâteaux, les anneaux et les
 * couches se déclarent de même (`__gateau`, `__anneau`, `__couche`).
 *
 * Sur un vrai contexte, ces affectations sont des propriétés inertes : elles ne
 * coûtent rien et ne changent rien au dessin.
 *
 * **Ce contexte refuse ce qu'un vrai contexte refuse.** Il a longtemps été
 * permissif — toute méthode inconnue rendait `undefined` sans regarder ses
 * arguments — et c'est ce qui a laissé passer deux fois le même défaut : un
 * rayon négatif, né d'un canvas replié à 1×1 le temps d'une image, qui atteint
 * `arcTo` ou `ellipse`. Le vrai contexte **lève**, l'exception part d'une
 * callback de `requestAnimationFrame`, et la boucle d'images meurt avec elle.
 * Deux cent trente-six tests de client dessinaient sans jamais pouvoir le voir.
 */

export interface Rectangle {
  nom: string;
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

export interface Texte {
  nom: string;
  texte: string;
  x: number;
  y: number;
}

export interface Trait {
  nom: string;
  couleur: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Arc {
  nom: string;
  /** La fraction que ce secteur ferme, déclarée par le code (`__part`). */
  part: number;
  x: number;
  y: number;
  rayon: number;
}

export interface Point {
  nom: string;
  x: number;
  y: number;
}

export interface ContexteFactice {
  ctx: CanvasRenderingContext2D;
  rectangles: Rectangle[];
  textes: Texte[];
  traits: Trait[];
  arcs: Arc[];
  gateaux: Point[];
  anneaux: Point[];
  couches: string[];
}

/** Ce que les modules de rendu écrivent sur le contexte pour se faire entendre. */
export interface Marques {
  __nom?: string;
  __part?: number;
  __gateau?: { x: number; y: number };
  __anneau?: { x: number; y: number };
  __couche?: string;
}

export function contexteFactice(): ContexteFactice {
  const rectangles: Rectangle[] = [];
  const textes: Texte[] = [];
  const traits: Trait[] = [];
  const arcs: Arc[] = [];
  const gateaux: Point[] = [];
  const anneaux: Point[] = [];
  const couches: string[] = [];

  const etat: Record<string, unknown> = {
    __nom: '',
    __part: 0,
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '10px sans-serif',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    canvas: { width: 0, height: 0 },
  };
  let chemin: { x: number; y: number }[] = [];
  const nom = () => String(etat.__nom ?? '');

  /*
   * Les rayons, et le rang de l'argument qui les porte.
   *
   * Un vrai `CanvasRenderingContext2D` lève `IndexSizeError` sur un rayon
   * négatif passé à `arc`, `arcTo` ou `ellipse`, et `RangeError` sur
   * `roundRect`. Le faux en fait autant, avec la même phrase : une assertion
   * qui ressemble à l'erreur du navigateur se reconnaît du premier coup d'œil.
   */
  const RAYONS: Record<string, readonly number[]> = {
    arc: [2],
    arcTo: [4],
    ellipse: [2, 3],
  };

  function verifierLesRayons(methode: string, args: readonly unknown[]): void {
    for (const rang of RAYONS[methode] ?? []) {
      const r = args[rang];
      if (typeof r === 'number' && (r < 0 || Number.isNaN(r))) {
        throw new Error(
          `Failed to execute '${methode}' on 'CanvasRenderingContext2D': ` +
            `The radius provided (${r}) is negative.`,
        );
      }
    }
  }

  const methodes: Record<string, (...args: number[]) => unknown> = {
    fillRect: (x, y, l, h) => rectangles.push({ nom: nom(), x: x!, y: y!, largeur: l!, hauteur: h! }),
    strokeRect: (x, y, l, h) => rectangles.push({ nom: nom(), x: x!, y: y!, largeur: l!, hauteur: h! }),
    beginPath: () => {
      chemin = [];
    },
    moveTo: (x, y) => chemin.push({ x: x!, y: y! }),
    lineTo: (x, y) => chemin.push({ x: x!, y: y! }),
    arc: (x, y, r) => arcs.push({ nom: nom(), part: Number(etat.__part ?? 0), x: x!, y: y!, rayon: r! }),
    stroke: () => {
      const a = chemin[0];
      const b = chemin[chemin.length - 1];
      if (a && b && chemin.length >= 2) {
        traits.push({ nom: nom(), couleur: String(etat.strokeStyle), x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      }
    },
    measureText: () => ({ width: 0 }),
    createLinearGradient: () => ({ addColorStop: () => undefined }),
    createRadialGradient: () => ({ addColorStop: () => undefined }),
    getLineDash: () => [],
  };

  const ctx = new Proxy(etat, {
    get: (cible, cle) => {
      if (typeof cle !== 'string') return undefined;
      if (cle === 'fillText' || cle === 'strokeText') {
        return (texte: string, x: number, y: number) => textes.push({ nom: nom(), texte, x, y });
      }
      if (cle in methodes) {
        const m = methodes[cle]!;
        return (...args: number[]) => {
          verifierLesRayons(cle, args);
          return m(...args);
        };
      }
      if (cle in cible) return cible[cle];
      // Les méthodes qu'on n'enregistre pas ne peignent rien ici, mais elles
      // valident quand même leurs rayons : c'est tout ce qu'on leur demande.
      return (...args: unknown[]) => {
        verifierLesRayons(cle, args);
        return undefined;
      };
    },
    set: (cible, cle, valeur) => {
      if (cle === '__gateau') gateaux.push({ nom: nom(), ...(valeur as { x: number; y: number }) });
      else if (cle === '__anneau') anneaux.push({ nom: nom(), ...(valeur as { x: number; y: number }) });
      else if (cle === '__couche') couches.push(String(valeur));
      else if (typeof cle === 'string') cible[cle] = valeur;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

  return { ctx, rectangles, textes, traits, arcs, gateaux, anneaux, couches };
}
