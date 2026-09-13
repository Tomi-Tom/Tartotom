import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@tombp/arcade/arcade.css';
import { App } from './App';
import './app.css';

const racine = document.getElementById('racine');
if (!racine) throw new Error('Tartotom : pas de racine dans la page');

createRoot(racine).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
