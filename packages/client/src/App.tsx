/**
 * L'aiguillage.
 *
 * L'écran courant se lit dans l'adresse et rien d'autre : le bouton
 * « précédent » du navigateur marche donc sans qu'on ait rien écrit pour lui,
 * un défi se partage par un lien, et un rechargement en pleine partie ramène au
 * bon écran plutôt qu'à l'accueil.
 *
 * Le carnet et les réglages vivent ici, au-dessus des écrans, parce que tous
 * les lisent et que trois les modifient. Chaque changement part immédiatement
 * dans le stockage : une partie interrompue par une fermeture d'onglet ne doit
 * rien coûter.
 */

import { useCallback, useEffect, useState } from 'react';
import type { Carnet } from '@tartopom/engine';
import { carnetVide, serviceJouable } from '@tartopom/engine';
import type { Ecran } from './ecrans';
import { depuisAdresse, versAdresse } from './ecrans';
import { Accueil } from './composants/Accueil';
import { Atelier } from './composants/Atelier';
import { CarnetEcran } from './composants/CarnetEcran';
import { Jeu } from './composants/Jeu';
import { Regles } from './composants/Regles';
import { Reglages } from './composants/Reglages';
import { Services } from './composants/Services';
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

  const effacerLeCarnet = useCallback(() => {
    const neuf = carnetVide();
    setCarnet(neuf);
    sauverCarnet(neuf);
  }, []);

  // Un service fermé n'est pas jouable par son adresse non plus : sinon la
  // progression ne serait qu'une décoration qu'un lien contourne.
  const ecranPermis: Ecran =
    ecran.nom === 'service' && !serviceJouable(carnet, ecran.numero) ? { nom: 'services' } : ecran;

  const communs = {
    carnet,
    majCarnet,
    reglages,
    majReglages,
    aller,
  };

  return (
    <>
      <div className="fond" aria-hidden="true" />
      {ecranPermis.nom === 'accueil' && <Accueil carnet={carnet} reglages={reglages} aller={aller} />}
      {ecranPermis.nom === 'services' && <Services carnet={carnet} aller={aller} />}
      {ecranPermis.nom === 'service' && (
        // Une clé par service : changer de journée doit vraiment repartir de
        // zéro, et non recycler la boucle de la précédente.
        <Jeu key={`service:${ecranPermis.numero}`} mode="service" numeroService={ecranPermis.numero} {...communs} />
      )}
      {ecranPermis.nom === 'nuit' && <Jeu key="nuit" mode="nuit" {...communs} />}
      {ecranPermis.nom === 'defi' && (
        <Jeu key={`defi:${JSON.stringify(ecranPermis.cible)}`} mode="defi" cible={ecranPermis.cible} {...communs} />
      )}
      {ecranPermis.nom === 'carnet' && <CarnetEcran carnet={carnet} reglages={reglages} aller={aller} />}
      {ecranPermis.nom === 'atelier' && (
        <Atelier
          {...(ecranPermis.gateau ? { depart: ecranPermis.gateau } : {})}
          reglages={reglages}
          aller={aller}
        />
      )}
      {ecranPermis.nom === 'reglages' && (
        <Reglages
          reglages={reglages}
          majReglages={majReglages}
          carnet={carnet}
          effacerLeCarnet={effacerLeCarnet}
          aller={aller}
        />
      )}
      {ecranPermis.nom === 'regles' && <Regles aller={aller} />}
    </>
  );
}
