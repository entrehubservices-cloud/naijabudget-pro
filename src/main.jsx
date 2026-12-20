import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

const FieldReport = React.lazy(() => import('./FieldReport'));
const PublicFieldTracker = React.lazy(() => import('./PublicFieldTracker'));
try { localStorage.removeItem('naijabudget_planet_config_v1'); } catch {}

const hash = location.hash || '';
const isTrackLink = hash.startsWith('#track=');
const trackToken = isTrackLink ? decodeURIComponent(hash.slice(7)) : '';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isTrackLink ? (
      <React.Suspense fallback="Opening field verification form…">
        <PublicFieldTracker token={trackToken} />
      </React.Suspense>
    ) : hash.startsWith('#field=') ? (
      <React.Suspense fallback="Opening field form…">
        <FieldReport />
      </React.Suspense>
    ) : (
      <App />
    )}
  </React.StrictMode>
);
