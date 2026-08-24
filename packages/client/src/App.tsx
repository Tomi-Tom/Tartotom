/**
 * L'aiguillage.
 *
 * L'écran courant se lit dans l'adresse et rien d'autre : le bouton
 * « précédent » du navigateur marche donc sans qu'on ait rien écrit pour lui,
 * un défi se partage par un lien, et un rechargement en pleine partie ramène au
 * bon écran plutôt qu'à l'accueil.
 *
 * Le carnet et les réglages vivent ici, au-dessus des écrans, parce que trois
 * d'entre eux les lisent et deux les modifient. Chaque changement part
 * immédiatement dans le stockage : une partie interrompue par une fermeture
 * d'onglet ne doit rien coûter.
 */

import { useCallback, useEffect, useState } from 'react';
import type { Carnet } from '@tartopom/engine';
import type { Ecran } from './ecrans';
import { depuisAdresse, versAdresse } from './ecrans';
import { Accueil } from './composants/Accueil';
import { Atelier } from './composants/Atelier';
import { CarnetEcran } from './composants/CarnetEcran';
import { Jeu } from './composants/Jeu';
import { Regles } from './composants/Regles';
import type { ReglagesJoueur } from './stockage';
import {
  chargerCarnet,
  chargerReglages,
  mouvementReduitDemande,
  sauverCarnet,
  sauverReglages,
} from './stockage';

export function App() {
  const [ecran, setEcran] = useState<Ecran>(() =>
    depuisAdresse(typeof window === 'undefined' ? '' : window.location.hash),
  );
  const [carnet, setCarnet] = useState<Carnet>(() => chargerCarnet());
  const [reglages, setReglages] = useState<ReglagesJoueur>(() => {
    const lus = chargerReglages();
    return mouvementReduitDemande() ? { ...lus, calme: true } : lus;
  });

  const aller = useCallback((suivant: Ecran) => {
    const adresse = versAdresse(suivant);
    if (window.location.hash !== adresse) {
      window.location.hash = adresse;
    } else {
      setEcran(suivant);
    }
  }, []);

  useEffect(() => {
    const surHachage = () => setEcran(depuisAdresse(window.location.hash));
    window.addEventListener('hashchange', surHachage);
    return () => window.removeEventListener('hashchange', surHachage);
  }, []);

  const majCarnet = useCallback((suivant: Carnet) => {
    setCarnet(suivant);
    sauverCarnet(suivant);
  }, []);

  const majReglages = useCallback((suivant: ReglagesJoueur) => {
    setReglages(suivant);
    sauverReglages(suivant);
  }, []);

  return (
    <>
      <div className="fond" aria-hidden="true" />
      {ecran.nom === 'accueil' && <Accueil carnet={carnet} aller={aller} />}
      {ecran.nom === 'jeu' && (
        <Jeu
          // Une clé par mode et par cible : changer de mode doit vraiment
          // repartir de zéro, et non recycler la boucle de la partie d'avant.
          key={`${ecran.mode}:${ecran.cible ? JSON.stringify(ecran.cible) : ''}`}
          mode={ecran.mode}
          {...(ecran.cible ? { cible: ecran.cible } : {})}
          carnet={carnet}
          majCarnet={majCarnet}
          reglages={reglages}
          majReglages={majReglages}
          aller={aller}
        />
      )}
      {ecran.nom === 'carnet' && <CarnetEcran carnet={carnet} aller={aller} />}
      {ecran.nom === 'atelier' && <Atelier {...(ecran.gateau ? { depart: ecran.gateau } : {})} aller={aller} />}
      {ecran.nom === 'regles' && <Regles aller={aller} />}
    </>
  );
}
