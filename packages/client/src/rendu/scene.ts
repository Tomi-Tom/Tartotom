/**
 * L'atelier, peint image par image.
 *
 * Un choix commande tout le reste : **le four n'a pas de jauge.** La zone de
 * cuisson est peinte sur le tapis lui-même, en dégradé du pâle au doré puis au
 * brûlé, et le gâteau la traverse sous les yeux du joueur. On regarde donc
 * l'endroit où il se passe quelque chose, et non un cadran posé ailleurs à
 * l'écran — ce qui est la seule façon de tenir en même temps le four, la pâte
 * et les décors quand trois moules avancent.
 *
 * Le reste suit la même règle : ce qui sert à décider est peint sur le tapis,
 * à l'endroit dont il parle. Ce qui se consulte est en dessous, en HTML, dans
 * les pupitres.
 */

import type {
  Case,
  Chaine,
  Critere,
  Decor,
  EtatCritere,
  Gateau,
  Livraison,
  Parfum,
  Piece,
  Reglages,
} from '@tartopom/engine';
import {
  GARNITURE_TEINTES,
  CUISSON_BANDE,
  MAISON,
  REPERES,
  SEUIL_CRU,
  SEUIL_PALE,
  SEUIL_POUBELLE,
  ZONE_DOREE,
  avancementDansLaZone,
  bilanPartiel,
  carteVisible,
  contour,
  couleurGlacage,
  dansLaZone,
  desaccords,
  melanger,
  nomFinition,
  nomForme,
  nomGarniture,
  nomParfum,
  nuancer,
  repartie,
  repereDe,
} from '@tartopom/engine';
import { cibleDuPoste } from '../conseil';
import { MATIERE_DECOR, dessinerGateau } from './gateau';
import type { Nuee, Secousse } from './particules';
import { POLICE_TEXTE, POLICE_TITRE, ecrireEspace, largeurEspacee } from './polices';
import { dessinerVisage, humeurDeLaNote } from './visage';

export interface Effet {
  /** Où l'effet apparaît, en fraction de tapis. */
  x: number;
  texte: string;
  couleur: string;
  /** Secondes écoulées depuis l'apparition. */
  age: number;
  duree: number;
  /** Un gros effet monte plus haut et plus lentement. */
  gros: boolean;
}

export interface EtatVitrine {
  livraison: Livraison;
  age: number;
}

export interface Scene {
  chaine: Chaine;
  effets: Effet[];
  vitrine: EtatVitrine | null;
  /** Le poste que le joueur regarde, mis en avant sur le tapis. */
  posteActif: string | null;
  /** Secondes depuis le début, pour animer le tapis et les vapeurs. */
  temps: number;
  calme: boolean;
  nuee: Nuee;
  secousse: Secousse;
  /** Écrire le signe des parfums sur les gâteaux. */
  motifs: boolean;
  /** L'identifiant du moule que la poubelle prendrait, souligné sur le tapis. */
  aJeter: number | null;
  /** Le poste que le didacticiel désigne, entouré tant que la bulle est là. */
  posteMontre: string | null;
  /**
   * Vrai tant qu'une bulle de didacticiel occupe le haut de la vitrine.
   *
   * La bulle est une surcouche : posée en bas, elle recouvrait exactement la
   * rangée des plaques, c'est-à-dire les étiquettes des postes dont elle parle.
   * En haut, elle ne peut recouvrir que l'échéancier — alors on ne le peint pas.
   * Aux services où le didacticiel parle, il n'y a de toute façon qu'un moule à
   * la fois, et savoir ce qui arrive n'a encore aucune conséquence.
   */
  leconOuverte: boolean;
}

export interface Boite {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

interface Plan {
  L: number;
  H: number;
  marge: number;
  /** Le haut de la surface du tapis. */
  tapisY: number;
  tapisH: number;
  /** Hauteur allouée au gâteau posé sur le tapis. */
  gateauH: number;
  /** La bande des cartes de commande, calée juste au-dessus des gâteaux. */
  carteY: number;
  carteH: number;
  carteL: number;
  plaqueY: number;
  plaqueH: number;
}

/**
 * La composition se construit **par le bas**.
 *
 * Le tapis est le seul élément dont la position ne se discute pas : il est au
 * bas de la scène, au-dessus des plaques. Tout le reste s'empile en remontant —
 * le gâteau posé dessus, puis sa carte juste au-dessus de lui. Ce qui reste de
 * place finit en haut, en mur ; c'est là qu'on peut poser la file d'attente
 * sans rien bousculer.
 *
 * La carte est bornée par sa propre largeur et non par la place disponible :
 * sur un écran haut et étroit, la laisser prendre tout ce qui traîne donnait
 * un rectangle de trois cents pixels avec un gâteau de trente au milieu.
 */
function planifier(L: number, H: number): Plan {
  const marge = Math.max(10, L * 0.035);
  const plaqueH = Math.max(30, Math.min(42, H * 0.1));
  const tapisH = Math.max(13, Math.min(30, H * 0.075));
  const basDuTapis = H - plaqueH - tapisH - Math.max(5, H * 0.02);

  const carteL = Math.max(58, Math.min(180, (L - marge * 2) / 3.25));
  const gateauH = Math.max(56, Math.min(H * 0.3, basDuTapis * 0.46));

  /*
   * Sur un écran haut, tout collé en bas laisse un mur vide.
   *
   * Mesuré sur une tablette de 1180 : la file en haut, puis **cinq cent
   * cinquante pixels de dégradé**, puis la carte, le gâteau et le tapis tassés
   * dans le dernier tiers. La scène ne paraissait pas aérée, elle paraissait
   * cassée.
   *
   * L'apparatus n'a pas besoin de toute la hauteur : il en a besoin d'une, et
   * elle se calcule. Le surplus se partage donc en deux — moitié en mur, moitié
   * en devanture de comptoir sous les plaques. On obtient une boutique (un mur,
   * une vitrine, un comptoir) au lieu d'une étagère posée au fond d'un vide.
   */
  const FILE = 82;
  const utile = FILE + Math.max(74, carteL * 0.95 + LIGNE_H + CASES_H) + 10 + gateauH;
  const surplus = Math.max(0, basDuTapis - utile);
  const tapisY = basDuTapis - surplus * 0.34;
  // La carte a cessé d'être un portrait pour devenir une fiche : elle emporte
  // deux bandes de plus, et rend en échange le droit de s'étirer. Le plafond
  // suit sa propre largeur et non la place restante — sur un écran haut et
  // étroit, la laisser prendre tout ce qui traîne donnait un rectangle de trois
  // cents pixels avec un gâteau de trente au milieu.
  const carteH = Math.max(
    74,
    Math.min(carteL * 0.95 + LIGNE_H + CASES_H, tapisY - gateauH - 18),
  );
  // Dix pixels entre la carte et le sommet du gâteau : c'est là que passe l'arc
  // du four, et il empiétait sur la carte à six.
  const carteY = Math.max(8, tapisY - gateauH - carteH - 10);

  return {
    L,
    H,
    marge,
    tapisY,
    tapisH,
    gateauH,
    carteY,
    carteH,
    carteL,
    plaqueY: tapisY + tapisH + Math.max(3, H * 0.012),
    plaqueH,
  };
}

function xDe(plan: Plan, t: number): number {
  return plan.marge + t * (plan.L - plan.marge * 2);
}

/** La même position, ramenée dans l'écran pour qu'un élément large ne soit pas rogné. */
function xBorne(plan: Plan, t: number, largeur: number): number {
  return Math.max(largeur / 2 + 2, Math.min(plan.L - largeur / 2 - 2, xDe(plan, t)));
}

function cheminArrondi(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  l: number,
  h: number,
  r: number,
): void {
  const rayon = Math.min(r, l / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rayon, y);
  ctx.arcTo(x + l, y, x + l, y + h, rayon);
  ctx.arcTo(x + l, y + h, x, y + h, rayon);
  ctx.arcTo(x, y + h, x, y, rayon);
  ctx.arcTo(x, y, x + l, y, rayon);
  ctx.closePath();
}

/** Le mur, le carrelage et le plan de travail. */
function dessinerDecor(ctx: CanvasRenderingContext2D, plan: Plan): void {
  const { L, H } = plan;
  // La lampe est **sous l'étagère**, et non au-dessus des têtes de gâteaux.
  //
  // C'était l'inverse, et c'était double faute. Physiquement, une vitrine
  // s'éclaire par le bas de sa tablette. Et en pratique, cela mettait le plus
  // clair du fond exactement à la hauteur du dessus des gâteaux — là où passent
  // la vanille et le citron. Le tapis d'acier, lui, se détachait sur la partie
  // sombre, alors qu'il n'a rien à dire.
  //
  // Retourné, chaque zone tombe sur son complément : le moule gris sur le clair,
  // les glaçages clairs sur le sombre. La lisibilité, elle, ne dépend de rien de
  // tout cela : elle est portée par le trait d'encre du gâteau, qui tient sur
  // n'importe quel fond.
  const fond = ctx.createLinearGradient(0, 0, 0, H);
  fond.addColorStop(0, MAISON.meubleClair);
  fond.addColorStop(0.42, MAISON.vitrineSombre);
  fond.addColorStop(0.78, MAISON.vitrine);
  fond.addColorStop(1, MAISON.vitrineVive);
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, L, H);

  // La devanture du comptoir, sous les plaques : elle occupe le surplus quand
  // l'écran est plus haut que l'apparatus, et elle est du meuble — c'est le
  // bois qu'on voit sous une vitrine, et cela ferme la composition par le bas.
  const front = plan.plaqueY + plan.plaqueH + Math.max(4, H * 0.012);
  if (front < H - 4) {
    ctx.fillStyle = MAISON.meuble;
    ctx.fillRect(0, front, L, H - front);
    ctx.fillStyle = MAISON.laitonSombre;
    ctx.fillRect(0, front, L, 2);
  }

  // Le halo de la lampe, posé au ras du tapis.
  const lampe = ctx.createRadialGradient(
    L / 2,
    plan.tapisY,
    0,
    L / 2,
    plan.tapisY,
    Math.max(L, H) * 0.7,
  );
  lampe.addColorStop(0, 'rgba(255,248,234,0.75)');
  lampe.addColorStop(0.5, 'rgba(255,248,234,0.16)');
  lampe.addColorStop(1, 'rgba(255,248,234,0)');
  ctx.fillStyle = lampe;
  ctx.fillRect(0, 0, L, H);

  // Un carrelage très pâle : il donne l'échelle sans attirer l'œil.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = 'rgba(42,33,28,0.055)';
  ctx.lineWidth = 1;
  const pas = Math.max(26, L / 18);
  for (let x = 0; x < L; x += pas) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, plan.tapisY);
    ctx.stroke();
  }
  for (let y = 0; y < plan.tapisY; y += pas) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(L, y);
    ctx.stroke();
  }
  ctx.restore();

  // L'enseigne décorative qui occupait cette bande a cédé la place à
  // l'échéancier : elle assumait dans son propre commentaire n'avoir aucune
  // fonction, et elle prenait un cinquième du canvas au seul endroit d'où l'on
  // peut voir arriver ce qu'on n'a pas encore réglé.
}

/** Le tapis, ses galets, et la zone de cuisson peinte dessus. */
function dessinerTapis(ctx: CanvasRenderingContext2D, plan: Plan, temps: number, calme: boolean): void {
  const x0 = plan.marge - 6;
  const x1 = plan.L - plan.marge + 6;
  const largeur = x1 - x0;

  ctx.fillStyle = MAISON.acierSombre;
  cheminArrondi(ctx, x0, plan.tapisY, largeur, plan.tapisH, plan.tapisH / 2);
  ctx.fill();

  ctx.fillStyle = MAISON.acierSombre;
  cheminArrondi(ctx, x0, plan.tapisY, largeur, plan.tapisH * 0.72, plan.tapisH / 3);
  ctx.fill();

  // La zone du four, peinte à même le tapis : c'est la jauge de cuisson, et
  // elle est à l'endroit exact où le gâteau passe.
  const four = repereDe('four');
  const fx0 = xDe(plan, four.position - four.rayon);
  const fx1 = xDe(plan, four.position + four.rayon);
  const bande = ctx.createLinearGradient(fx0, 0, fx1, 0);
  bande.addColorStop(0, CUISSON_BANDE.froid);
  bande.addColorStop(0.28, CUISSON_BANDE.pale);
  bande.addColorStop(ZONE_DOREE.debut, CUISSON_BANDE.dore);
  bande.addColorStop((ZONE_DOREE.debut + ZONE_DOREE.fin) / 2, CUISSON_BANDE.doreVif);
  bande.addColorStop(ZONE_DOREE.fin, CUISSON_BANDE.dore);
  bande.addColorStop(Math.min(0.99, ZONE_DOREE.fin + 0.04), CUISSON_BANDE.trop);
  bande.addColorStop(1, CUISSON_BANDE.brule);
  ctx.fillStyle = bande;
  ctx.fillRect(fx0, plan.tapisY, fx1 - fx0, plan.tapisH * 0.72);

  // Les bornes de la zone dorée, en clair : sans elles, le dégradé est joli
  // mais on ne sait pas exactement où appuyer.
  ctx.strokeStyle = MAISON.craie;
  ctx.lineWidth = 2;
  for (const borne of [ZONE_DOREE.debut, ZONE_DOREE.fin]) {
    const bx = fx0 + (fx1 - fx0) * borne;
    ctx.beginPath();
    ctx.moveTo(bx, plan.tapisY);
    ctx.lineTo(bx, plan.tapisY + plan.tapisH * 0.72);
    ctx.stroke();
  }

  // Les crans du tapis, qui défilent : c'est le seul indice de vitesse.
  const defile = calme ? 0 : (temps * 42) % 22;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, plan.tapisY + plan.tapisH * 0.72, largeur, plan.tapisH * 0.28);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  for (let x = x0 - 22 + defile; x < x1 + 22; x += 22) {
    ctx.fillRect(x, plan.tapisY + plan.tapisH * 0.72, 8, plan.tapisH * 0.28);
  }
  ctx.restore();

  ctx.fillStyle = MAISON.acier;
  for (const cx of [x0 + 8, x1 - 8]) {
    ctx.beginPath();
    ctx.arc(cx, plan.tapisY + plan.tapisH / 2, plan.tapisH * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Le jeton d'un poste de réglage : **ce que sa molette donnera au prochain
 * moule**, peint à l'abscisse du poste.
 *
 * C'était une pastille de cinq pixels, présente pour deux postes sur quatre.
 * Or c'est le seul apport que le canvas puisse faire ici : la barre HTML dit
 * déjà « Glaçage — fraise » en toutes lettres, mais elle le dit *en bas de
 * l'écran*, loin de l'endroit où le prélèvement aura lieu. Le jeton, lui, est à
 * sa place — et il montre le moule par sa forme, non par un mot.
 */
function dessinerJetonDuReglage(
  ctx: CanvasRenderingContext2D,
  poste: string,
  reglages: Reglages,
  cx: number,
  cy: number,
  r: number,
): void {
  const cerner = () => {
    ctx.strokeStyle = MAISON.encre;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  };

  if (poste === 'moule') {
    const points = contour(reglages.moule, 40);
    ctx.beginPath();
    points.forEach((p, i) => {
      const x = cx + p.x * r * 0.92;
      const y = cy + p.y * r * 0.92;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = MAISON.acier;
    ctx.fill();
    cerner();
    return;
  }

  if (poste === 'finition') {
    // La finition n'a pas de couleur : elle a un profil. On le dessine.
    ctx.save();
    ctx.strokeStyle = MAISON.encre;
    ctx.lineWidth = Math.max(1.6, r * 0.26);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (reglages.finition === 'lisse') {
      ctx.moveTo(cx - r * 0.8, cy);
      ctx.lineTo(cx + r * 0.8, cy);
    } else if (reglages.finition === 'ondule') {
      for (let i = 0; i <= 12; i += 1) {
        const t = i / 12;
        const x = cx - r * 0.8 + t * r * 1.6;
        const y = cy + Math.sin(t * Math.PI * 3) * r * 0.42;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else {
      ctx.moveTo(cx - r * 0.8, cy - r * 0.4);
      ctx.lineTo(cx + r * 0.8, cy - r * 0.4);
      for (const dx of [-0.5, 0, 0.5]) {
        ctx.moveTo(cx + dx * r, cy - r * 0.35);
        ctx.lineTo(cx + dx * r, cy + r * 0.6);
      }
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  const teinte =
    poste === 'garniture'
      ? reglages.garniture === 'aucune'
        ? null
        : GARNITURE_TEINTES[reglages.garniture]
      : couleurGlacage(reglages.glacage);

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
  if (teinte) {
    ctx.fillStyle = teinte;
    ctx.fill();
    cerner();
    return;
  }
  // « Sans » est une réponse comme une autre, et elle a besoin d'un signe : une
  // pastille absente se lit comme un poste éteint, pas comme un réglage.
  ctx.fillStyle = MAISON.vitrine;
  ctx.fill();
  cerner();
  ctx.save();
  ctx.strokeStyle = MAISON.encreDouce;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.5, cy + r * 0.5);
  ctx.lineTo(cx + r * 0.5, cy - r * 0.5);
  ctx.stroke();
  ctx.restore();
}

const ICONES: Record<string, string> = {
  pate: '◒',
  four: '♨',
  decor: '✿',
};

/**
 * Les plaques sous le tapis : le nom du poste, sa zone, et son réglage.
 *
 * Elles sont réparties **régulièrement**, et non posées à l'aplomb de leur
 * poste. Deux raisons, toutes deux découvertes en regardant l'écran :
 *
 * — les postes du tapis ne sont pas régulièrement espacés (le four est large,
 *   la finition étroite), si bien que « Glaçage » et « Finition » se
 *   chevauchaient de neuf pixels sur un écran de 390. La seconde plaque
 *   recouvrait la fin du mot de la première, et l'on lisait « Glaçag » ;
 *
 * — la plaque du moule, à l'entrée exacte du tapis, sortait à moitié de
 *   l'écran : ni lisible, ni touchable.
 *
 * Un trait relie chaque plaque à l'endroit où son poste agit vraiment, et la
 * zone est en plus marquée sur le tapis lui-même. Ce qui décide reste donc à sa
 * place ; seule l'étiquette se range.
 */
function placeDeLaPlaque(plan: Plan, rang: number, combien: number): { x: number; l: number } {
  const disponible = plan.L - 4;
  const pas = disponible / combien;
  const l = Math.max(38, pas - 4);
  return { x: 2 + rang * pas + (pas - l) / 2, l };
}

function dessinerPlaques(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  chaine: Chaine,
  posteActif: string | null,
  posteMontre: string | null,
): void {
  const ouverts = REPERES.filter((r) => chaine.palier.postes.includes(r.poste));
  // Un seul désaccord signalé à la fois, celui du poste le plus imminent : quatre
  // liserés rouges simultanés n'auraient appris qu'à ignorer le rouge, qui est
  // justement la couleur du client fâché.
  const enDesaccord = desaccords(chaine)[0]?.poste ?? null;

  ouverts.forEach((repere, rang) => {
    const cx = xDe(plan, repere.position);
    const actif = posteActif === repere.poste;
    /*
     * « Occupé » veut dire **la même chose ici et sur le bouton**.
     *
     * La plaque testait seulement « un moule est dans la zone et n'a pas encore
     * franchi le poste ». Or un gâteau défourné reste plusieurs secondes dans la
     * zone du four avant d'en sortir : la plaque virait au vert pendant que la
     * rangée écrivait « le four est vide » et que son bouton était éteint. Deux
     * affirmations contraires, à quarante pixels l'une de l'autre, sur le seul
     * geste du jeu qui décide de la qualité.
     *
     * `cibleDuPoste` est la règle du bouton ; c'est donc elle qui fait foi.
     */
    const occupe =
      repere.genre === 'action'
        ? cibleDuPoste(chaine, repere.poste) !== undefined
        : chaine.pieces.some(
            (p) =>
              !p.passes.includes(repere.poste) && Math.abs(p.x - repere.position) <= repere.rayon,
          );
    const fautif = enDesaccord === repere.poste;

    // La zone d'action, marquée sur le tapis pour les postes qui l'exigent.
    if (repere.genre === 'action' && repere.poste !== 'four') {
      const zx0 = xDe(plan, repere.position - repere.rayon);
      const zx1 = xDe(plan, repere.position + repere.rayon);
      ctx.fillStyle = occupe ? MAISON.ok : 'rgba(246,236,217,0.4)';
      ctx.fillRect(zx0, plan.tapisY - 3, zx1 - zx0, 3);
    }

    const { x, l } = placeDeLaPlaque(plan, rang, ouverts.length);
    const h = plan.plaqueH;
    const y = plan.plaqueY;
    const cxPlaque = x + l / 2;

    const montre = posteMontre === repere.poste;
    ctx.fillStyle = occupe ? MAISON.ok : actif ? MAISON.vitrineVive : MAISON.vitrineSombre;
    cheminArrondi(ctx, x, y, l, h, 8);
    ctx.fill();
    ctx.strokeStyle = fautif
      ? MAISON.alerte
      : montre
        ? MAISON.laiton
        : occupe
          ? MAISON.okSombre
          : MAISON.laitonVitrine;
    ctx.lineWidth = fautif || montre ? 2.5 : 1;
    cheminArrondi(ctx, x, y, l, h, 8);
    ctx.stroke();

    ctx.fillStyle = MAISON.encre;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Un poste de réglage montre **ce qu'il donnera** ; un poste d'action ne le
    // peut pas, puisqu'il n'a rien de pré-réglé — il garde donc son idéogramme.
    const jeton = Math.min(h * 0.3, l * 0.28);
    if (repere.genre === 'reglage') {
      dessinerJetonDuReglage(ctx, repere.poste, chaine.reglages, cxPlaque, y + h * 0.34, jeton);
    } else {
      ctx.font = `${Math.round(h * 0.34)}px ${POLICE_TITRE}`;
      ctx.fillText(ICONES[repere.poste] ?? '•', cxPlaque, y + h * 0.34);
    }

    // Capitales espacées : une plaque émaillée n'est jamais en bas de casse, et
    // la chasse régulière des capitales stabilise la boucle de rétrécissement.
    const libelle = repere.court.toUpperCase();
    let taille = Math.max(8, Math.round(h * 0.24));
    const espace = 0.9;
    ctx.font = `${taille}px ${POLICE_TITRE}`;
    while (taille > 7 && largeurEspacee(ctx, libelle, espace) > l - 8) {
      taille -= 1;
      ctx.font = `${taille}px ${POLICE_TITRE}`;
    }
    ecrireEspace(ctx, libelle, cxPlaque, y + h * 0.76, espace);

    // Le trait qui rattache la plaque à l'endroit réel du tapis.
    if (Math.abs(cxPlaque - cx) > 3) {
      ctx.strokeStyle = fautif ? MAISON.alerte : MAISON.laitonVitrine;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, plan.tapisY + plan.tapisH);
      ctx.lineTo(cxPlaque, y);
      ctx.stroke();
    }
  });
}

/** Le distributeur de moules, à gauche : il montre la forme qui va sortir. */
function dessinerEntree(ctx: CanvasRenderingContext2D, plan: Plan, chaine: Chaine): void {
  const l = Math.max(34, Math.min(54, plan.gateauH * 0.6));
  const h = plan.gateauH * 0.78;
  const cx = xBorne(plan, 0, l);
  const haut = plan.tapisY - h - 2;

  ctx.fillStyle = MAISON.acier;
  cheminArrondi(ctx, cx - l / 2, haut, l, h, 8);
  ctx.fill();
  ctx.fillStyle = MAISON.acierSombre;
  ctx.fillRect(cx - l / 2, haut + h * 0.82, l, h * 0.18);

  const points = contour(chaine.reglages.moule, 48);
  const r = l * 0.3;
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = cx + p.x * r;
    const y = haut + h * 0.42 + p.y * r * 0.55;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = MAISON.acierNoir;
  ctx.fill();
  ctx.strokeStyle = MAISON.craie;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/**
 * La file d'attente, en haut à gauche.
 *
 * Elle occupe la place que la composition laisse libre, et elle y est utile :
 * le moule se règle **avant** que la pièce n'entre, donc savoir ce qui arrive
 * est la seule information dont on manque vraiment. Sans elle, on ne peut que
 * réagir.
 */
function dessinerFile(ctx: CanvasRenderingContext2D, plan: Plan, chaine: Chaine): void {
  const place = plan.carteY - 6;
  if (place < 40) return;
  const combien = Math.min(3, chaine.file.length);
  if (combien === 0) return;

  const serre = place < 62;
  const taille = Math.min(place - (serre ? 6 : 20), 56);
  const desaccordMoule = desaccords(chaine).some((d) => d.poste === 'moule');

  if (!serre) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = MAISON.encreDouce;
    ctx.font = `600 10px ${POLICE_TEXTE}`;
    ecrireEspace(
      ctx,
      'À VENIR',
      plan.marge + largeurEspacee(ctx, 'À VENIR', 0.8) / 2,
      11,
      0.8,
    );
  }

  for (let i = 0; i < combien; i += 1) {
    const commande = chaine.file[i];
    if (!commande) continue;
    const x = plan.marge + i * (taille + 6);
    const y = serre ? 4 : 19;

    // La vignette montrait le gâteau **fini**, glaçage et décors compris : sur
    // cinquante pixels, la seule chose qu'on ne pouvait pas y lire était
    // justement la forme du moule — c'est-à-dire la seule qu'il faut avoir
    // réglée avant que la pièce n'entre, sans zone ni préavis.
    ctx.fillStyle = i === 0 ? MAISON.vitrineVive : MAISON.vitrine;
    cheminArrondi(ctx, x, y, taille, taille, 8);
    ctx.fill();
    const premier = i === 0;
    ctx.strokeStyle = premier
      ? desaccordMoule
        ? MAISON.alerte
        : MAISON.okSombre
      : MAISON.laitonVitrine;
    ctx.lineWidth = premier ? 2 : 1;
    cheminArrondi(ctx, x, y, taille, taille, 8);
    ctx.stroke();

    const points = contour(commande.gateau.forme, 44);
    const r = taille * 0.31;
    ctx.beginPath();
    points.forEach((p, k) => {
      const px = x + taille / 2 + p.x * r;
      const py = y + taille * 0.44 + p.y * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = MAISON.acier;
    ctx.fill();
    ctx.strokeStyle = MAISON.encre;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = MAISON.encre;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.max(8, Math.round(taille * 0.18))}px ${POLICE_TITRE}`;
    ctx.fillText(commande.client.nom.slice(0, 1).toUpperCase(), x + taille / 2, y + taille * 0.86);
  }
}

/**
 * Ce qu'une case de la fiche demande, en toutes lettres.
 *
 * C'est la seule chose que la carte **écrit**. Tout le reste s'y dessine, et
 * dessiner suffit tant qu'on regarde ; mais le critère du poste où le moule est
 * en train d'entrer, lui, doit se lire sans être comparé à quoi que ce soit —
 * c'est celui sur lequel le joueur a deux secondes pour décider.
 */
function phraseDuCritere(critere: Critere, voulu: Gateau): string {
  switch (critere) {
    case 'forme':
      return `moule ${nomForme(voulu.forme)}`;
    case 'etages':
      return voulu.couches.length === 1
        ? `1 étage ${nomParfum(voulu.couches[0] as Parfum)}`
        : `${voulu.couches.length} étages`;
    case 'garniture':
      return voulu.garniture === 'aucune' ? 'sans garniture' : nomGarniture(voulu.garniture);
    case 'glacage':
      return voulu.glacage === 'aucun' ? 'sans glaçage' : `glaçage ${nomParfum(voulu.glacage)}`;
    case 'finition':
      return nomFinition(voulu.finition);
    case 'decor':
      return voulu.decors.length === 0 ? 'aucun décor' : voulu.decors.join(' + ');
    default:
      return '';
  }
}

/**
 * Une case de la fiche, **codée par la forme** et jamais par la seule couleur.
 *
 * Cercle creux : à faire. Coche : scellé juste. Croix : scellé faux. On peut
 * donc lire la fiche en niveaux de gris, ce qui n'est pas une politesse — le jeu
 * demande déjà de distinguer huit parfums à la teinte, et c'est bien assez.
 */
function dessinerCase(
  ctx: CanvasRenderingContext2D,
  etat: EtatCritere,
  cx: number,
  cy: number,
  r: number,
): void {
  ctx.save();
  ctx.lineWidth = Math.max(1.4, r * 0.32);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (etat === 'attente') {
    ctx.strokeStyle = 'rgba(107,90,78,0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const juste = etat === 'juste';
  ctx.fillStyle = juste ? MAISON.okSombre : MAISON.alerteSombre;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = MAISON.vitrineVive;
  ctx.beginPath();
  if (juste) {
    ctx.moveTo(cx - r * 0.42, cy);
    ctx.lineTo(cx - r * 0.1, cy + r * 0.34);
    ctx.lineTo(cx + r * 0.45, cy - r * 0.36);
  } else {
    ctx.moveTo(cx - r * 0.36, cy - r * 0.36);
    ctx.lineTo(cx + r * 0.36, cy + r * 0.36);
    ctx.moveTo(cx + r * 0.36, cy - r * 0.36);
    ctx.lineTo(cx - r * 0.36, cy + r * 0.36);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * La carte de commande devient une **fiche de suivi**.
 *
 * Elle était un portrait de gâteau, et rien d'autre. Comparer ce portrait au
 * moule qui avance, critère par critère, sept fois par gâteau et jusqu'à trois
 * gâteaux à la fois, était le vrai coût qui écrasait la boucle — alors que
 * `Piece.passes` sait depuis toujours ce qui est déjà **scellé**, et que
 * personne ne l'avait jamais montré.
 *
 * Trois registres, de haut en bas, et ils ne se répètent pas :
 *
 * — **le portrait** reste, à sa taille. C'est lui qui dit d'un coup d'œil ce
 *   qu'on attend ; le remplacer par une liste d'icônes échangerait une
 *   comparaison coûteuse contre un alphabet à apprendre ;
 * — **une ligne qui parle**, celle du poste où le moule entre — et une seule.
 *   Six lignes de texte sur une carte de cent pixels ne se lisent pas ;
 * — **les cases**, une par critère, dans l'ordre du tapis. Elles ne disent rien
 *   d'autre que fait / juste / faux, et c'est exactement ce qui manquait.
 */
function dessinerCarte(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  piece: Piece,
  visible: boolean,
  motifs: boolean,
): void {
  const l = plan.carteL;
  const h = plan.carteH;
  const cx = xBorne(plan, piece.x, l);
  const x = cx - l / 2;
  const y = plan.carteY;

  // Pas d'ombre portée : la carte est un décor de fond, et une ombre la faisait
  // flotter au premier plan, devant le gâteau dont elle parle. Un filet suffit,
  // et il est en laiton de vitrine — le laiton clair tombe à 2,1:1 sur la crème.
  ctx.fillStyle = MAISON.vitrineVive;
  cheminArrondi(ctx, x, y, l, h, 10);
  ctx.fill();
  ctx.strokeStyle = MAISON.laitonVitrine;
  ctx.lineWidth = 1.5;
  cheminArrondi(ctx, x, y, l, h, 10);
  ctx.stroke();

  const cases = bilanPartiel(piece.commande, piece.gateau, piece.passes);
  const rates = cases.filter((c) => c.etat === 'faux').length;

  // L'onglet du haut : la tête du client, son initiale, son prénom. La tête
  // n'attend plus indéfiniment — elle suit la fiche. Un client qui reste serein
  // pendant qu'on rate deux critères sous son nez est un client qui ment.
  ctx.fillStyle = MAISON.laitonSombre;
  cheminArrondi(ctx, x + l * 0.08, y - 7, l * 0.84, 18, 9);
  ctx.fill();

  const rTete = 7;
  dessinerVisage(ctx, piece.commande.client.graine, x + l * 0.08 + rTete + 3, y + 2, {
    rayon: rTete,
    humeur: rates >= 2 ? 'fache' : rates === 1 ? 'attente' : 'content',
  });

  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `${Math.max(9, Math.round(l * 0.13))}px ${POLICE_TITRE}`;
  ctx.fillText(piece.commande.client.nom, x + l * 0.08 + rTete * 2 + 6, y + 2);
  ctx.textAlign = 'center';

  if (!visible) {
    // La carte est retournée : au dernier palier, c'est la mémoire qui joue.
    // Les cases restent, elles : ce qui est scellé n'est plus un secret, et
    // cacher le verdict en plus de la commande punirait deux fois.
    ctx.fillStyle = MAISON.meubleClair;
    cheminArrondi(ctx, x + 4, y + 14, l - 8, h - 20 - CASES_H, 8);
    ctx.fill();
    ctx.fillStyle = MAISON.craie;
    ctx.font = `${Math.round(h * 0.26)}px ${POLICE_TITRE}`;
    ctx.fillText('?', cx, y + 14 + (h - 20 - CASES_H) / 2);
    dessinerCases(ctx, cases, x, y + h - CASES_H, l);
    return;
  }

  const zoneGateau: Boite = {
    x: x + 3,
    y: y + 13,
    largeur: l - 6,
    hauteur: h - 13 - LIGNE_H - CASES_H,
  };
  dessinerGateau(ctx, piece.commande.gateau, zoneGateau, { points: 44, motifs });

  // La ligne qui parle : le critère du poste dont la zone contient le moule, et
  // sinon le premier qui reste à faire.
  const enCours =
    cases.find((c) => c.etat === 'attente' && dansLaZone(c.poste, piece.x)) ??
    cases.find((c) => c.etat === 'attente');
  if (enCours) {
    const ly = y + h - CASES_H - LIGNE_H;
    ctx.fillStyle = MAISON.vitrine;
    cheminArrondi(ctx, x + 3, ly, l - 6, LIGNE_H - 2, 5);
    ctx.fill();
    ctx.strokeStyle = MAISON.laitonVitrine;
    ctx.lineWidth = 1;
    cheminArrondi(ctx, x + 3, ly, l - 6, LIGNE_H - 2, 5);
    ctx.stroke();

    ctx.fillStyle = MAISON.encre;
    const phrase = phraseDuCritere(enCours.critere, piece.commande.gateau);
    let taille = Math.max(8, Math.round(l * 0.13));
    ctx.font = `${taille}px ${POLICE_TEXTE}`;
    while (taille > 7 && ctx.measureText(phrase).width > l - 12) {
      taille -= 1;
      ctx.font = `${taille}px ${POLICE_TEXTE}`;
    }
    ctx.textBaseline = 'middle';
    ctx.fillText(phrase, cx, ly + (LIGNE_H - 2) / 2);
  }

  dessinerCases(ctx, cases, x, y + h - CASES_H, l);
}

/** Hauteur de la ligne qui parle, et de la bande des cases. */
const LIGNE_H = 18;
const CASES_H = 15;

function dessinerCases(
  ctx: CanvasRenderingContext2D,
  cases: readonly Case[],
  x: number,
  y: number,
  l: number,
): void {
  if (cases.length === 0) return;
  const pas = (l - 8) / cases.length;
  const r = Math.min(CASES_H * 0.42, pas * 0.42);
  cases.forEach((c, i) => {
    dessinerCase(ctx, c.etat, x + 4 + pas * (i + 0.5), y + CASES_H / 2, r);
  });
}

/**
 * L'arc de cuisson, peint **sur le gâteau** et nulle part ailleurs.
 *
 * Le seul geste d'adresse du jeu demandait jusqu'ici d'estimer si un objet
 * mobile, vu en perspective, recoupait une bande fixe peinte sur le tapis
 * trente pixels plus bas. C'est une tâche d'alignement entre deux repères
 * distincts, et elle est difficile pour de mauvaises raisons.
 *
 * Ici, la jauge et sa cible sont **le même objet** : un remplissage qui tourne,
 * un secteur doré marqué dessus. Juger qu'une aiguille est dans un secteur est
 * la tâche perceptive la plus simple qui soit, et c'est exactement celle qu'un
 * four demande.
 *
 * Ni la pâte ni le décor n'en ont : le même glyphe au même endroit voudrait dire
 * « il y a un bon moment » ici et « plus c'est plein, mieux c'est » là-bas, sans
 * changer d'apparence. Leur échéance est déjà sur le bouton qu'on va presser.
 */
function dessinerArcDuFour(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rayon: number,
  avancement: number,
): void {
  const DEPART = Math.PI * 0.82;
  const ETENDUE = Math.PI * 1.36;
  const angle = (t: number) => DEPART + ETENDUE * t;

  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineWidth = Math.max(3, rayon * 0.13);

  // Les secteurs, aux seuils exacts du moteur : la jauge ne peut pas mentir.
  const bandes: [number, number, string][] = [
    [0, SEUIL_CRU, MAISON.acierSombre],
    [SEUIL_CRU, SEUIL_PALE, MAISON.vitrineSombre],
    [SEUIL_PALE, ZONE_DOREE.fin, MAISON.laitonVitrine],
    [ZONE_DOREE.fin, 1, MAISON.alerteSombre],
  ];
  for (const [de, vers, couleur] of bandes) {
    ctx.strokeStyle = couleur;
    ctx.beginPath();
    ctx.arc(cx, cy, rayon, angle(de), angle(vers));
    ctx.stroke();
  }

  // L'aiguille : un trait franc en travers de l'arc, pas une pastille posée
  // dessus — on doit voir de quel côté du seuil elle tombe, au pixel près.
  const a = angle(Math.min(1, Math.max(0, avancement)));
  const dedansLaBande = avancement >= SEUIL_PALE && avancement <= ZONE_DOREE.fin;
  ctx.strokeStyle = dedansLaBande ? MAISON.okSombre : MAISON.encre;
  ctx.lineWidth = Math.max(2.5, rayon * 0.1);
  ctx.lineCap = 'round';
  const dedansR = rayon - Math.max(4, rayon * 0.17);
  const dehorsR = rayon + Math.max(4, rayon * 0.17);
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(a) * dedansR, cy + Math.sin(a) * dedansR);
  ctx.lineTo(cx + Math.cos(a) * dehorsR, cy + Math.sin(a) * dehorsR);
  ctx.stroke();
  ctx.restore();
}

/** Le gâteau en cours, posé sur le tapis, avec ce qui lui manque encore. */
function dessinerPiece(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  piece: Piece,
  motifs: boolean,
  vise: boolean,
): void {
  const largeur = Math.min(plan.gateauH * 1.05, (plan.L - plan.marge * 2) / 4);
  // Borné **exactement comme la carte** : les deux avaient chacune leur propre
  // largeur, donc chacune sa butée, et le gâteau se figeait à 0,907 quand sa
  // carte se figeait à 0,878. La verticale qui relie l'un à l'autre était donc
  // fausse précisément à la fin du tapis, là où l'on décide de jeter.
  const cx = xBorne(plan, piece.x, Math.max(largeur, plan.carteL));

  // Le moule que la poubelle prendrait porte un halo rouge sous lui : le bouton
  // « Jeter » nomme déjà le client, mais on ne lit pas un bouton quand trois
  // moules avancent — on regarde le tapis.
  if (vise) {
    // Un anneau, pas une flaque : la première version peignait une ellipse
    // pleine sous le gâteau, qui se lisait comme une tache de coulis et non
    // comme une visée.
    ctx.save();
    ctx.strokeStyle = MAISON.alerte;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, plan.tapisY - 3, largeur * 0.42, plan.tapisH * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  dessinerGateau(
    ctx,
    piece.gateau,
    { x: cx - largeur / 2, y: plan.tapisY - plan.gateauH, largeur, hauteur: plan.gateauH },
    { ombre: true, points: 64, motifs },
  );

  // L'initiale du client, gravée sur la lèvre du moule : c'est ce qui rattache
  // ce gâteau-ci à cette carte-là quand trois moules se suivent de près. Une
  // teinte de client aurait été une cinquième famille de couleur dans un écran
  // qui n'a plus une seule bande libre — et quatre teintes pour douze clients
  // auraient fini par en poser deux identiques sur le même tapis.
  const initiale = piece.commande.client.nom.slice(0, 1).toUpperCase();
  const ry = largeur * 0.13;
  ctx.save();
  ctx.fillStyle = MAISON.vitrine;
  ctx.strokeStyle = MAISON.encre;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx - largeur * 0.42, plan.tapisY - ry * 0.7, ry, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = MAISON.encre;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${Math.round(ry * 1.35)}px ${POLICE_TITRE}`;
  ctx.fillText(initiale, cx - largeur * 0.42, plan.tapisY - ry * 0.62);
  ctx.restore();

  if (piece.defourneA === null && dansLaZone('four', piece.x)) {
    // L'arc est borné par la largeur du gâteau et non par la seule hauteur :
    // sur une tablette, un rayon calculé sur la hauteur seule passait par-dessus
    // le moule voisin, et l'on ne savait plus de quel gâteau il parlait.
    dessinerArcDuFour(
      ctx,
      cx,
      plan.tapisY - plan.gateauH * 0.5,
      Math.min(plan.gateauH * 0.46, largeur * 0.58),
      avancementDansLaZone('four', piece.x),
    );
  }
}

/**
 * La vitrine : le dernier gâteau servi, la tête du client, et ce qu'il en dit.
 *
 * C'est le seul endroit du jeu où l'on voit quelqu'un en entier, et le seul
 * moment où cela compte : la note chiffrée dit *combien*, le visage dit *quoi*,
 * et c'est le visage qu'on retient.
 *
 * Elle a d'abord été un grand panneau au milieu de l'écran — et au neuvième
 * service, avec trois moules sur le tapis, elle couvrait deux cartes de
 * commande pendant deux secondes et demie. Une récompense qui coûte de
 * l'information n'est pas une récompense. C'est donc un bandeau court, calé
 * au-dessus de la bande des cartes : il ne mange que le mur.
 */
function dessinerVitrine(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  vitrine: EtatVitrine,
  motifs: boolean,
): void {
  const { livraison, age } = vitrine;
  const duree = 2.2;
  if (age > duree) return;
  const sortie = Math.max(0, (age - (duree - 0.4)) / 0.4);
  const entree = Math.min(1, age / 0.18);

  const h = Math.min(100, Math.max(72, plan.carteY - 14));
  const l = Math.min(plan.L - plan.marge * 2, 310);
  const x = (plan.L - l) / 2;
  const y = 6 - sortie * 22;

  ctx.save();
  ctx.globalAlpha = entree * (1 - sortie);
  ctx.shadowColor = 'rgba(20,16,16,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = MAISON.vitrineVive;
  cheminArrondi(ctx, x, y, l, h, 14);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = entree * (1 - sortie);
  ctx.beginPath();
  cheminArrondi(ctx, x, y, l, h, 14);
  ctx.clip();

  const b = livraison.bulletin;
  const bandeau = b.parfait ? MAISON.ok : b.fache ? MAISON.alerte : MAISON.laiton;
  ctx.fillStyle = bandeau;
  ctx.fillRect(x, y, l, 20);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `13px ${POLICE_TITRE}`;
  ctx.fillText(b.parfait ? 'Parfait !' : b.fache ? 'Raté…' : 'Ça ira', x + l / 2, y + 10);

  // Le client à gauche, le gâteau au milieu, la note à droite : c'est l'ordre
  // dans lequel on regarde.
  const corps = y + 20;
  const rTete = Math.min(19, (h - 30) * 0.32);
  dessinerVisage(ctx, livraison.piece.commande.client.graine, x + rTete + 12, corps + rTete + 6, {
    rayon: rTete,
    humeur: humeurDeLaNote(b.etoiles, b.parfait),
  });
  ctx.fillStyle = MAISON.encre;
  ctx.font = `600 10px ${POLICE_TEXTE}`;
  ctx.fillText(livraison.piece.commande.client.nom, x + rTete + 12, y + h - 9);

  const largeurGateau = Math.min(96, l * 0.34);
  dessinerGateau(
    ctx,
    livraison.piece.gateau,
    { x: x + rTete * 2 + 20, y: corps + 2, largeur: largeurGateau, hauteur: h - 26 },
    { assiette: true, points: 64, motifs },
  );

  // La note et la repartie, à droite.
  const droite = x + rTete * 2 + 24 + largeurGateau;
  const largeurDroite = x + l - droite - 10;
  const taille = 11;
  const depart = droite + largeurDroite / 2 - ((5 - 1) * (taille + 3)) / 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i < b.etoiles ? MAISON.laitonVitrine : 'rgba(42,33,28,0.18)';
    etoile(ctx, depart + i * (taille + 3), corps + 18, taille * 0.5);
  }
  ctx.fillStyle = MAISON.encreDouce;
  ctx.font = `italic 400 10px ${POLICE_TEXTE}`;
  const phrase = repartie(livraison.piece.commande.client, b.etoiles, livraison.piece.id);
  const mots = phrase.split(' ');
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of mots) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ctx.measureText(essai).width > largeurDroite && ligne) {
      lignes.push(ligne);
      ligne = mot;
    } else {
      ligne = essai;
    }
  }
  if (ligne) lignes.push(ligne);
  lignes.slice(0, 3).forEach((texte, i) => {
    ctx.fillText(texte, droite + largeurDroite / 2, corps + 38 + i * 12);
  });

  ctx.restore();
}

function etoile(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rayon = i % 2 === 0 ? r : r * 0.44;
    const x = cx + Math.cos(angle) * rayon;
    const y = cy + Math.sin(angle) * rayon;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function dessinerEffets(ctx: CanvasRenderingContext2D, plan: Plan, effets: readonly Effet[]): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const effet of effets) {
    const t = Math.min(1, effet.age / effet.duree);
    const monte = effet.gros ? 60 : 34;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    ctx.fillStyle = effet.couleur;
    ctx.font = `${effet.gros ? 23 : 16}px ${POLICE_TITRE}`;
    ctx.strokeStyle = MAISON.vitrineVive;
    ctx.lineWidth = 3;
    const x = xDe(plan, effet.x);
    const y = plan.tapisY - plan.gateauH * 0.6 - t * monte;
    ctx.strokeText(effet.texte, x, y);
    ctx.fillText(effet.texte, x, y);
    ctx.restore();
  }
}

/** Une image complète. Le seul point d'entrée du rendu. */
export function dessinerScene(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  largeur: number,
  hauteur: number,
): void {
  const plan = planifier(largeur, hauteur);
  ctx.clearRect(0, 0, largeur, hauteur);

  // La secousse déplace tout sauf la vitrine : un panneau qui tremble se lit
  // mal, et c'est précisément le moment où l'on veut lire.
  const tremblement = scene.secousse.decalage(scene.calme);
  ctx.save();
  ctx.translate(tremblement.x, tremblement.y);

  dessinerDecor(ctx, plan);
  if (!scene.leconOuverte) dessinerFile(ctx, plan, scene.chaine);
  dessinerEntree(ctx, plan, scene.chaine);
  dessinerTapis(ctx, plan, scene.temps, scene.calme);
  dessinerPlaques(ctx, plan, scene.chaine, scene.posteActif, scene.posteMontre);

  // Du fond vers l'avant : le moule le plus avancé passe devant les autres.
  const rangees = [...scene.chaine.pieces].sort((a, b) => a.x - b.x);
  for (const piece of rangees) {
    dessinerCarte(ctx, plan, piece, carteVisible(scene.chaine, piece), scene.motifs);
  }
  for (const piece of rangees) {
    dessinerPiece(ctx, plan, piece, scene.motifs, piece.id === scene.aJeter);
  }

  scene.nuee.dessiner(ctx);
  dessinerEffets(ctx, plan, scene.effets);
  ctx.restore();

  if (scene.vitrine) dessinerVitrine(ctx, plan, scene.vitrine, scene.motifs);
}

/**
 * Où se trouve un poste à l'écran, pour y faire jaillir de la farine ou de la
 * vapeur. Les particules doivent sortir de l'endroit où le geste a lieu, sinon
 * elles décorent au lieu d'informer.
 */
export function pointDuPoste(
  largeur: number,
  hauteur: number,
  position: number,
): { x: number; y: number } {
  const plan = planifier(largeur, hauteur);
  return { x: xDe(plan, position), y: plan.tapisY - plan.gateauH * 0.45 };
}

/** Le point où un gâteau livré quitte le tapis. */
export function pointDeSortie(largeur: number, hauteur: number): { x: number; y: number } {
  return pointDuPoste(largeur, hauteur, 0.97);
}

/** Le seuil de la poubelle, exposé pour que l'écran sache quand allumer le bouton. */
export { SEUIL_POUBELLE };

/*
 * Les plaques du tapis ne sont **pas** des cibles tactiles, et il y avait ici
 * une fonction pour les rendre telles — importée par l'écran de jeu, jamais
 * appelée. La faire vivre coûterait un gestionnaire de pointeur, la conversion
 * de coordonnées à travers l'échelle, la déduplication doigt/souris, et une
 * vérification des quarante-quatre pixels que le script de contrôle ne sait pas
 * mesurer dans un canvas — le tout pour doubler, sur une seconde technologie, la
 * navigation que la barre des molettes assure déjà en HTML.
 *
 * Elle est donc supprimée plutôt que gardée « au cas où ». Les plaques disent
 * où et quoi ; la barre commande.
 */

/**
 * La couleur d'un décor réduit à un pixel : sa particule.
 *
 * Elle vient de `MATIERE_DECOR`, écrit dans le même fichier que le dessin, et
 * non plus d'une table rangée dans le moteur — celle-ci avait dérivé sans que
 * rien ne s'en aperçoive, jusqu'à donner aux copeaux un brun que l'écaille ne
 * porte nulle part. Une couleur d'illustration rangée loin de l'illustration
 * finit toujours par mentir.
 */
export function couleurDecor(decor: Decor): string {
  return MATIERE_DECOR[decor].signal;
}

/**
 * L'aperçu d'un gâteau seul, pour l'atelier : même code, cadre différent.
 *
 * Tout est découpé dans le rectangle arrondi. Sans cela, le plan de travail
 * ressort en carré sous un cadre arrondi, et l'aperçu a l'air de deux images
 * superposées par erreur.
 */
export function dessinerApercu(
  ctx: CanvasRenderingContext2D,
  gateau: Gateau,
  largeur: number,
  hauteur: number,
  motifs = false,
): void {
  ctx.clearRect(0, 0, largeur, hauteur);

  ctx.save();
  cheminArrondi(ctx, 0, 0, largeur, hauteur, 16);
  ctx.clip();

  const fond = ctx.createLinearGradient(0, 0, 0, hauteur);
  fond.addColorStop(0, MAISON.vitrineVive);
  fond.addColorStop(1, MAISON.vitrineSombre);
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, largeur, hauteur);

  const comptoir = hauteur * 0.8;
  ctx.fillStyle = MAISON.meubleClair;
  ctx.fillRect(0, comptoir, largeur, hauteur - comptoir);
  ctx.fillStyle = MAISON.laitonSombre;
  ctx.fillRect(0, comptoir, largeur, 3);

  // Le gâteau se pose *sur* le comptoir : le cadre de dessin s'arrête juste
  // en dessous de la ligne, et l'assiette vient à cheval.
  dessinerGateau(ctx, gateau, { x: 0, y: 0, largeur, hauteur: comptoir + hauteur * 0.08 }, {
    assiette: true,
    ombre: true,
    points: 110,
    motifs,
  });
  ctx.restore();
}
