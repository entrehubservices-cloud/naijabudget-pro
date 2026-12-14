import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

const FieldReport=React.lazy(()=>import('./FieldReport'))
try {localStorage.removeItem('naijabudget_planet_config_v1')}catch{}
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {location.hash.startsWith('#field=') ? <React.Suspense fallback="Opening field form…"><FieldReport/></React.Suspense> : <App />}
  </React.StrictMode>
);
