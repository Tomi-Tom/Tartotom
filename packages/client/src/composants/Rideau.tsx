/**
 * Le rideau de fer.
 *
 * C'est la transition d'écran, et c'est le geste que toute la collection
 * partagera (`@tombp/arcade`, partie 6 : `<Rideau sens>` — le nom vient du
 * paquet, pas de ce jeu). Une plaque de noyer descend du haut en 320 ms,
 * l'écran change **derrière elle**, puis elle remonte en 320 ms.
 *
 * L'ordre compte : si l'écran changeait pendant la descente, le rideau
 * montrerait la coupure qu'il est là pour cacher. Il cache aussi, sans le
 * dire, le temps de montage d'un écran de service — un canvas, un moteur et
 * une boucle d'images.
 *
 * En mode calme, il n'y a pas de rideau : l'écran change, un point. Une
 * transition n'est pas une information ; la couper ne coûte rien.
 */
import { useEffect, useState } from 'react';
import type { Ecran } from '../ecrans';
import { versAdresse } from '../ecrans';

/** La moitié du geste : 320 ms à la descente, autant à la remontée. */
export const RIDEAU_MS = 320;

export type SensDuRideau = 'ouverture' | 'fermeture';

export function Rideau({ sens }: { sens: SensDuRideau }) {
  return (
    <div
      className={`rideau rideau--${sens}`}
      style={{ animationDuration: `${RIDEAU_MS}ms` }}
      aria-hidden="true"
    />
  );
}

/**
 * Retient l'écran affiché pendant que le rideau descend.
 *
 * Rend l'écran à rendre (`affiche`, qui retarde sur celui qu'on a demandé) et
 * le sens du rideau à poser, ou `null` quand il n'y en a pas.
 */
export function useRideau(
  demande: Ecran,
  calme: boolean,
): { affiche: Ecran; sens: SensDuRideau | null } {
  const [affiche, setAffiche] = useState<Ecran>(demande);
  const [sens, setSens] = useState<SensDuRideau | null>(null);
  const adresse = versAdresse(demande);

  useEffect(() => {
    if (adresse === versAdresse(affiche)) return;
    if (calme) {
      setAffiche(demande);
      setSens(null);
      return;
    }
    setSens('fermeture');
    const pose = window.setTimeout(() => {
      setAffiche(demande);
      setSens('ouverture');
    }, RIDEAU_MS);
    const leve = window.setTimeout(() => setSens(null), RIDEAU_MS * 2);
    return () => {
      window.clearTimeout(pose);
      window.clearTimeout(leve);
    };
    // `affiche` est volontairement hors des dépendances : le changer au milieu
    // du geste relancerait l'effet, et donc le rideau, sur lui-même.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adresse, calme]);

  return { affiche, sens };
}
