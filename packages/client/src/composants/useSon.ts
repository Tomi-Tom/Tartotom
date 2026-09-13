/**
 * Le son du service : ouvert au premier geste, jamais avant.
 *
 * Un navigateur refuse un contexte audio créé sans interaction, et le refuse
 * bruyamment — une ligne de console par note programmée. On attend donc le
 * premier geste, puis on suit les réglages ; en quittant l'écran, on ferme tout.
 */

import { useEffect, useRef } from 'react';
import { useVolume } from '@tombp/arcade';
import { activerSon, auPremierGeste, endormir, reglerVolume } from '../audio/moteur';
import { arreterMusique, demarrerMusique } from '../audio/musique';
import type { ReglagesJoueur } from '../stockage';

/**
 * Le volume du jeu et celui du hub sont le même réglage.
 *
 * `useVolume()` du paquet commun tient la clé `tombp.volume`, partagée par les
 * onze jeux et par le rack : couper le son au hub le coupe ici, et
 * réciproquement. Tartotom portait déjà son propre volume dans ses réglages ;
 * ce crochet le **verse** dans la clé commune au premier rendu, puis suit
 * celle-ci.
 *
 * Le sens du versement n'est pas arbitraire : un joueur qui a réglé son volume
 * dans ce jeu ne doit pas le voir sauter au défaut du paquet parce qu'il
 * n'était jamais passé par le hub. Dans l'autre sens, une valeur déjà écrite
 * par la collection l'emporte, et le jeu la suit.
 *
 * Rend le volume effectif, de 0 à 1 ; zéro veut dire coupé.
 */
export function useVolumePartage(reglages: ReglagesJoueur): number {
  const { volume, regler } = useVolume();
  const verseRef = useRef(false);

  useEffect(() => {
    if (verseRef.current) return;
    verseRef.current = true;
    if (window.localStorage.getItem('tombp.volume') === null) {
      regler(reglages.son ? reglages.volume : 0);
    }
  }, [regler, reglages.son, reglages.volume]);

  return volume;
}

export function useSon(reglages: ReglagesJoueur): void {
  const gesteFaitRef = useRef(false);
  const volume = useVolumePartage(reglages);
  useEffect(() => {
    const appliquer = () => {
      activerSon(volume > 0);
      reglerVolume(volume);
      if (volume > 0) demarrerMusique();
      else arreterMusique();
    };
    if (gesteFaitRef.current) {
      appliquer();
      return;
    }
    return auPremierGeste(() => {
      gesteFaitRef.current = true;
      appliquer();
    });
  }, [volume]);

  useEffect(
    () => () => {
      arreterMusique();
      endormir();
    },
    [],
  );
}
