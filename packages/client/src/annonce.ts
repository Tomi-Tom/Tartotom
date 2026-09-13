/**
 * Ce que le tapis dit à qui ne le voit pas.
 *
 * P2 de l'audit : le canvas n'avait ni rôle, ni `aria-label`, ni équivalent
 * textuel ; toute l'information de décision était des pixels. Cette fonction
 * la met en une phrase courte, calculée sur la **vue** — donc elle ne change
 * que lorsque l'information change, et pas soixante fois par seconde : le
 * service la recalcule quand la signature de la vue change, et pas plus souvent.
 *
 * « Trois gâteaux sur le tapis. Le plus avancé, pour Léa : cœur, 2 étages
 * chocolat. Reste à faire : glaçage fraise. Four : à défourner, 1,2 s. »
 */

import type { Vue } from './vue';

const COMBIEN = ['Aucun gâteau', 'Un gâteau', 'Deux gâteaux', 'Trois gâteaux'] as const;

function secondes(s: number): string {
  return `${s.toFixed(1).replace('.', ',')} s`;
}

export function annonce(v: Vue): string {
  const n = Math.min(v.file.length, COMBIEN.length - 1);
  const morceaux: string[] = [`${COMBIEN[n]} sur le tapis.`];

  const tete = v.file[0];
  if (tete) {
    morceaux.push(`Le plus avancé, pour ${tete.nom} : ${tete.lignes.map((l) => l.texte).join(', ')}.`);
    const reste = tete.lignes.filter((l) => l.etat === 'attente').map((l) => l.texte);
    const rates = tete.lignes.filter((l) => l.etat === 'faux').map((l) => l.poste.toLowerCase());
    if (rates.length > 0) morceaux.push(`Raté : ${rates.join(', ')}.`);
    if (reste.length > 0) morceaux.push(`Reste à faire : ${reste.join(', ')}.`);
    else if (rates.length === 0) morceaux.push('Tout y est.');
  }

  for (const g of v.groupes) {
    if (g.genre === 'action' && g.echeance !== null) {
      morceaux.push(`${g.titre} : ${g.etat}, ${secondes(g.echeance)}.`);
    } else if (g.remede) {
      morceaux.push(`${g.titre} : régler sur ${g.remede.voulu}.`);
    }
  }

  if (v.verdict) {
    morceaux.push(
      v.verdict.parfait
        ? `${v.verdict.nom} : parfait.`
        : `${v.verdict.nom} : ${v.verdict.lignes
            .filter((l) => !l.juste)
            .map((l) => l.texte)
            .join(' ; ')}.`,
    );
  }

  return morceaux.join(' ');
}
