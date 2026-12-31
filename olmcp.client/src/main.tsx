import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { createAppRouter } from '@/core/routes/router';

import App from './App';
import './index.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('The page has no element with id "root".');
}

createRoot(root).render(
  <StrictMode>
    <App router={createAppRouter()} />
  </StrictMode>,
);
