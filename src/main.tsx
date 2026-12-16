import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App, { preloadForPathname } from './App.tsx';
import './index.css';
import { installButtonFx } from './utils/buttonFx.ts';
import { installWornText } from './utils/wornText.ts';
import { installNavGuard } from './utils/navGuard.ts';

installNavGuard();
installButtonFx();
installWornText();

const container = document.getElementById('root')!;

// Built pages ship a visible static snapshot (scripts/prerender.mjs);
// createRoot replaces it on the first commit.

// Load the landing route's chunk before the first render, so a first visit
// to a lazy route renders the page straight away instead of the Suspense
// fallback. A failed chunk still renders: the lazy route retries the load.
const ready = preloadForPathname(window.location.pathname)?.catch(() => undefined);

void Promise.resolve(ready).then(() => {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
