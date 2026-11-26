import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';

// Mark window as mounted to clear offline loader
if (typeof window !== 'undefined') {
  (window as unknown as { __SCHOLARDESK_MOUNTED__?: boolean }).__SCHOLARDESK_MOUNTED__ = true;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
