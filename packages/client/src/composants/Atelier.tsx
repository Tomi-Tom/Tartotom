/**
 * L'atelier : le même gâteau, sans le tapis.
 *
 * Il sert trois choses à la fois, et c'est pour cela qu'il existe. On y
 * apprend ce que font les postes sans chrono ni client. On y compose un gâteau
 * pour le plaisir. Et l'on en tire un **code de huit caractères** qui, envoyé à
 * quelqu'un, devient un défi : refaire ce gâteau-là, à la chaîne, en quatre-
 * vingt-dix secondes.
 *
 * C'est ce qui transforme un jeu solo en quelque chose qui se passe de main en
 * main, sans serveur, sans compte, sans rien d'autre qu'une ligne de texte.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Decor, Finition, Forme, Garniture, Gateau, Glacage, Parfum } from '@tartopom/engine';
import {
  DECORS,
  DECOR_COURT,
  DECOR_TEINTES,
  ETAGES_MAX,
  FINITIONS,
  FORMES,
  GARNITURES,
  GARNITURE_TEINTES,
  GLACAGES,
  MOTIF_PARFUM,
  PARFUMS,
  RECETTES,
  canoniser,
  coder,
  decoder,
  nomFinition,
  nomForme,
  nomGarniture,
  nommer,
  nomParfum,
  rangerDecors,
  teintesDe,
} from '@tartopom/engine';
import type { Ecran } from '../ecrans';
import { lienDeDefi } from '../ecrans';
import type { ReglagesJoueur } from '../stockage';
import { ajuster } from '../rendu/echelle';
import { dessinerApercu } from '../rendu/scene';
import { FormeIcone } from './FormeIcone';
import { LienHub } from './LienHub';

interface Props {
  depart?: Gateau;
  reglages: ReglagesJoueur;
  aller: (ecran: Ecran) => void;
}

const NEUF: Gateau = {
  forme: 'rond',
  couches: ['vanille'],
  garniture: 'aucune',
  cuisson: 'dore',
  glacage: 'fraise',
  finition: 'lisse',
  decors: [],
};

function Rangee({
  titre,
  children,
}: {
  titre: string;
  children: React.ReactNode;
}) {
  return (
    <div className="pupitre">
      <div className="pupitre-tete">
        <h3>{titre}</h3>
      </div>
      {children}
    </div>
  );
}

function Choix({
  actif,
  couleur,
  libelle,
  onClick,
  icone,
  motif,
}: {
  actif: boolean;
  couleur: string;
  libelle: string;
  onClick: () => void;
  icone?: React.ReactNode;
  motif?: string;
}) {
  return (
    <button type="button" className="choix" aria-pressed={actif} onClick={onClick}>
      <span className="choix-pastille" style={{ background: couleur }} aria-hidden="true">
        {icone ?? (motif ? <span className="choix-motif">{motif}</span> : null)}
      </span>
      <span>{libelle}</span>
    </button>
  );
}

export function Atelier({ depart, reglages, aller }: Props) {
  const [gateau, setGateau] = useState<Gateau>(() => canoniser(depart ?? NEUF));
  const [saisie, setSaisie] = useState('');
  const [copie, setCopie] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const conteneurRef = useRef<HTMLDivElement>(null);

  const code = useMemo(() => coder(gateau), [gateau]);
  const propose = useMemo(() => decoder(saisie), [saisie]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const conteneur = conteneurRef.current;
    if (!canvas || !conteneur) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const peindre = () => {
      const dim = ajuster(canvas, ctx, conteneur.clientWidth, conteneur.clientHeight);
      dessinerApercu(ctx, gateau, dim.largeur, dim.hauteur, reglages.motifs);
    };
    peindre();
    if (typeof ResizeObserver === 'undefined') return;
    const observateur = new ResizeObserver(peindre);
    observateur.observe(conteneur);
    return () => observateur.disconnect();
  }, [gateau, reglages.motifs]);

  useEffect(() => {
    if (!copie) return;
    const minuteur = window.setTimeout(() => setCopie(false), 2000);
    return () => window.clearTimeout(minuteur);
  }, [copie]);

  const modifier = (part: Partial<Gateau>) => setGateau((g) => canoniser({ ...g, ...part }));

  const changerEtage = (rang: number, parfum: Parfum) => {
    setGateau((g) => {
      const couches = [...g.couches];
      couches[rang] = parfum;
      return canoniser({ ...g, couches });
    });
  };

  const reglerHauteur = (combien: number) => {
    setGateau((g) => {
      const couches = [...g.couches];
      while (couches.length < combien) couches.push((couches[couches.length - 1] ?? 'vanille') as Parfum);
      couches.length = combien;
      return canoniser({ ...g, couches });
    });
  };

  return (
    <div className="page">
      <div className="barre">
        <button type="button" className="bouton bouton--fantome" onClick={() => aller({ nom: 'accueil' })}>
          ← Accueil
        </button>
        <h2>L’atelier</h2>
        <LienHub discret />
      </div>

      <div className="atelier">
        <div>
          <div className="atelier-apercu" ref={conteneurRef}>
            <canvas ref={canvasRef} role="img" aria-label={nommer(gateau)} />
          </div>

          <div className="carte" style={{ marginTop: 10 }}>
            <p style={{ margin: '0 0 8px', fontSize: '0.92rem' }}>{nommer(gateau)}</p>
            <div className="code-partage">
              <code aria-label={`Code du gâteau : ${code}`}>{code}</code>
              <button
                type="button"
                className="bouton bouton--fantome"
                onClick={() => {
                  void navigator.clipboard?.writeText(lienDeDefi(gateau));
                  setCopie(true);
                }}
              >
                {copie ? 'Copié !' : 'Copier le lien'}
              </button>
            </div>
            <div className="panneau-actions">
              <button
                type="button"
                className="bouton bouton--principal"
                onClick={() => aller({ nom: 'defi', cible: gateau })}
              >
                Relever le défi
              </button>
              <button
                type="button"
                className="bouton bouton--fantome"
                onClick={() => {
                  const tire = RECETTES[Math.floor(Math.random() * RECETTES.length)];
                  if (tire) setGateau(tire.gateau);
                }}
              >
                Une recette de la maison
              </button>
            </div>
            <div style={{ marginTop: 10 }}>
              <label htmlFor="code-entrant" style={{ fontSize: '0.85rem', display: 'block', marginBottom: 4 }}>
                Ouvrir un code reçu
              </label>
              <div className="code-partage">
                <input
                  id="code-entrant"
                  className="champ-code"
                  value={saisie}
                  onChange={(e) => setSaisie(e.target.value)}
                  placeholder="XXXX-XXXX"
                  spellCheck={false}
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="bouton bouton--valide"
                  disabled={!propose}
                  onClick={() => {
                    if (propose) {
                      setGateau(propose);
                      setSaisie('');
                    }
                  }}
                >
                  Ouvrir
                </button>
              </div>
              {saisie.length > 0 && !propose && (
                <p style={{ margin: '6px 0 0', fontSize: '0.82rem', color: 'var(--rouge)' }}>
                  Ce code ne se relit pas. Huit signes, chiffres et lettres, sans I, L, O ni U.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="pupitres">
          <Rangee titre="Moule">
            <div className="grille-choix">
              {FORMES.map((forme: Forme) => (
                <Choix
                  key={forme}
                  actif={gateau.forme === forme}
                  couleur="#eef2f4"
                  icone={<FormeIcone forme={forme} couleur="#3f484e" />}
                  libelle={nomForme(forme)}
                  onClick={() => modifier({ forme })}
                />
              ))}
            </div>
          </Rangee>

          <Rangee titre="Étages">
            <div className="grille-choix">
              {[1, 2, 3].map((combien) => (
                <Choix
                  key={combien}
                  actif={gateau.couches.length === combien}
                  couleur="#f6e3ca"
                  libelle={`${combien} étage${combien > 1 ? 's' : ''}`}
                  onClick={() => reglerHauteur(combien)}
                />
              ))}
            </div>
            {gateau.couches.map((parfum, rang) => (
              <div key={rang} style={{ marginTop: 8 }}>
                <p style={{ margin: '0 0 4px', fontSize: '0.78rem', opacity: 0.7 }}>
                  Étage {ETAGES_MAX - rang <= ETAGES_MAX ? rang + 1 : rang} — {nomParfum(parfum)}
                </p>
                <div className="grille-choix">
                  {PARFUMS.map((p) => (
                    <Choix
                      key={p}
                      actif={parfum === p}
                      couleur={teintesDe(p).mie}
                      libelle={nomParfum(p)}
                      motif={reglages.motifs ? MOTIF_PARFUM[p] : undefined}
                      onClick={() => changerEtage(rang, p)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </Rangee>

          {gateau.couches.length >= 2 && (
            <Rangee titre="Garniture">
              <div className="grille-choix">
                {GARNITURES.map((garniture: Garniture) => (
                  <Choix
                    key={garniture}
                    actif={gateau.garniture === garniture}
                    couleur={garniture === 'aucune' ? '#e9e2d6' : GARNITURE_TEINTES[garniture]}
                    libelle={garniture === 'aucune' ? 'sans' : nomGarniture(garniture).replace(/^à la |^au /, '')}
                    onClick={() => modifier({ garniture })}
                  />
                ))}
              </div>
            </Rangee>
          )}

          <Rangee titre="Glaçage">
            <div className="grille-choix">
              {GLACAGES.map((glacage: Glacage) => (
                <Choix
                  key={glacage}
                  actif={gateau.glacage === glacage}
                  couleur={glacage === 'aucun' ? '#e9e2d6' : teintesDe(glacage).glacage}
                  libelle={glacage === 'aucun' ? 'sans' : nomParfum(glacage)}
                  motif={glacage === 'aucun' || !reglages.motifs ? undefined : MOTIF_PARFUM[glacage]}
                  onClick={() => modifier({ glacage })}
                />
              ))}
            </div>
          </Rangee>

          {gateau.glacage !== 'aucun' && (
            <Rangee titre="Finition">
              <div className="grille-choix">
                {FINITIONS.map((finition: Finition) => (
                  <Choix
                    key={finition}
                    actif={gateau.finition === finition}
                    couleur="#ffe3ee"
                    libelle={nomFinition(finition)}
                    onClick={() => modifier({ finition })}
                  />
                ))}
              </div>
            </Rangee>
          )}

          <Rangee titre="Décor">
            <div className="grille-choix">
              {DECORS.map((decor: Decor) => (
                <Choix
                  key={decor}
                  actif={gateau.decors.includes(decor)}
                  couleur={DECOR_TEINTES[decor]}
                  libelle={DECOR_COURT[decor]}
                  onClick={() =>
                    modifier({
                      decors: gateau.decors.includes(decor)
                        ? gateau.decors.filter((d) => d !== decor)
                        : rangerDecors([...gateau.decors, decor]),
                    })
                  }
                />
              ))}
            </div>
            <p style={{ margin: '8px 0 0', fontSize: '0.78rem', opacity: 0.7 }}>
              La chaîne n’en accepte que trois à la fois : au-delà, le gâteau ne sera pas
              reproductible en jeu.
            </p>
          </Rangee>
        </div>
      </div>
    </div>
  );
}
