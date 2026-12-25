import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import { AppProviders } from '@/app/providers/AppProviders';
import '@/shared/lib/interaction-kit.css';
import '@/styles/index.css';
import '@/shared/lib/interaction-kit.js';
import type { BetterUIStatic } from '@/shared/lib/better-ui';

declare const BetterUI: BetterUIStatic;

BetterUI.init();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>
);
