/**
 * Le son du service : ouvert au premier geste, jamais avant.
 *
 * Un navigateur refuse un contexte audio créé sans interaction, et le refuse
 * bruyamment — une ligne de console par note programmée. On attend donc le
 * premier geste, puis on suit les réglages ; en quittant l'écran, on ferme tout.
 */

import { useEffect, useRef } from 'react';
import { activerSon, auPremierGeste, endormir, reglerVolume } from '../audio/moteur';
import { arreterMusique, demarrerMusique } from '../audio/musique';
import type { ReglagesJoueur } from '../stockage';

export function useSon(reglages: ReglagesJoueur): void {
  const gesteFaitRef = useRef(false);
  useEffect(() => {
    const appliquer = () => {
      activerSon(reglages.son);
      reglerVolume(reglages.volume);
      if (reglages.son) demarrerMusique();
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
  }, [reglages.son, reglages.volume]);

  useEffect(
    () => () => {
      arreterMusique();
      endormir();
    },
    [],
  );
}
