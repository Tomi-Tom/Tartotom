/**
 * Le rideau de fer — l'orchestration ; le geste vient du paquet.
 *
 * `<Rideau sens />` et sa durée sont ceux de `@tombp/arcade` : la collection
 * entière ouvre et ferme de la même façon, et le hub finit sur l'écrasement du
 * tube dont ce rideau est la moitié symétrique. Écrire une transition à soi
 * aurait été écrire la couture qu'elle sert à cacher.
 *
 * Ce que ce module garde, c'est l'ordre des opérations, qui est propre au jeu :
 * la plaque descend, **puis** l'écran change, **puis** elle remonte. Si l'écran
 * changeait pendant la descente, le rideau montrerait la coupure. Il cache
 * aussi, sans le dire, le temps de montage d'un écran de service — un canvas,
 * un moteur et une boucle d'images.
 *
 * En mode calme, il n'y a pas de rideau : l'écran change, un point. Une
 * transition n'est pas une information ; la couper ne coûte rien.
 */
import { useEffect, useState } from 'react';
import { DUREE_RIDEAU, Rideau } from '@tombp/arcade';
import type { RideauProps } from '@tombp/arcade';
import type { Ecran } from '../ecrans';
import { versAdresse } from '../ecrans';

export { Rideau };

/** La moitié du geste : 320 ms à la descente, autant à la remontée. */
export const RIDEAU_MS = DUREE_RIDEAU;

export type SensDuRideau = RideauProps['sens'];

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
