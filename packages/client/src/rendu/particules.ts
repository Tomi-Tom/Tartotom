/**
 * Le jus.
 *
 * Un jeu d'adresse sans retour visuel se joue à l'aveugle : on appuie, quelque
 * chose change dans un état, et rien à l'écran ne dit que le geste a porté. Ces
 * quelques centaines de points colorés ne changent aucune règle et changent
 * tout le reste — c'est à elles qu'on doit de *sentir* qu'on a versé, défourné,
 * réussi.
 *
 * Le système est volontairement bête : pas de collisions, pas de rebonds, une
 * gravité et une durée de vie. Six sortes suffisent, et chacune est décrite par
 * ce qu'elle imite plutôt que par ses constantes.
 */

export type Sorte = 'farine' | 'vapeur' | 'etincelle' | 'coeur' | 'colere' | 'sucre';

export interface Particule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Secondes vécues, et secondes à vivre. */
  age: number;
  duree: number;
  taille: number;
  couleur: string;
  sorte: Sorte;
  rotation: number;
  vitesseRotation: number;
}

/** Combien de particules on garde au maximum. Au-delà, les plus vieilles partent. */
const PLAFOND = 260;

const GRAVITE: Record<Sorte, number> = {
  farine: 210,
  vapeur: -46,
  etincelle: 300,
  coeur: -60,
  colere: 190,
  sucre: 240,
};

const COULEURS: Record<Sorte, readonly string[]> = {
  farine: ['#fffaf2', '#f3e6d2', '#ffffff'],
  vapeur: ['rgba(255,255,255,0.85)', 'rgba(238,232,222,0.7)'],
  etincelle: ['#f2b544', '#ffe08a', '#fff6d8'],
  coeur: ['#ff5f8d', '#ef8fb4', '#ffd8e6'],
  colere: ['#d9455c', '#b53042'],
  sucre: ['#ff7aa2', '#6ed6b0', '#ffd166', '#8fb8ff'],
};

export class Nuee {
  private particules: Particule[] = [];
  private graine = 1;

  /** Un hasard local, sans état partagé : deux nuées ne se dérangent pas. */
  private hasard(): number {
    this.graine = (Math.imul(this.graine, 1664525) + 1013904223) >>> 0;
    return this.graine / 4294967296;
  }

  private entre(min: number, max: number): number {
    return min + this.hasard() * (max - min);
  }

  get nombre(): number {
    return this.particules.length;
  }

  vider(): void {
    this.particules = [];
  }

  /**
   * Émet une bouffée. `force` module la vitesse initiale : un versement discret
   * et une explosion de perfection partagent le même code.
   */
  emettre(sorte: Sorte, x: number, y: number, combien: number, force = 1): void {
    const teintes = COULEURS[sorte];
    for (let i = 0; i < combien; i += 1) {
      const angle =
        sorte === 'vapeur' || sorte === 'coeur'
          ? -Math.PI / 2 + this.entre(-0.5, 0.5)
          : this.entre(0, Math.PI * 2);
      const vitesse = this.entre(30, 110) * force;
      this.particules.push({
        x: x + this.entre(-4, 4),
        y: y + this.entre(-3, 3),
        vx: Math.cos(angle) * vitesse,
        vy: Math.sin(angle) * vitesse - (sorte === 'farine' ? 40 : 0),
        age: 0,
        duree: this.entre(0.45, 1.15) * (sorte === 'vapeur' ? 1.6 : 1),
        taille: this.entre(1.8, 4.4) * (sorte === 'vapeur' ? 2.4 : 1),
        couleur: teintes[Math.floor(this.hasard() * teintes.length)] as string,
        sorte,
        rotation: this.entre(0, Math.PI * 2),
        vitesseRotation: this.entre(-6, 6),
      });
    }
    if (this.particules.length > PLAFOND) {
      this.particules.splice(0, this.particules.length - PLAFOND);
    }
  }

  avancer(dt: number): void {
    const restantes: Particule[] = [];
    for (const p of this.particules) {
      p.age += dt;
      if (p.age >= p.duree) continue;
      p.vy += GRAVITE[p.sorte] * dt;
      p.vx *= 1 - 1.4 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vitesseRotation * dt;
      restantes.push(p);
    }
    this.particules = restantes;
  }

  dessiner(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.particules) {
      const reste = 1 - p.age / p.duree;
      ctx.globalAlpha = p.sorte === 'vapeur' ? reste * 0.55 : Math.min(1, reste * 1.6);
      ctx.fillStyle = p.couleur;

      if (p.sorte === 'coeur') {
        const t = p.taille * 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + t * 0.9);
        ctx.bezierCurveTo(p.x - t * 1.5, p.y - t * 0.2, p.x - t * 0.5, p.y - t * 1.2, p.x, p.y - t * 0.35);
        ctx.bezierCurveTo(p.x + t * 0.5, p.y - t * 1.2, p.x + t * 1.5, p.y - t * 0.2, p.x, p.y + t * 0.9);
        ctx.fill();
      } else if (p.sorte === 'etincelle') {
        // Une croix plutôt qu'un point : une étincelle ronde se lit comme une
        // miette, et l'on veut qu'elle brille.
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        const t = p.taille * 1.8;
        ctx.fillRect(-t, -t * 0.22, t * 2, t * 0.44);
        ctx.fillRect(-t * 0.22, -t, t * 0.44, t * 2);
        ctx.restore();
      } else if (p.sorte === 'sucre') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillRect(-p.taille, -p.taille * 0.4, p.taille * 2, p.taille * 0.8);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.taille * (p.sorte === 'vapeur' ? 1 + p.age : 1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/**
 * La secousse de l'écran.
 *
 * Deux règles, apprises en la réglant : elle doit être **courte** — au-delà
 * d'un tiers de seconde on a le mal de mer — et elle doit **décroître**, sinon
 * on ne sait pas quand elle finit. Elle se coupe entièrement quand le joueur a
 * demandé moins d'animations.
 */
export class Secousse {
  private reste = 0;
  private force = 0;
  private phase = 0;

  declencher(force: number, duree = 0.28): void {
    this.force = Math.max(this.force, force);
    this.reste = Math.max(this.reste, duree);
  }

  avancer(dt: number): void {
    this.reste = Math.max(0, this.reste - dt);
    this.phase += dt * 42;
    if (this.reste === 0) this.force = 0;
  }

  /** Le décalage à appliquer au contexte, en points CSS. */
  decalage(calme: boolean): { x: number; y: number } {
    if (calme || this.reste <= 0) return { x: 0, y: 0 };
    const amplitude = this.force * this.reste;
    return {
      x: Math.sin(this.phase * 1.7) * amplitude,
      y: Math.cos(this.phase * 2.3) * amplitude * 0.6,
    };
  }

  vider(): void {
    this.reste = 0;
    this.force = 0;
  }
}
