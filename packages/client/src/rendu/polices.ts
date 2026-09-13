/**
 * Les trois familles du jeu, nommées une fois.
 *
 * Le canvas ne partage pas la feuille de style : chaque `ctx.font` est une
 * chaîne, et une chaîne qui nomme une police absente ne lève rien du tout — le
 * navigateur compose en secours, silencieusement. La scène a ainsi tourné
 * pendant tout un chantier en réclamant une famille qui n'était plus installée,
 * sans qu'aucun test ni aucune construction ne s'en aperçoive.
 *
 * Les trois valeurs vivent donc ici, à côté du dessin qui les emploie, et
 * `attendreLesPolices` donne le seul moyen sûr de savoir qu'elles sont prêtes :
 * un `measureText` fait avant le chargement mesure la police de secours, et la
 * boucle qui rétrécit les libellés jusqu'à ce qu'ils tiennent dans leur plaque
 * conclurait alors sur la mauvaise chasse.
 */

export const POLICE_TITRE = '"Bree Serif", Georgia, serif';
export const POLICE_TEXTE = '"Instrument Sans", system-ui, sans-serif';
export const POLICE_CHIFFRES = '"DM Mono", ui-monospace, Menlo, monospace';
/**
 * Les plaques émaillées du tapis : les libellés de poste, et eux seuls.
 *
 * Une boutique n'écrit pas ses enseignes en grotesque. La face est la même que
 * `--plaque` dans la feuille de style : une plaque peinte sur le canvas et sa
 * jumelle en DOM au-dessus doivent se ressembler, sinon on voit la couture.
 */
export const POLICE_PLAQUE = '"Fraunces Variable", "Bree Serif", Georgia, serif';

/** Une plaque émaillée n'est jamais en bas de casse. */
export const CAPITALES = { espacement: 0.08 } as const;

/**
 * Écrit un texte en capitales espacées, à la main.
 *
 * Le canvas ne connaît pas `letter-spacing` de façon portable — la propriété
 * n'existe que depuis peu et manque encore là où le jeu doit tourner. Un
 * caractère à la fois coûte quelques appels de plus, sur des libellés de six
 * lettres peints une fois par image : c'est gratuit, et cela donne aux plaques
 * la chasse régulière qui les fait ressembler à de l'émail plutôt qu'à du texte.
 */
export function ecrireEspace(
  ctx: CanvasRenderingContext2D,
  texte: string,
  cx: number,
  cy: number,
  espacement: number,
): void {
  const lettres = [...texte];
  const largeurs = lettres.map((l) => ctx.measureText(l).width);
  const total = largeurs.reduce((a, b) => a + b, 0) + espacement * (lettres.length - 1);
  const ancien = ctx.textAlign;
  ctx.textAlign = 'left';
  let x = cx - total / 2;
  lettres.forEach((lettre, i) => {
    ctx.fillText(lettre, x, cy);
    x += (largeurs[i] ?? 0) + espacement;
  });
  ctx.textAlign = ancien;
}

/** La largeur qu'`ecrireEspace` occuperait, pour décider d'un rétrécissement. */
export function largeurEspacee(
  ctx: CanvasRenderingContext2D,
  texte: string,
  espacement: number,
): number {
  const lettres = [...texte];
  return (
    lettres.reduce((somme, l) => somme + ctx.measureText(l).width, 0) +
    espacement * Math.max(0, lettres.length - 1)
  );
}

/**
 * Résolue quand les trois familles sont chargées, ou tout de suite si le
 * navigateur ne sait pas le dire.
 */
export function attendreLesPolices(): Promise<void> {
  const polices = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (!polices?.ready) return Promise.resolve();
  return polices.ready.then(() => undefined);
}
