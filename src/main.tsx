import '@fontsource/figtree/latin-400.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/figtree/latin-700.css';
import '@fontsource/lilita-one/latin-400.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/group.css';
import './styles/tycoon.css';
import './styles/assault.css';
import './styles/tower.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app/App';
import { routes } from './app/routes';
import { UpdatePrompt } from './pwa/UpdatePrompt';
import { createApiClient } from './shared/api/client';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App client={createApiClient()} router={createBrowserRouter(routes)} />
    <UpdatePrompt register={registerSW} />
  </StrictMode>,
);
