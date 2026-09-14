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
import type { Carnet } from '@tartotom/engine';
import { carnetVide, retenirLecon, serviceJouable } from '@tartotom/engine';
import type { Ecran } from './ecrans';
import { depuisAdresse, versAdresse } from './ecrans';
import { Accueil } from './composants/Accueil';
import { Atelier } from './composants/Atelier';
import { CarnetEcran } from './composants/CarnetEcran';
import { CarteDesServices } from './composants/CarteDesServices';
import { Reglages } from './composants/Reglages';
import { Repetition } from './composants/Repetition';
import { Rideau, useRideau } from './composants/Rideau';
import { Service } from './composants/Service';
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
  const demande: Ecran =
    ecran.nom === 'service' && !serviceJouable(carnet, ecran.numero) ? { nom: 'services' } : ecran;

  // Le rideau de fer : l'écran ne change qu'une fois la plaque posée. Il cache
  // aussi le montage d'un écran de service — canvas, moteur et boucle d'images.
  const { affiche: ecranPermis, sens } = useRideau(demande, reglages.calme);

  return (
    <>
      <div className="fond" aria-hidden="true" />
      {sens && <Rideau sens={sens} />}
      {ecranPermis.nom === 'accueil' && <Accueil carnet={carnet} reglages={reglages} aller={aller} />}
      {ecranPermis.nom === 'service' && (
        <Service
          key={`service-${ecranPermis.numero}`}
          mode="service"
          numeroService={ecranPermis.numero}
          carnet={carnet}
          majCarnet={majCarnet}
          reglages={reglages}
          majReglages={majReglages}
          aller={aller}
        />
      )}
      {ecranPermis.nom === 'nuit' && (
        <Service
          key="nuit"
          mode="nuit"
          carnet={carnet}
          majCarnet={majCarnet}
          reglages={reglages}
          majReglages={majReglages}
          aller={aller}
        />
      )}
      {ecranPermis.nom === 'defi' && (
        <Service
          key={`defi-${versAdresse(ecranPermis)}`}
          mode="defi"
          cible={ecranPermis.cible}
          carnet={carnet}
          majCarnet={majCarnet}
          reglages={reglages}
          majReglages={majReglages}
          aller={aller}
        />
      )}
      {ecranPermis.nom === 'services' && <CarteDesServices carnet={carnet} aller={aller} />}
      {/*
        * La répétition, et ce qu'elle laisse derrière elle.
        *
        * `retenirLecon` est appelé ici et nulle part ailleurs : le carnet vit
        * au-dessus des écrans, et c'est le seul endroit d'où l'on puisse à la
        * fois l'écrire et le sauver. Sans ce fil, l'écran marcherait, son test
        * passerait, et le joueur referait la répétition à chaque lancement.
        */}
      {ecranPermis.nom === 'repetition' && (
        <Repetition
          reglages={reglages}
          aller={aller}
          surFin={() => majCarnet(retenirLecon(carnet, 'repetition'))}
        />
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
    </>
  );
}
