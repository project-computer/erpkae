import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './ui/interaction-kit.css';
import './index.css';
import './ui/interaction-kit.js';
import type { BetterUIStatic } from './ui/better-ui';

declare const BetterUI: BetterUIStatic;

BetterUI.init();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
