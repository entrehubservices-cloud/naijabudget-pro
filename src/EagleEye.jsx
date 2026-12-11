import React, { useEffect, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import ProjectTracker from './ProjectTracker';

const mapScriptUrl = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js';
let mapScript;

function loadMapScript() {
  if (window.maplibregl) return Promise.resolve();
  mapScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = mapScriptUrl;
    script.onload = () => window.maplibregl ? resolve() : reject(new Error('Map library unavailable'));
    script.onerror = () => reject(new Error('Map library unavailable'));
    document.head.appendChild(script);
  });
  return mapScript;
}

export default function EagleEye({ inspection }) {
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    let mounted = true;
    loadMapScript().then(
      () => { if (mounted) setStatus('ready'); },
      () => { if (mounted) setStatus('error'); },
    );
    return () => { mounted = false; };
  }, []);

  if (status === 'ready') return <ProjectTracker inspection={inspection} />;
  return (
    <p role={status === 'error' ? 'alert' : 'status'} className="p-8 text-center">
      {status === 'error' ? 'The map could not load. Check your connection and reload the page.' : 'Loading the Eagle Eye map…'}
    </p>
  );
}
