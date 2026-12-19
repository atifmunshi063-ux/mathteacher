import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import './index.css';

// Register Service Worker for PWA (MATHEMATICS EXCELLENCE CENTER)
if ('serviceWorker' in navigator && typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        console.log('MEC Service Worker active:', reg.scope);
      })
      .catch((err) => {
        console.warn('MEC Service Worker registration failed:', err);
      });
  });
}

import { CelebrationProvider } from './context/CelebrationContext.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <CelebrationProvider>
        <App />
      </CelebrationProvider>
    </ErrorBoundary>
  </StrictMode>,
);
