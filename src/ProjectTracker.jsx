import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Crosshair,
  Satellite,
  Layers,
  MapPin,
  Search,
  Plus,
  Trash2,
  Download,
  Upload,
  ShieldAlert,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Compass,
  School,
  HeartPulse,
  Droplets,
  Sparkles,
  FileDown,
  X,
  RefreshCw,
  AlertTriangle,
  Camera,
  Box,
  RotateCw,
  Columns2,
  Mountain,
  ClipboardPaste,
  Maximize2,
  Minimize2,
  Globe,
  Play,
  Square,
  KeyRound
} from 'lucide-react';
import {
  STATES,
  NIGERIA_STATE_CENTERS,
  KADUNA_LGAS,
  formatCurrency,
  formatShortCurrency,
  parseCurrency
} from './sample-data';

const PROJECTS_STORAGE_KEY = 'naijabudget_projects_v1';
const PLANET_CONFIG_STORAGE_KEY = 'naijabudget_planet_config_v1';

const GRID3_BASE = 'https://services3.arcgis.com/BU6Aadhn6tbBEdyk/arcgis/rest/services';
const WAYBACK_CONFIG_URL = 'https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json';
const SENTINEL_STAC_URL = 'https://earth-search.aws.element84.com/v1/search';
const OVERPASS_MIRRORS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter'
];

const SECTORS = [
  'Education',
  'Health',
  'Roads & Infrastructure',
  'Water / WASH',
  'Ward Fund (₦100M)',
  'Agriculture',
  'Electrification',
  'Other'
];

const STATUS_META = {
  planned: { label: 'Planned', color: '#64748b', bg: 'bg-slate-100 text-slate-700' },
  awarded: { label: 'Awarded', color: '#6366f1', bg: 'bg-indigo-100 text-indigo-700' },
  ongoing: { label: 'Ongoing', color: '#0ea5e9', bg: 'bg-sky-100 text-sky-700' },
  stalled: { label: 'Stalled', color: '#f59e0b', bg: 'bg-amber-100 text-amber-800' },
  abandoned: { label: 'Abandoned', color: '#ef4444', bg: 'bg-red-100 text-red-700' },
  completed: { label: 'Completed', color: '#10b981', bg: 'bg-emerald-100 text-emerald-700' },
  unverified: { label: 'Unverified', color: '#a855f7', bg: 'bg-purple-100 text-purple-700' }
};

const BASE_LAYERS = {
  google_hybrid: {
    name: 'Google HD Hybrid',
    url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    maxzoom: 20,
    hasBuiltInLabels: true
  },
  google_sat: {
    name: 'Google HD Satellite',
    url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
    maxzoom: 20,
    hasBuiltInLabels: false
  },
  esri_sat: {
    name: 'Esri Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    maxzoom: 17,
    hasBuiltInLabels: false
  },
  eox_s2: {
    name: 'Sentinel-2 Yearly',
    url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-{year}_3857/default/g/{z}/{y}/{x}.jpg',
    maxzoom: 14,
    hasBuiltInLabels: false
  },
  osm: {
    name: 'Street Map (OSM)',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    maxzoom: 19,
    hasBuiltInLabels: true
  }
};

const DEFAULT_WAYBACK_RELEASES = [
  { id: '3692', label: '2026-11' },
  { id: '43291', label: '2026-10' },
  { id: '32337', label: '2018-05' },
  { id: '31144', label: '2014-06' }
];

function computeConfidence(checks = {}) {
  const keys = ['structureVisible', 'waybackChange', 'notDuplicate', 'photoAttached', 'communityConfirmed'];
  const done = keys.filter((k) => Boolean(checks[k])).length;
  return Math.round((done / keys.length) * 100);
}

function getRedFlags(project) {
  const flags = [];
  const pct = project.approved > 0 ? (project.released / project.approved) * 100 : 0;
  if (pct >= 75 && ['unverified', 'stalled', 'abandoned', 'planned'].includes(project.status)) {
    flags.push(`${pct.toFixed(0)}% released while reported status is ${STATUS_META[project.status]?.label || project.status}. Check the latest release records and site progress.`);
  }
  if (project.expectedEnd && project.status !== 'completed') {
    const end = new Date(project.expectedEnd);
    if (!isNaN(end.getTime()) && end < new Date()) {
      flags.push(`Past the reported deadline (${project.expectedEnd}). Check the contract timeline and any approved extension.`);
    }
  }
  if (computeConfidence(project.checks) < 40 && project.released > 0) {
    flags.push('Few evidence checks are marked complete. Request dated photos, documents, or a field update.');
  }
  return flags;
}

function parseCoordsInput(text) {
  const clean = (text || '').trim().replace(/^geo:/i, '');
  // Match Google Maps URLs like /@10.4563,7.5251,18z or ?q=10.4563,7.5251 or !3d10.4563!4d7.5251
  const gmaps3d = clean.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (gmaps3d) {
    const lat = parseFloat(gmaps3d[1]);
    const lng = parseFloat(gmaps3d[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return { lat, lng, source: 'Google Maps Link (Exact GPS)' };
  }
  const gmapsAt = clean.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (gmapsAt) {
    const lat = parseFloat(gmapsAt[1]);
    const lng = parseFloat(gmapsAt[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return { lat, lng, source: 'Google Maps Link (Exact GPS)' };
  }
  const match = clean.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const lat = parseFloat(match[1]);
  const lng = parseFloat(match[2]);
  if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
    return { lat, lng, source: 'Exact GPS Coordinates' };
  }
  return null;
}

function daysAgoFromIso(isoStr) {
  if (!isoStr) return null;
  const dt = new Date(isoStr);
  if (isNaN(dt.getTime())) return null;
  return Math.max(0, Math.round((Date.now() - dt.getTime()) / (1000 * 60 * 60 * 24)));
}

function getGeoJsonBounds(geojson) {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  const walk = (coords) => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      if (coords[0] < minLng) minLng = coords[0];
      if (coords[0] > maxLng) maxLng = coords[0];
      if (coords[1] < minLat) minLat = coords[1];
      if (coords[1] > maxLat) maxLat = coords[1];
    } else {
      coords.forEach(walk);
    }
  };

  (geojson?.features || []).forEach((f) => walk(f?.geometry?.coordinates));
  if (!isFinite(minLng)) return null;
  return [
    [minLng, minLat],
    [maxLng, maxLat]
  ];
}

function buildRasterStyle(tileUrl, maxzoom, showLabels, enableTerrain) {
  const sources = {
    'base-raster': {
      type: 'raster',
      tiles: [tileUrl],
      tileSize: 256,
      maxzoom: maxzoom || 19
    },
    'esri-labels': {
      type: 'raster',
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 17
    },
    'terrain-dem': {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      encoding: 'terrarium',
      tileSize: 256,
      maxzoom: 14
    },
    'lga-geo': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    'ward-geo': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    'osm-buildings-3d': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    'grid3-facilities': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }
  };

  const layers = [
    { id: 'base-layer', type: 'raster', source: 'base-raster' },
    {
      id: 'labels-layer',
      type: 'raster',
      source: 'esri-labels',
      layout: { visibility: showLabels ? 'visible' : 'none' },
      paint: { 'raster-opacity': 0.9 }
    },
    {
      id: 'lga-fill',
      type: 'fill',
      source: 'lga-geo',
      paint: { 'fill-color': '#14b8a6', 'fill-opacity': 0.06 }
    },
    {
      id: 'lga-line',
      type: 'line',
      source: 'lga-geo',
      paint: { 'line-color': '#14b8a6', 'line-width': 1.8 }
    },
    {
      id: 'ward-fill',
      type: 'fill',
      source: 'ward-geo',
      paint: {
        'fill-color': ['case', ['boolean', ['get', 'selected'], false], '#f59e0b', '#38bdf8'],
        'fill-opacity': ['case', ['boolean', ['get', 'selected'], false], 0.2, 0.06]
      }
    },
    {
      id: 'ward-line',
      type: 'line',
      source: 'ward-geo',
      paint: {
        'line-color': ['case', ['boolean', ['get', 'selected'], false], '#f59e0b', '#38bdf8'],
        'line-width': ['case', ['boolean', ['get', 'selected'], false], 3, 1.4]
      }
    },
    {
      id: 'osm-buildings-extrusion',
      type: 'fill-extrusion',
      source: 'osm-buildings-3d',
      paint: {
        'fill-extrusion-color': ['coalesce', ['get', 'color'], '#14b8a6'],
        'fill-extrusion-height': ['coalesce', ['get', 'height'], 8],
        'fill-extrusion-base': 0,
        'fill-extrusion-opacity': 0.78
      }
    },
    {
      id: 'grid3-points',
      type: 'circle',
      source: 'grid3-facilities',
      paint: {
        'circle-radius': 5.5,
        'circle-color': ['coalesce', ['get', 'color'], '#22c55e'],
        'circle-stroke-width': 1.5,
        'circle-stroke-color': '#ffffff'
      }
    }
  ];

  return {
    version: 8,
    sources,
    layers,
    ...(enableTerrain ? { terrain: { source: 'terrain-dem', exaggeration: 1.4 } } : {})
  };
}

export default function ProjectTracker({ inspection }) {
  // Projects state (clean start, zero fake demo projects)
  const [projects, setProjects] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  // Quick Budget Line Inspector (paste project + location from budget PDF)
  const [quickProjectName, setQuickProjectName] = useState(inspection?.title ?? '');
  const [quickLocation, setQuickLocation] = useState(inspection?.location ?? '');
  const [quickBudget, setQuickBudget] = useState(inspection?.amount == null ? '' : String(inspection.amount));
  const [inspectingSite, setInspectingSite] = useState(false);
  const [inspectedSite, setInspectedSite] = useState(null);
  const [locationCandidates, setLocationCandidates] = useState([]);
  const [freshCapture, setFreshCapture] = useState(null);
  const [loadingFreshCapture, setLoadingFreshCapture] = useState(false);
  const [siteSnapshots, setSiteSnapshots] = useState([]);

  // Navigation & drill-down state (no default state: user chooses explicitly)
  const [activeState, setActiveState] = useState(inspection?.state ?? '');
  const [activeLga, setActiveLga] = useState('');
  const [activeWard, setActiveWard] = useState('');
  const [lgaList, setLgaList] = useState([]);
  const [wardList, setWardList] = useState([]);
  const [loadingGeo, setLoadingGeo] = useState('');

  // 3D Map & HUD state
  const [hudMode, setHudMode] = useState(true);
  const [is3D, setIs3D] = useState(true);
  const [enableTerrain, setEnableTerrain] = useState(false);
  const [show3DBuildings, setShow3DBuildings] = useState(true);
  const [orbiting, setOrbiting] = useState(false);
  const [godEyeMode, setGodEyeMode] = useState(false);
  const [globeView, setGlobeView] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourLabel, setTourLabel] = useState('');
  const [compareMode, setCompareMode] = useState(false);
  const [splitPct, setSplitPct] = useState(50);

  const [baseLayerKey, setBaseLayerKey] = useState('google_hybrid');
  const [showLabels, setShowLabels] = useState(true);
  const [eoxYear, setEoxYear] = useState('2025');
  const [waybackReleases, setWaybackReleases] = useState(DEFAULT_WAYBACK_RELEASES);
  const [waybackReleaseId, setWaybackReleaseId] = useState('32337');
  const [showGrid3Layer, setShowGrid3Layer] = useState({ schools: false, health: false, water: false });
  const [cursorCoords, setCursorCoords] = useState({ lat: 9.082, lng: 8.6753, zoom: 5.5, pitch: 35 });
  const [buildingCount, setBuildingCount] = useState(0);

  // Modals & nearby check
  const [pinDropMode, setPinDropMode] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPlanetModal, setShowPlanetModal] = useState(false);
  const [planetConfig, setPlanetConfig] = useState(() => {
    try {
      const saved = localStorage.getItem(PLANET_CONFIG_STORAGE_KEY);
      return saved ? JSON.parse(saved) : { apiKey: '', instanceId: '', layerName: 'TRUE-COLOR' };
    } catch {
      return { apiKey: '', instanceId: '', layerName: 'TRUE-COLOR' };
    }
  });
  const [planetScenes, setPlanetScenes] = useState([]);
  const [activePlanetScene, setActivePlanetScene] = useState(null);
  const [loadingPlanet, setLoadingPlanet] = useState(false);
  const [planetError, setPlanetError] = useState('');
  const [nearbyOsm, setNearbyOsm] = useState(null);
  const [loadingOsm, setLoadingOsm] = useState(false);
  const [toast, setToast] = useState('');

  const [draft, setDraft] = useState({
    title: '',
    sector: 'Education',
    state: '',
    lga: '',
    ward: '',
    lat: 9.082,
    lng: 8.6753,
    mda: '',
    contractor: '',
    budgetYear: '',
    approved: 0,
    released: 0,
    expectedEnd: '',
    status: 'ongoing',
    notes: ''
  });

  // MapLibre refs
  const mainContainerRef = useRef(null);
  const beforeContainerRef = useRef(null);
  const mapRef = useRef(null);
  const beforeMapRef = useRef(null);
  const markersRef = useRef([]);
  const inspectMarkerRef = useRef(null);
  const orbitFrameRef = useRef(null);
  const mapLoadedRef = useRef(false);
  const wardFeaturesCacheRef = useRef([]);
  const importInputRef = useRef(null);
  const photoInputRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Load saved projects
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROJECTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setProjects(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // ignore
    }
  }, [projects]);

  // Load Esri Wayback release catalog
  useEffect(() => {
    let active = true;
    fetch(WAYBACK_CONFIG_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const entries = Object.entries(data)
          .map(([id, item]) => {
            const match = (item.itemTitle || '').match(/(\d{4}-\d{2}-\d{2})/);
            return { id, date: match ? match[1] : '', label: match ? match[1] : item.itemTitle };
          })
          .filter((e) => e.date)
          .sort((a, b) => b.date.localeCompare(a.date));

        const byYear = [];
        const seenYears = new Set();
        for (const e of entries) {
          const yr = e.date.slice(0, 4);
          if (!seenYears.has(yr)) {
            seenYears.add(yr);
            byYear.push({ id: e.id, label: e.date });
          }
        }
        if (byYear.length > 0) {
          setWaybackReleases(byYear);
          const yr2021 = byYear.find((r) => r.label.startsWith('2021')) || byYear[Math.min(4, byYear.length - 1)];
          if (yr2021) setWaybackReleaseId(yr2021.id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Initialize Main 3D MapLibre Map (using pre-built window.maplibregl to avoid Vite worker transpilation bugs)
  useEffect(() => {
    if (!mainContainerRef.current || mapRef.current) return;
    const maplibregl = window.maplibregl;
    if (!maplibregl) {
      showToast('Map engine is still loading. Please refresh in a moment.');
      return;
    }

    const initialStyle = buildRasterStyle(BASE_LAYERS.google_hybrid.url, BASE_LAYERS.google_hybrid.maxzoom, false, false);
    const map = new maplibregl.Map({
      container: mainContainerRef.current,
      style: initialStyle,
      center: [8.6753, 9.082],
      zoom: 5.4,
      pitch: 35,
      bearing: 0,
      maxZoom: 20.5,
      antialias: true,
      preserveDrawingBuffer: true
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-left');
    mapRef.current = map;

    map.on('load', () => {
      mapLoadedRef.current = true;
      map.resize();
    });

    const syncBeforeCamera = () => {
      const bm = beforeMapRef.current;
      if (!bm) return;
      bm.jumpTo({
        center: map.getCenter(),
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch()
      });
    };

    map.on('move', () => {
      const c = map.getCenter();
      setCursorCoords({
        lat: Number(c.lat.toFixed(5)),
        lng: Number(c.lng.toFixed(5)),
        zoom: Number(map.getZoom().toFixed(1)),
        pitch: Math.round(map.getPitch())
      });
      syncBeforeCamera();
    });

    // Click on GRID3 facility point to see info popup
    map.on('click', 'grid3-points', (e) => {
      const f = e.features?.[0];
      if (!f) return;
      const p = f.properties || {};
      new maplibregl.Popup({ closeButton: true })
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="font-size:12px;color:#0f172a"><strong>${p.title || 'Public Facility'}</strong><br/><span style="color:#475569">${p.type || ''}${p.sub ? ' - ' + p.sub : ''}</span><br/><span style="font-size:10px;color:#0d9488">Verified GRID3 Nigeria</span></div>`
        )
        .addTo(map);
    });

    // Click on 3D extruded building to inspect building tag
    map.on('click', 'osm-buildings-extrusion', (e) => {
      const f = e.features?.[0];
      if (!f) return;
      const p = f.properties || {};
      new maplibregl.Popup({ closeButton: true })
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="font-size:12px;color:#0f172a"><strong>${p.name || 'Mapped Building'}</strong><br/><span style="color:#475569">Type: ${p.buildingType || 'structure'} | Est. Height: ${p.height || 8}m</span><br/><span style="font-size:10px;color:#0d9488">3D OpenStreetMap Footprint</span></div>`
        )
        .addTo(map);
    });

    return () => {
      if (orbitFrameRef.current) cancelAnimationFrame(orbitFrameRef.current);
      map.remove();
      mapRef.current = null;
      mapLoadedRef.current = false;
    };
  }, []);

  // Initialize / destroy synced "Before" Wayback Map when Compare Mode is toggled
  useEffect(() => {
    if (!compareMode) {
      if (beforeMapRef.current) {
        beforeMapRef.current.remove();
        beforeMapRef.current = null;
      }
      return;
    }

    if (!beforeContainerRef.current || !mapRef.current || !window.maplibregl) return;
    const maplibregl = window.maplibregl;

    const waybackUrl = `https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/${waybackReleaseId || '32337'}/{z}/{y}/{x}`;
    const main = mapRef.current;

    const bMap = new maplibregl.Map({
      container: beforeContainerRef.current,
      style: {
        version: 8,
        sources: {
          wayback: { type: 'raster', tiles: [waybackUrl], tileSize: 256, maxzoom: 17 }
        },
        layers: [{ id: 'wayback-layer', type: 'raster', source: 'wayback' }]
      },
      center: main.getCenter(),
      zoom: main.getZoom(),
      bearing: main.getBearing(),
      pitch: main.getPitch(),
      interactive: false
    });

    beforeMapRef.current = bMap;

    return () => {
      bMap.remove();
      beforeMapRef.current = null;
    };
  }, [compareMode, waybackReleaseId]);

  // 360-degree 3D Orbit Animation
  useEffect(() => {
    if (!orbiting || !mapRef.current) {
      if (orbitFrameRef.current) cancelAnimationFrame(orbitFrameRef.current);
      return;
    }

    const map = mapRef.current;
    const step = () => {
      if (!mapRef.current) return;
      map.rotateTo((map.getBearing() + 0.35) % 360, { duration: 0 });
      orbitFrameRef.current = requestAnimationFrame(step);
    };
    orbitFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (orbitFrameRef.current) cancelAnimationFrame(orbitFrameRef.current);
    };
  }, [orbiting]);

  // Full-Screen God's Eye Command Mode: resize map & support Escape key
  useEffect(() => {
    const timer = setTimeout(() => {
      mapRef.current?.resize();
      beforeMapRef.current?.resize();
    }, 60);
    const onKey = (e) => {
      if (e.key === 'Escape' && godEyeMode) setGodEyeMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [godEyeMode]);

  // 3D Globe / Orbital Altitude Projection Toggle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;
    try {
      if (typeof map.setProjection === 'function') {
        map.setProjection({ type: globeView ? 'globe' : 'mercator' });
      }
    } catch {
      // Fallback gracefully on MapLibre v4
    }
    if (globeView) {
      map.flyTo({
        center: [8.6753, 9.082],
        zoom: 3.1,
        pitch: 42,
        bearing: -15,
        duration: 1400
      });
    } else if (inspectedSite) {
      map.flyTo({
        center: [inspectedSite.lng, inspectedSite.lat],
        zoom: 17.8,
        pitch: is3D ? 58 : 0,
        bearing: -20,
        duration: 1200
      });
    }
  }, [globeView]);

  // Auto 3D Fly-Over Tour across tracked projects (or Nigerian civic hubs if none saved yet)
  useEffect(() => {
    if (!tourActive || !mapRef.current) {
      setTourLabel('');
      return;
    }

    const stops =
      projects.length > 0
        ? projects.map((p) => ({
            title: p.title,
            subtitle: `${p.state || 'Nigeria'}${p.lga ? ` · ${p.lga}` : ''} · ${formatShortCurrency(p.approved || 0)}`,
            lat: p.lat,
            lng: p.lng,
            zoom: 17.8,
            projectId: p.id
          }))
        : [
            { title: 'Kaduna State Civic Hub (Chikun / Rido)', subtitle: 'Kaduna · Budget Monitoring Corridor', lat: 10.4563, lng: 7.5251, zoom: 16.8 },
            { title: 'Abuja Federal Capital Territory', subtitle: 'FCT · National Civic & Budget Centre', lat: 9.0579, lng: 7.4951, zoom: 16.5 },
            { title: 'Lagos State Metropolitan Corridor', subtitle: 'Lagos · Public Infrastructure Watch', lat: 6.5244, lng: 3.3792, zoom: 16.5 },
            { title: 'Kano State Civic & Education Hub', subtitle: 'Kano · Northern Budget Accountability', lat: 12.0022, lng: 8.592, zoom: 16.5 }
          ];

    let idx = 0;
    const flyToStop = () => {
      const stop = stops[idx % stops.length];
      setTourLabel(`${idx % stops.length + 1}/${stops.length}: ${stop.title}`);
      if (stop.projectId) setSelectedId(stop.projectId);
      mapRef.current?.flyTo({
        center: [stop.lng, stop.lat],
        zoom: stop.zoom,
        pitch: 60,
        bearing: ((idx * 55) % 360) - 180,
        speed: 0.9,
        curve: 1.45,
        essential: true
      });
      fetch3DBuildingsAt(stop.lat, stop.lng);
      idx += 1;
    };

    flyToStop();
    const interval = setInterval(flyToStop, 7500);
    return () => clearInterval(interval);
  }, [tourActive, projects]);

  // Toggle 3D Pitch
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ pitch: is3D ? 60 : 0, duration: 600 });
  }, [is3D]);

  // Toggle 3D Terrain
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;
    try {
      if (enableTerrain && map.getSource('terrain-dem')) {
        map.setTerrain({ source: 'terrain-dem', exaggeration: 1.4 });
      } else {
        map.setTerrain(null);
      }
    } catch {
      // ignore if style reloading
    }
  }, [enableTerrain]);

  // Toggle 3D Buildings Layer Visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;
    if (map.getLayer('osm-buildings-extrusion')) {
      map.setLayoutProperty('osm-buildings-extrusion', 'visibility', show3DBuildings ? 'visible' : 'none');
    }
  }, [show3DBuildings]);

  // Update Base Imagery & Labels
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;

    const cfg = BASE_LAYERS[baseLayerKey] || BASE_LAYERS.google_hybrid;
    let url = cfg.url;
    if (baseLayerKey === 'eox_s2') {
      url = url.replace('{year}', eoxYear || '2025');
    }

    try {
      if (map.getLayer('base-layer')) map.removeLayer('base-layer');
      if (map.getSource('base-raster')) map.removeSource('base-raster');

      map.addSource('base-raster', {
        type: 'raster',
        tiles: [url],
        tileSize: 256,
        maxzoom: cfg.maxzoom
      });
      map.addLayer({ id: 'base-layer', type: 'raster', source: 'base-raster' }, 'labels-layer');

      if (map.getLayer('labels-layer')) {
        map.setLayoutProperty(
          'labels-layer',
          'visibility',
          showLabels && !cfg.hasBuiltInLabels ? 'visible' : 'none'
        );
      }
    } catch {
      // ignore during rapid switches
    }
  }, [baseLayerKey, eoxYear, showLabels]);

  // Overlay Live Planet Daily Scene (PSScene 3m / SkySat 50cm) or Planet Insights WMS Instance
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;

    try {
      if (map.getLayer('planet-live-layer')) map.removeLayer('planet-live-layer');
      if (map.getSource('planet-live-source')) map.removeSource('planet-live-source');

      let tileUrl = '';
      if (activePlanetScene?.tileUrl) {
        tileUrl = activePlanetScene.tileUrl;
      } else if (baseLayerKey === 'planet_wms' && planetConfig.instanceId?.trim()) {
        const inst = encodeURIComponent(planetConfig.instanceId.trim());
        const lyr = encodeURIComponent((planetConfig.layerName || 'TRUE-COLOR').trim());
        tileUrl = `https://services.sentinel-hub.com/ogc/wms/${inst}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=${lyr}&BBOX={bbox-epsg-3857}&WIDTH=256&HEIGHT=256&SRS=EPSG:3857&FORMAT=image/png&MAXCC=25`;
      }

      if (tileUrl) {
        map.addSource('planet-live-source', {
          type: 'raster',
          tiles: [tileUrl],
          tileSize: 256,
          maxzoom: 19
        });
        const beforeId = map.getLayer('labels-layer') ? 'labels-layer' : undefined;
        map.addLayer({ id: 'planet-live-layer', type: 'raster', source: 'planet-live-source' }, beforeId);
      }
    } catch {
      // ignore during style transitions
    }
  }, [activePlanetScene, baseLayerKey, planetConfig]);

  // Save Planet Trial credentials locally & test search over active coordinates
  const saveAndSearchPlanet = async (e) => {
    if (e) e.preventDefault();
    setPlanetError('');
    try {
      localStorage.setItem(PLANET_CONFIG_STORAGE_KEY, JSON.stringify(planetConfig));
    } catch {
      // ignore
    }

    const key = (planetConfig.apiKey || '').trim();
    const inst = (planetConfig.instanceId || '').trim();

    if (!key && !inst) {
      setActivePlanetScene(null);
      showToast('Cleared Planet credentials.');
      return;
    }

    if (inst && !key) {
      setBaseLayerKey('planet_wms');
      setShowPlanetModal(false);
      showToast('Planet Insights WMS stream activated on 3D map.');
      return;
    }

    // Search Planet Data API (PSScene 3m daily & SkySatCollect 50cm) around active map center or inspected site
    const targetLat = inspectedSite?.lat ?? cursorCoords.lat;
    const targetLng = inspectedSite?.lng ?? cursorCoords.lng;
    setLoadingPlanet(true);

    try {
      const startIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const body = {
        item_types: ['PSScene', 'SkySatCollect'],
        filter: {
          type: 'AndFilter',
          config: [
            {
              type: 'GeometryFilter',
              field_name: 'geometry',
              config: { type: 'Point', coordinates: [targetLng, targetLat] }
            },
            {
              type: 'DateRangeFilter',
              field_name: 'acquired',
              config: { gte: startIso }
            },
            {
              type: 'RangeFilter',
              field_name: 'cloud_cover',
              config: { lte: 0.35 }
            }
          ]
        }
      };

      const res = await fetch('https://api.planet.com/data/v1/quick-search?_sort=acquired%20desc&_page_size=6', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `api-key ${key}`
        },
        body: JSON.stringify(body)
      });

      if (res.status === 401 || res.status === 403) {
        setPlanetError(
          'API key rejected or trial lacks live PSScene quota over Nigeria. If using the 30-day Planet Insights trial, paste your Configuration Instance ID below instead.'
        );
        setLoadingPlanet(false);
        return;
      }
      if (!res.ok) {
        setPlanetError(`Planet API returned HTTP ${res.status}. Check your API key or Instance ID.`);
        setLoadingPlanet(false);
        return;
      }

      const data = await res.json();
      const scenes = (data.features || []).map((f) => {
        const itemType = f.properties?.item_type || 'PSScene';
        const acquired = f.properties?.acquired || '';
        const cloud = typeof f.properties?.cloud_cover === 'number' ? Math.round(f.properties.cloud_cover * 100) : 0;
        const resLabel = itemType === 'SkySatCollect' ? '50cm SkySat' : '3m PlanetScope Daily';
        return {
          id: f.id,
          itemType,
          dateLabel: acquired.slice(0, 10),
          daysAgo: daysAgoFromIso(acquired),
          cloud,
          resLabel,
          tileUrl: `https://tiles.planet.com/data/v1/${itemType}/${f.id}/{z}/{x}/{y}.png?api_key=${encodeURIComponent(key)}`
        };
      });

      setPlanetScenes(scenes);
      if (scenes.length > 0) {
        setActivePlanetScene(scenes[0]);
        showToast(`Loaded ${scenes[0].resLabel} capture from ${scenes[0].dateLabel}`);
      } else {
        setPlanetError(
          'Connected to Planet API, but 0 cloud-free scenes were returned for these coordinates (30-day trial keys only unlock Sandbox AOIs until upgraded or approved for NGO quota).'
        );
      }
    } catch {
      setPlanetError('Network/CORS error contacting api.planet.com. Try using a Planet Insights WMS Instance ID below.');
    } finally {
      setLoadingPlanet(false);
    }
  };

  // Click map to drop a pin when pinDropMode is on
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const onClick = (e) => {
      if (!pinDropMode) return;
      const lat = Number(e.lngLat.lat.toFixed(6));
      const lng = Number(e.lngLat.lng.toFixed(6));
      setDraft((prev) => ({
        ...prev,
        state: activeState,
        lga: activeLga || prev.lga,
        ward: activeWard || prev.ward,
        lat,
        lng
      }));
      setPinDropMode(false);
      setShowAddForm(true);
      fetch3DBuildingsAt(lat, lng);
      showToast(`Pinned location: ${lat}, ${lng}`);
    };

    map.on('click', onClick);
    return () => map.off('click', onClick);
  }, [pinDropMode, activeState, activeLga, activeWard]);

  // Fetch live 3D Building Footprints around a target lat/lng from OSM Overpass
  const fetch3DBuildingsAt = async (lat, lng) => {
    setLoadingGeo('Loading 3D building structures...');
    const query = `[out:json][timeout:18];(way["building"](around:550,${lat},${lng}););out body;>;out skel qt;`;

    for (const mirror of OVERPASS_MIRRORS) {
      try {
        const res = await fetch(mirror, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(query)}`
        });
        if (!res.ok) continue;
        const json = await res.json();
        const nodes = {};
        (json.elements || []).forEach((el) => {
          if (el.type === 'node') nodes[el.id] = [el.lon, el.lat];
        });

        const features = [];
        (json.elements || []).forEach((el) => {
          if (el.type === 'way' && Array.isArray(el.nodes) && el.nodes.length >= 4) {
            const ring = el.nodes.map((nid) => nodes[nid]).filter(Boolean);
            if (ring.length >= 4) {
              const tags = el.tags || {};
              const levels = parseFloat(tags['building:levels'] || '0');
              const explicitH = parseFloat(tags.height || '0');
              const bType = tags.building || 'yes';
              const isPublic = /school|hospital|clinic|university|college|public|civic|government/i.test(
                `${bType} ${tags.amenity || ''} ${tags.name || ''}`
              );
              const height = explicitH > 0 ? explicitH : levels > 0 ? levels * 3.6 : isPublic ? 11 : 6.5;

              features.push({
                type: 'Feature',
                geometry: { type: 'Polygon', coordinates: [ring] },
                properties: {
                  name: tags.name || (isPublic ? 'Public / School Building' : 'Building Structure'),
                  buildingType: tags.amenity || bType,
                  height,
                  color: isPublic ? '#f59e0b' : '#14b8a6'
                }
              });
            }
          }
        });

        setBuildingCount(features.length);
        const src = mapRef.current?.getSource('osm-buildings-3d');
        if (src) {
          src.setData({ type: 'FeatureCollection', features });
        }
        setLoadingGeo('');
        return features.length;
      } catch {
        // try next mirror
      }
    }
    setLoadingGeo('');
    return 0;
  };

  // Query nearby OSM schools/clinics/wells around a point
  const checkNearbyOsm = async (lat, lng) => {
    setLoadingOsm(true);
    setNearbyOsm(null);
    const query = `[out:json][timeout:18];(nwr["amenity"~"school|hospital|clinic|college|university"](around:2000,${lat},${lng});nwr["man_made"="water_well"](around:2000,${lat},${lng}););out center 25;`;

    for (const mirror of OVERPASS_MIRRORS) {
      try {
        const res = await fetch(mirror, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(query)}`
        });
        if (!res.ok) continue;
        const json = await res.json();
        const items = (json.elements || []).map((el) => ({
          id: el.id,
          name: el.tags?.name || el.tags?.amenity || el.tags?.man_made || 'Public Facility',
          type: el.tags?.amenity || el.tags?.man_made || 'facility'
        }));
        setNearbyOsm({ count: items.length, items: items.slice(0, 8) });
        setLoadingOsm(false);
        return;
      } catch {
        // try next mirror
      }
    }
    setNearbyOsm({ error: 'OSM scan timed out. Try again or toggle GRID3 overlays.' });
    setLoadingOsm(false);
  };

  // Fetch live <= 7-day Sentinel-2 satellite captures via AWS Earth Search STAC API (free, no key)
  const fetchFreshSentinelCaptures = async (lat, lng) => {
    setLoadingFreshCapture(true);
    setFreshCapture(null);
    const pad = 0.015;
    const bbox = [lng - pad, lat - pad, lng + pad, lat + pad];

    const runWindow = async (days) => {
      const end = new Date().toISOString();
      const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      const res = await fetch(SENTINEL_STAC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collections: ['sentinel-2-l2a'],
          bbox,
          datetime: `${start}/${end}`,
          limit: 4,
          sortby: [{ field: 'properties.datetime', direction: 'desc' }]
        })
      });
      if (!res.ok) return [];
      const data = await res.json();
      return (data.features || []).map((f) => ({
        id: f.id,
        datetime: f.properties?.datetime || '',
        dateLabel: (f.properties?.datetime || '').slice(0, 10),
        daysAgo: daysAgoFromIso(f.properties?.datetime),
        cloudCover:
          typeof f.properties?.['eo:cloud_cover'] === 'number'
            ? Number(f.properties['eo:cloud_cover'].toFixed(1))
            : null,
        thumbnail: f.assets?.thumbnail?.href || ''
      }));
    };

    try {
      let passes = await runWindow(7);
      let windowDays = 7;
      if (passes.length === 0) {
        passes = await runWindow(14);
        windowDays = 14;
      }
      if (passes.length > 0) {
        // Prefer clearest pass within window, or latest if similar
        const clearest = [...passes].sort((a, b) => {
          const aCloud = a.cloudCover ?? 100;
          const bCloud = b.cloudCover ?? 100;
          if (aCloud < 25 && bCloud >= 25) return -1;
          if (bCloud < 25 && aCloud >= 25) return 1;
          return (a.daysAgo ?? 99) - (b.daysAgo ?? 99);
        })[0];
        setFreshCapture({ latest: clearest, passes, windowDays, lat, lng });
      } else {
        setFreshCapture({ latest: null, passes: [], windowDays, lat, lng });
      }
    } catch {
      setFreshCapture({ error: 'Could not reach Sentinel-2 live archive right now.', lat, lng });
    } finally {
      setLoadingFreshCapture(false);
    }
  };

  // Search Nigeria's official GPS-surveyed GRID3 Schools & Health Facilities for exact rooftop precision
  const searchGrid3Facilities = async (rawQuery, stateFilter) => {
    const stopWords = new Set([
      'renovation', 'construction', 'rehabilitation', 'upgrade', 'building', 'project', 'block',
      'classroom', 'classrooms', 'of', 'at', 'in', 'the', 'and', 'for', 'to', 'ward', 'lga', 'state', 'nigeria'
    ]);
    const tokens = (rawQuery || '')
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3 && !stopWords.has(t.toLowerCase()));

    if (tokens.length === 0) return [];
    const primaryToken = tokens[0].replace(/'/g, "''");
    const stateEsc = (stateFilter || '').replace(/'/g, "''");

    const queries = [
      {
        kind: 'GRID3 School (Exact GPS)',
        url: `${GRID3_BASE}/Schools_in_Nigeria/FeatureServer/0/query?where=${encodeURIComponent(
          `${stateEsc ? `statename='${stateEsc}' AND ` : ''}UPPER(name) LIKE UPPER('%${primaryToken}%')`
        )}&outFields=name,lganame,wardname,statename&resultRecordCount=5&outSR=4326&f=geojson`
      },
      {
        kind: 'GRID3 Clinic (Exact GPS)',
        url: `${GRID3_BASE}/GRID3_NGA_Health_Facilities_v4_0/FeatureServer/0/query?where=${encodeURIComponent(
          `${stateEsc ? `state_standard='${stateEsc}' AND ` : ''}UPPER(facility_name) LIKE UPPER('%${primaryToken}%')`
        )}&outFields=facility_name,lga_standard,ward_standard,state_standard&resultRecordCount=5&outSR=4326&f=geojson`
      }
    ];

    const hits = [];
    await Promise.all(
      queries.map(async (q) => {
        try {
          const res = await fetch(q.url);
          if (!res.ok) return;
          const geo = await res.json();
          (geo?.features || []).forEach((f) => {
            const coords = f.geometry?.coordinates;
            if (!Array.isArray(coords) || coords.length < 2) return;
            const p = f.properties || {};
            const name = p.name || p.facility_name || '';
            const lga = p.lganame || p.lga_standard || '';
            const ward = p.wardname || p.ward_standard || '';
            const st = p.statename || p.state_standard || '';
            hits.push({
              lat: Number(coords[1]),
              lng: Number(coords[0]),
              label: [name, ward, lga, st].filter(Boolean).join(', '),
              source: q.kind,
              precision: 'exact'
            });
          });
        } catch {
          // ignore
        }
      })
    );

    // Score hits by how many query tokens match
    return hits
      .map((h) => ({
        ...h,
        score: tokens.reduce((s, tk) => s + (h.label.toLowerCase().includes(tk.toLowerCase()) ? 1 : 0), 0)
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  };

  // Fly to a chosen location candidate with a DRAGGABLE precision pin
  const focusInspectedLocation = async (candidate, titleOverride) => {
    const lat = Number(candidate.lat.toFixed(6));
    const lng = Number(candidate.lng.toFixed(6));
    const title = titleOverride || quickProjectName.trim() || candidate.label;

    setIs3D(true);
    setBaseLayerKey('google_hybrid');
    const map = mapRef.current;
    if (map) {
      map.flyTo({
        center: [lng, lat],
        zoom: candidate.precision === 'exact' ? 18.6 : 17.8,
        pitch: 55,
        bearing: -20,
        speed: 1.4,
        essential: true
      });

      if (inspectMarkerRef.current) inspectMarkerRef.current.remove();
      const el = document.createElement('div');
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', 'Draggable project pin. Drag onto exact building roof for 6-decimal GPS accuracy.');
      el.title = 'Drag pin onto the exact building roof';
      el.style.cssText =
        'width:24px;height:24px;border-radius:9999px;background:#f59e0b;border:3px solid #ffffff;cursor:grab;box-shadow:0 0 0 6px rgba(245,158,11,0.42),0 4px 14px rgba(0,0,0,0.65);';
      if (window.maplibregl) {
        const marker = new window.maplibregl.Marker({ element: el, draggable: true })
          .setLngLat([lng, lat])
          .addTo(map);
        marker.on('dragend', () => {
          const pos = marker.getLngLat();
          const newLat = Number(pos.lat.toFixed(6));
          const newLng = Number(pos.lng.toFixed(6));
          setInspectedSite((prev) =>
            prev
              ? {
                  ...prev,
                  lat: newLat,
                  lng: newLng,
                  locationSource: 'Pin snapped to exact roof (6-decimal GPS)',
                  precision: 'exact'
                }
              : prev
          );
          fetch3DBuildingsAt(newLat, newLng);
          fetchFreshSentinelCaptures(newLat, newLng);
          showToast(`Pin snapped to exact GPS: ${newLat}, ${newLng}`);
        });
        inspectMarkerRef.current = marker;
      }
    }

    setInspectedSite({
      title,
      locationText: candidate.label,
      locationSource: candidate.source,
      precision: candidate.precision || 'approx',
      approved: parseCurrency(quickBudget),
      lat,
      lng
    });

    const [bCount] = await Promise.all([
      fetch3DBuildingsAt(lat, lng),
      fetchFreshSentinelCaptures(lat, lng),
      checkNearbyOsm(lat, lng)
    ]);
    showToast(
      candidate.precision === 'exact'
        ? `Exact GPS loaded (${bCount} 3D buildings). Latest Sentinel-2 pass checked.`
        : `Approximate site loaded. Drag the orange pin onto the exact roof for pinpoint accuracy.`
    );
  };

  // Capture a real timestamped, GPS-stamped snapshot directly from the live 3D satellite viewport
  const captureSiteSnapshot = (targetTitle, lat, lng) => {
    const map = mapRef.current;
    if (!map) {
      showToast('Map viewport is not ready yet.');
      return;
    }
    try {
      const srcCanvas = map.getCanvas();
      const out = document.createElement('canvas');
      out.width = srcCanvas.width;
      out.height = srcCanvas.height;
      const ctx = out.getContext('2d');
      ctx.drawImage(srcCanvas, 0, 0);

      // Stamp clean verification bar at the bottom
      const barH = Math.max(46, Math.round(out.height * 0.085));
      ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
      ctx.fillRect(0, out.height - barH, out.width, barH);
      ctx.fillStyle = '#2dd4bf';
      ctx.font = `bold ${Math.max(13, Math.round(barH * 0.30))}px Inter, Arial, sans-serif`;
      const stampTitle = (targetTitle || 'Eagle Eye Site Capture').slice(0, 70);
      ctx.fillText(`EAGLE EYE CAPTURE: ${stampTitle}`, 16, out.height - barH + Math.round(barH * 0.42));
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `${Math.max(11, Math.round(barH * 0.24))}px monospace`;
      const layerLabel = BASE_LAYERS[baseLayerKey]?.name || 'Satellite';
      const ts = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
      ctx.fillText(
        `GPS: ${Number(lat).toFixed(6)}°N, ${Number(lng).toFixed(6)}°E  |  Layer: ${layerLabel}  |  Captured: ${ts}`,
        16,
        out.height - Math.round(barH * 0.18)
      );

      const dataUrl = out.toDataURL('image/png');
      const snap = {
        id: Date.now(),
        name: `EagleEye_${Number(lat).toFixed(4)}_${Number(lng).toFixed(4)}.png`,
        capturedAt: ts,
        dataUrl
      };

      if (selectedProject) {
        updateProject(selectedProject.id, {
          photos: [...(selectedProject.photos || []), snap],
          checks: { ...(selectedProject.checks || {}), photoAttached: true }
        });
      } else {
        setSiteSnapshots((prev) => [snap, ...prev].slice(0, 4));
      }

      // Also offer immediate download
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = snap.name;
      a.click();
      showToast('Timestamped GPS snapshot captured and downloaded.');
    } catch {
      showToast('Snapshot export was blocked by cross-origin tile rules. Use Google Maps HD or Attach Field Photo.');
    }
  };

  // QUICK BUDGET LINE INSPECTOR: Paste project name & location -> precision GRID3 + Nominatim + <=7d Sentinel-2!
  const handleQuickInspect = async (e) => {
    e.preventDefault();
    const locQuery = quickLocation.trim() || quickProjectName.trim();
    if (!locQuery) return;

    setInspectingSite(true);
    setOrbiting(false);
    setLocationCandidates([]);

    const candidates = [];

    // 1. Direct coordinates or Google Maps URL?
    const direct = parseCoordsInput(locQuery);
    if (direct) {
      candidates.push({
        lat: direct.lat,
        lng: direct.lng,
        label: `${direct.lat.toFixed(6)}, ${direct.lng.toFixed(6)}`,
        source: direct.source || 'Exact GPS Coordinates',
        precision: 'exact'
      });
    }

    // 2. Search Nigeria's official GPS-surveyed GRID3 Schools & Health Facilities FIRST
    if (!direct) {
      const combinedQuery = `${quickProjectName} ${locQuery}`.trim();
      const grid3Hits = await searchGrid3Facilities(combinedQuery, activeState);
      candidates.push(...grid3Hits);
    }

    // 3. Query Nominatim Nigeria (up to 4 results)
    if (!direct) {
      try {
        const qWithState =
          activeState && !locQuery.toLowerCase().includes(activeState.toLowerCase())
            ? `${locQuery}, ${activeState}, Nigeria`
            : `${locQuery}, Nigeria`;
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(qWithState)}&format=json&countrycodes=ng&limit=4`
        );
        const data = await res.json();
        if (Array.isArray(data)) {
          data.forEach((item) => {
            candidates.push({
              lat: parseFloat(item.lat),
              lng: parseFloat(item.lon),
              label: item.display_name.split(',').slice(0, 3).join(', '),
              source: item.type && /school|hospital|clinic|building|university|college/i.test(item.type)
                ? `OSM Mapped ${item.type} (Exact)`
                : 'Approximate Place Search (Drag Pin to Exact Roof)',
              precision: item.type && /school|hospital|clinic|building|university|college/i.test(item.type) ? 'exact' : 'approx'
            });
          });
        }
      } catch {
        // fallback below
      }
    }

    // 4. Fallback: Photon Komoot geocoder
    if (candidates.length === 0) {
      try {
        const res = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(`${locQuery} ${activeState} Nigeria`)}&limit=3`
        );
        const data = await res.json();
        (data?.features || []).forEach((feat) => {
          if (feat?.geometry?.coordinates) {
            candidates.push({
              lng: feat.geometry.coordinates[0],
              lat: feat.geometry.coordinates[1],
              label: [feat.properties?.name, feat.properties?.city || feat.properties?.state]
                .filter(Boolean)
                .join(', '),
              source: 'Approximate Place Search (Drag Pin to Exact Roof)',
              precision: 'approx'
            });
          }
        });
      } catch {
        // ignore
      }
    }

    setInspectingSite(false);

    if (candidates.length === 0) {
      showToast('Location not found. Paste a Google Maps link, GPS coordinates, or school/town + LGA name.');
      return;
    }

    // Deduplicate near-identical candidates
    const uniqueCandidates = [];
    for (const c of candidates) {
      const dup = uniqueCandidates.some(
        (u) => Math.abs(u.lat - c.lat) < 0.0004 && Math.abs(u.lng - c.lng) < 0.0004
      );
      if (!dup) uniqueCandidates.push(c);
    }

    setLocationCandidates(uniqueCandidates.slice(0, 5));
    await focusInspectedLocation(uniqueCandidates[0]);
  };

  // Save inspected site directly into Tracked Projects
  const saveInspectedToProjects = () => {
    if (!inspectedSite) return;
    const newProj = {
      id: `proj-${Date.now()}`,
      title: inspectedSite.title,
      sector: 'Other',
      state: activeState,
      lga: activeLga,
      ward: activeWard,
      lat: inspectedSite.lat,
      lng: inspectedSite.lng,
      mda: inspection?.ministry ?? '',
      contractor: '',
      budgetYear: inspection?.year ? Number(inspection.year) : null,
      approved: inspectedSite.approved || 0,
      released: Number(inspection?.released ?? 0),
      expectedEnd: '',
      status: 'unverified',
      notes: `Inspected from budget line at ${inspectedSite.locationText}`,
      checks: {
        structureVisible: buildingCount > 0,
        waybackChange: false,
        notDuplicate: false,
        photoAttached: false,
        communityConfirmed: false
      },
      photos: siteSnapshots,
      createdAt: new Date().toISOString()
    };
    setProjects((prev) => [newProj, ...prev]);
    setSelectedId(newProj.id);
    setInspectedSite(null);
    setSiteSnapshots([]);
    if (inspectMarkerRef.current) {
      inspectMarkerRef.current.remove();
      inspectMarkerRef.current = null;
    }
    showToast('Saved to Tracked Projects');
  };

  // Load GRID3 LGAs when State changes
  useEffect(() => {
    const map = mapRef.current;
    if (!activeState) return;

    const center = NIGERIA_STATE_CENTERS[activeState] || [9.082, 8.6753];
    if (map) {
      map.flyTo({ center: [center[1], center[0]], zoom: 8, pitch: is3D ? 45 : 0, duration: 900 });
    }

    setActiveLga('');
    setActiveWard('');
    setWardList([]);
    wardFeaturesCacheRef.current = [];
    map?.getSource('lga-geo')?.setData({ type: 'FeatureCollection', features: [] });
    map?.getSource('ward-geo')?.setData({ type: 'FeatureCollection', features: [] });
    map?.getSource('grid3-facilities')?.setData({ type: 'FeatureCollection', features: [] });

    if (activeState === 'Kaduna') {
      setLgaList(KADUNA_LGAS);
    } else {
      setLgaList([]);
    }

    const controller = new AbortController();
    setLoadingGeo(`Loading ${activeState} LGAs...`);

    const stateEsc = activeState.replace(/'/g, "''");
    const lgaUrl = `${GRID3_BASE}/NGA_LGA_Boundaries_2/FeatureServer/0/query?where=${encodeURIComponent(
      `statename='${stateEsc}'`
    )}&outFields=lganame,statename&returnGeometry=true&maxAllowableOffset=0.002&outSR=4326&f=geojson`;

    fetch(lgaUrl, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((geo) => {
        if (!geo || !Array.isArray(geo.features) || geo.features.length === 0) return;
        const names = Array.from(new Set(geo.features.map((f) => f.properties?.lganame).filter(Boolean))).sort();
        if (names.length > 0) setLgaList(names);

        const src = mapRef.current?.getSource('lga-geo');
        if (src) src.setData(geo);

        const bounds = getGeoJsonBounds(geo);
        if (bounds && mapRef.current) {
          mapRef.current.fitBounds(bounds, { padding: 30, pitch: is3D ? 45 : 0, duration: 800 });
        }
      })
      .catch(() => {})
      .finally(() => setLoadingGeo(''));

    return () => controller.abort();
  }, [activeState]);

  // Load GRID3 Wards when LGA changes
  useEffect(() => {
    const map = mapRef.current;
    if (!activeState || !activeLga) {
      setWardList([]);
      map?.getSource('ward-geo')?.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    const controller = new AbortController();
    setLoadingGeo(`Loading ${activeLga} wards...`);

    const stateEsc = activeState.replace(/'/g, "''");
    const lgaEsc = activeLga.replace(/'/g, "''");
    const wardUrl = `${GRID3_BASE}/GRID3_NGA_operational_wards_v4_0/FeatureServer/0/query?where=${encodeURIComponent(
      `state='${stateEsc}' AND lga='${lgaEsc}'`
    )}&outFields=state,lga,ward&returnGeometry=true&maxAllowableOffset=0.0008&outSR=4326&f=geojson`;

    fetch(wardUrl, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((geo) => {
        if (!geo || !Array.isArray(geo.features)) return;
        wardFeaturesCacheRef.current = geo.features;
        const wards = Array.from(new Set(geo.features.map((f) => f.properties?.ward).filter(Boolean))).sort();
        setWardList(wards);

        const src = mapRef.current?.getSource('ward-geo');
        if (src) src.setData(geo);

        const bounds = getGeoJsonBounds(geo);
        if (bounds && mapRef.current) {
          mapRef.current.fitBounds(bounds, { padding: 36, pitch: is3D ? 55 : 0, duration: 900 });
        }
      })
      .catch(() => {})
      .finally(() => setLoadingGeo(''));

    return () => controller.abort();
  }, [activeState, activeLga]);

  // Highlight selected Ward & fly in 3D
  useEffect(() => {
    if (!activeWard || !wardFeaturesCacheRef.current.length || !mapRef.current) return;
    const updated = {
      type: 'FeatureCollection',
      features: wardFeaturesCacheRef.current.map((f) => ({
        ...f,
        properties: { ...f.properties, selected: f.properties?.ward === activeWard }
      }))
    };
    mapRef.current.getSource('ward-geo')?.setData(updated);

    const match = updated.features.find((f) => f.properties.selected);
    const bounds = match ? getGeoJsonBounds({ features: [match] }) : null;
    if (bounds) {
      mapRef.current.fitBounds(bounds, { padding: 45, pitch: is3D ? 60 : 0, maxZoom: 16.5, duration: 900 });
    }
  }, [activeWard]);

  // Load GRID3 Schools / Clinics / Water Points
  useEffect(() => {
    const src = mapRef.current?.getSource('grid3-facilities');
    if (!src) return;

    const anyOn = showGrid3Layer.schools || showGrid3Layer.health || showGrid3Layer.water;
    if (!anyOn || !activeState) {
      src.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    const controller = new AbortController();
    const stateEsc = activeState.replace(/'/g, "''");
    const lgaEsc = activeLga.replace(/'/g, "''");
    const tasks = [];

    if (showGrid3Layer.schools) {
      const where = activeLga ? `statename='${stateEsc}' AND lganame='${lgaEsc}'` : `statename='${stateEsc}'`;
      tasks.push({
        color: '#22c55e',
        type: 'School',
        url: `${GRID3_BASE}/Schools_in_Nigeria/FeatureServer/0/query?where=${encodeURIComponent(where)}&outFields=name,lganame,wardname&resultRecordCount=250&outSR=4326&f=geojson`
      });
    }
    if (showGrid3Layer.health) {
      const where = activeLga ? `state_standard='${stateEsc}' AND lga_standard='${lgaEsc}'` : `state_standard='${stateEsc}'`;
      tasks.push({
        color: '#f43f5e',
        type: 'Health Facility',
        url: `${GRID3_BASE}/GRID3_NGA_Health_Facilities_v4_0/FeatureServer/0/query?where=${encodeURIComponent(where)}&outFields=facility_name,lga_standard,ward_standard&resultRecordCount=250&outSR=4326&f=geojson`
      });
    }
    if (showGrid3Layer.water) {
      const where = activeLga ? `statename='${stateEsc}' AND lganame='${lgaEsc}'` : `statename='${stateEsc}'`;
      tasks.push({
        color: '#06b6d4',
        type: 'Water Point',
        url: `${GRID3_BASE}/Water_points_in_Nigeria/FeatureServer/0/query?where=${encodeURIComponent(where)}&outFields=name,lganame,wardname&resultRecordCount=250&outSR=4326&f=geojson`
      });
    }

    setLoadingGeo('Loading GRID3 facilities...');
    Promise.all(
      tasks.map((t) =>
        fetch(t.url, { signal: controller.signal })
          .then((r) => (r.ok ? r.json() : null))
          .then((geo) => ({ ...t, geo }))
          .catch(() => null)
      )
    )
      .then((results) => {
        const allFeatures = [];
        results.forEach((res) => {
          (res?.geo?.features || []).forEach((f) => {
            if (!f.geometry?.coordinates) return;
            const p = f.properties || {};
            allFeatures.push({
              type: 'Feature',
              geometry: f.geometry,
              properties: {
                title: p.name || p.facility_name || res.type,
                type: res.type,
                sub: p.wardname || p.ward_standard || p.lganame || p.lga_standard || '',
                color: res.color
              }
            });
          });
        });
        mapRef.current?.getSource('grid3-facilities')?.setData({ type: 'FeatureCollection', features: allFeatures });
      })
      .finally(() => setLoadingGeo(''));

    return () => controller.abort();
  }, [showGrid3Layer, activeState, activeLga]);

  // Render Project Markers on MapLibre
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    projects.forEach((p) => {
      if (typeof p.lat !== 'number' || typeof p.lng !== 'number') return;
      const meta = STATUS_META[p.status] || STATUS_META.unverified;
      const isSel = p.id === selectedId;
      const size = isSel ? 20 : 14;

      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', p.title + ' (' + meta.label + ')');
      el.title = `${p.title} (${meta.label})`;
      el.style.cssText = `width:${size}px;height:${size}px;border-radius:9999px;background:${meta.color};border:3px solid #ffffff;cursor:pointer;box-shadow:0 0 0 ${
        isSel ? '5px rgba(20,184,166,0.45)' : '1px rgba(15,23,42,0.5)'
      },0 4px 12px rgba(0,0,0,0.5);`;

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        setSelectedId(p.id);
        setNearbyOsm(null);
        map.flyTo({ center: [p.lng, p.lat], zoom: 17.8, pitch: is3D ? 60 : 0, bearing: -20, duration: 1100 });
        fetch3DBuildingsAt(p.lat, p.lng);
      });

      if (window.maplibregl) {
        const marker = new window.maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map);
        markersRef.current.push(marker);
      }
    });
  }, [projects, selectedId, is3D]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedId) || null,
    [projects, selectedId]
  );

  const handleSaveProject = (e) => {
    e.preventDefault();
    if (!draft.title.trim()) return;

    const newProj = {
      id: `proj-${Date.now()}`,
      title: draft.title.trim(),
      sector: draft.sector,
      state: draft.state || activeState,
      lga: draft.lga || activeLga,
      ward: draft.ward || activeWard,
      lat: Number(draft.lat) || cursorCoords.lat,
      lng: Number(draft.lng) || cursorCoords.lng,
      mda: draft.mda.trim(),
      contractor: draft.contractor.trim(),
      budgetYear: Number(draft.budgetYear) || 2026,
      approved: parseCurrency(draft.approved),
      released: parseCurrency(draft.released),
      expectedEnd: draft.expectedEnd,
      status: draft.status,
      notes: draft.notes.trim(),
      checks: {
        structureVisible: false,
        waybackChange: false,
        notDuplicate: false,
        photoAttached: false,
        communityConfirmed: false
      },
      photos: [],
      createdAt: new Date().toISOString()
    };

    setProjects((prev) => [newProj, ...prev]);
    setSelectedId(newProj.id);
    setShowAddForm(false);
    setDraft((prev) => ({ ...prev, title: '', contractor: '', approved: 0, released: 0, notes: '' }));
    if (mapRef.current) {
      mapRef.current.flyTo({ center: [newProj.lng, newProj.lat], zoom: 17.8, pitch: 60, bearing: -25, duration: 1100 });
    }
    fetch3DBuildingsAt(newProj.lat, newProj.lng);
    showToast('Project pinned in 3D Eagle Eye');
  };

  const updateProject = (id, patch) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const toggleProjectCheck = (id, key) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, checks: { ...(p.checks || {}), [key]: !(p.checks || {})[key] } } : p
      )
    );
  };

  const handleAttachPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedProject) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateProject(selectedProject.id, {
        photos: [...(selectedProject.photos || []), { id: Date.now(), name: file.name, dataUrl: reader.result }],
        checks: { ...(selectedProject.checks || {}), photoAttached: true }
      });
      showToast('Evidence photo attached');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const deleteProject = (id) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
    showToast('Project removed');
  };

  const exportGeoJSON = () => {
    const fc = {
      type: 'FeatureCollection',
      features: projects.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        properties: { ...p, photos: undefined }
      }))
    };
    const blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EagleEye_3D_Projects_${activeState}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('GeoJSON exported');
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        if (file.name.endsWith('.geojson') || file.name.endsWith('.json')) {
          const parsed = JSON.parse(text);
          const list = (parsed.features || []).map((f, idx) => ({
            id: `imp-${Date.now()}-${idx}`,
            title: f.properties?.title || f.properties?.name || `Imported Project ${idx + 1}`,
            sector: f.properties?.sector || 'Education',
            state: f.properties?.state || activeState,
            lga: f.properties?.lga || '',
            ward: f.properties?.ward || '',
            lat: Number(f.geometry?.coordinates?.[1]) || 10.5105,
            lng: Number(f.geometry?.coordinates?.[0]) || 7.4165,
            mda: f.properties?.mda || '',
            contractor: f.properties?.contractor || '',
            budgetYear: Number(f.properties?.budgetYear) || 2026,
            approved: Number(f.properties?.approved) || 0,
            released: Number(f.properties?.released) || 0,
            expectedEnd: f.properties?.expectedEnd || '',
            status: STATUS_META[f.properties?.status] ? f.properties.status : 'unverified',
            notes: f.properties?.notes || '',
            checks: f.properties?.checks || {},
            photos: []
          }));
          if (list.length > 0) {
            setProjects((prev) => [...list, ...prev]);
            showToast(`Imported ${list.length} project(s)`);
          }
        } else {
          const rows = text.split(/\r?\n/).filter((r) => r.trim());
          const headers = rows[0].split(',').map((h) => h.trim().toLowerCase());
          const imported = rows.slice(1).map((line, idx) => {
            const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
            const get = (k) => cols[headers.indexOf(k)] || '';
            return {
              id: `csv-${Date.now()}-${idx}`,
              title: get('title') || get('project') || `Imported Project ${idx + 1}`,
              sector: get('sector') || 'Education',
              state: get('state') || activeState,
              lga: get('lga') || '',
              ward: get('ward') || '',
              lat: parseFloat(get('lat') || get('latitude')) || 10.5105,
              lng: parseFloat(get('lng') || get('longitude') || get('lon')) || 7.4165,
              mda: get('mda') || '',
              contractor: get('contractor') || '',
              budgetYear: parseInt(get('year') || '2026', 10) || 2026,
              approved: parseCurrency(get('approved') || '0'),
              released: parseCurrency(get('released') || '0'),
              expectedEnd: get('expectedend') || '',
              status: STATUS_META[get('status').toLowerCase()] ? get('status').toLowerCase() : 'unverified',
              notes: get('notes') || '',
              checks: {},
              photos: []
            };
          });
          if (imported.length > 0) {
            setProjects((prev) => [...imported, ...prev]);
            showToast(`Imported ${imported.length} CSV project(s)`);
          }
        }
      } catch {
        showToast('Could not parse file. Use GeoJSON or CSV with title, lat, lng columns.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const exportDossierHtml = () => {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Eagle Eye 3D Civic Project Verification Dossier</title>
<style>
  body { font-family: Inter, Arial, sans-serif; color: #0f172a; padding: 28px; background: #f8fafc; }
  .wrap { max-width: 980px; margin: 0 auto; background: #fff; padding: 28px; border-radius: 16px; border: 1px solid #e2e8f0; }
  h1 { margin: 0 0 6px; font-size: 22px; }
  .sub { color: #475569; font-size: 13px; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { padding: 9px 10px; border-bottom: 1px solid #e2e8f0; text-align: left; }
  th { background: #f1f5f9; font-weight: 700; }
  .flag { color: #b91c1c; font-weight: 700; }
</style>
</head>
<body>
  <div class="wrap">
    <h1>Eagle Eye 3D Civic Project Verification Dossier</h1>
    <div class="sub">Generated on ${new Date().toLocaleDateString('en-NG')} via NaijaBudget Pro (${projects.length} tracked projects).</div>
    <table>
      <thead>
        <tr><th>Project</th><th>Location</th><th>Sector & MDA</th><th>Approved</th><th>Released</th><th>Status</th><th>Confidence</th><th>Flags</th></tr>
      </thead>
      <tbody>
        ${projects
          .map((p) => {
            const flags = getRedFlags(p);
            return `<tr>
              <td><strong>${p.title}</strong><br/><small>${p.lat}, ${p.lng}</small></td>
              <td>${p.state}${p.lga ? ', ' + p.lga : ''}${p.ward ? ' (' + p.ward + ')' : ''}</td>
              <td>${p.sector}<br/><small>${p.mda || ''}</small></td>
              <td>${formatCurrency(p.approved)}</td>
              <td>${formatCurrency(p.released)}</td>
              <td>${STATUS_META[p.status]?.label || p.status}</td>
              <td>${computeConfidence(p.checks)}%</td>
              <td class="flag">${flags.join('; ') || 'None'}</td>
            </tr>`;
          })
          .join('')}
      </tbody>
    </table>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EagleEye_3D_Dossier_${activeState}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Civic Field Dossier downloaded');
  };

  const stats = useMemo(() => {
    const totalApproved = projects.reduce((s, p) => s + (p.approved || 0), 0);
    const totalReleased = projects.reduce((s, p) => s + (p.released || 0), 0);
    const flaggedCount = projects.filter((p) => getRedFlags(p).length > 0).length;
    return { totalApproved, totalReleased, flaggedCount };
  }, [projects]);

  const activeWaybackLabel =
    waybackReleases.find((r) => r.id === waybackReleaseId)?.label || 'Past Imagery';

  return (
    <div className={`min-h-[calc(100vh-110px)] ${hudMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} transition-colors`}>
      {toast && (
        <div role="status" className="fixed top-24 right-6 z-[1000] bg-slate-900 text-teal-300 px-4 py-2.5 rounded-xl shadow-2xl border border-teal-500/40 text-xs font-bold">
          {toast}
        </div>
      )}

      <input ref={importInputRef} type="file" accept=".csv,.geojson,.json" onChange={handleImportFile} className="hidden" />
      <input ref={photoInputRef} type="file" accept="image/*" onChange={handleAttachPhoto} className="hidden" />

      <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-5 space-y-4">
        {/* TOP HEADER */}
        <div
          className={`rounded-3xl p-4 md:p-5 border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
            hudMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 shrink-0">
              <Satellite size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-black text-lg md:text-xl tracking-tight">Eagle Eye 3D Project Watch</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-teal-500/15 text-teal-400 border border-teal-500/30">
                  3D Buildings + Terrain + Before/After Swipe
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${hudMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Paste any project name and location from a budget document to fly straight into 3D building view, compare past vs. current satellite imagery, and verify delivery remotely.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPinDropMode(!pinDropMode);
                if (!pinDropMode) showToast('Click any spot on the 3D map to pin a project');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                pinDropMode
                  ? 'bg-amber-500 text-slate-950 shadow-lg ring-2 ring-amber-300'
                  : 'bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-md'
              }`}
            >
              <Crosshair size={15} /> {pinDropMode ? 'Click Map...' : 'Pin on Map'}
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
                hudMode ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <Upload size={14} /> Import
            </button>
            <button
              type="button"
              onClick={exportGeoJSON}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
                hudMode ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <Download size={14} /> GeoJSON
            </button>
            <button
              type="button"
              onClick={exportDossierHtml}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
                hudMode ? 'bg-slate-800 border-slate-700 text-teal-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-teal-700'
              }`}
            >
              <FileDown size={14} /> Dossier
            </button>
            <button
              type="button"
              onClick={() => setShowPlanetModal(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black border transition-all ${
                planetConfig.apiKey || planetConfig.instanceId
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-sky-500/15 border-sky-500/40 text-sky-300 hover:bg-sky-500/25'
              }`}
            >
              <KeyRound size={14} />{' '}
              {activePlanetScene
                ? `Planet Live (${activePlanetScene.dateLabel})`
                : planetConfig.instanceId
                ? 'Planet Trial Active'
                : 'Planet 30-Day Trial'}
            </button>
            <button
              type="button"
              onClick={() => setHudMode(!hudMode)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
                hudMode ? 'bg-slate-800 border-teal-500/40 text-teal-300' : 'bg-slate-900 text-white border-slate-900'
              }`}
            >
              <Eye size={14} /> {hudMode ? 'HUD Dark' : 'Daylight'}
            </button>
          </div>
        </div>

        {/* QUICK BUDGET LINE INSPECTOR (PASTE FROM BUDGET DOC -> INSTANT 3D SITE CHECK) */}
        <form
          onSubmit={handleQuickInspect}
          className={`rounded-3xl p-4 border-2 ${
            hudMode ? 'bg-slate-900/95 border-teal-500/40' : 'bg-teal-50/60 border-teal-300 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-2 mb-2.5">
            <ClipboardPaste size={15} className="text-teal-400" />
            <span className="text-xs font-black uppercase tracking-wider text-teal-400">
              Quick Budget Line Inspector (Paste Project &amp; Location from Budget Document)
            </span>
          {inspection && <div className="my-2 rounded-lg border border-teal-700 p-3 text-xs">
            <p>Budget row · {inspection.state || 'State unspecified'} · {inspection.year || 'Year unspecified'}</p>
            <p>Approved allocation: ₦{Number(inspection.amount ?? 0).toLocaleString('en-NG')} · Released: ₦{Number(inspection.released ?? 0).toLocaleString('en-NG')}</p>
            <p>Enter the project location or coordinates to check the map.</p>
          </div>}
          <p className="my-2 text-xs">Map observations and reported project status require independent field verification.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <input
              type="text"
              aria-label="Budget project name"
              value={quickProjectName}
              onChange={(e) => setQuickProjectName(e.target.value)}
              placeholder="Paste project name (e.g. Renovation of GSS Rigasa Classrooms)"
              className={`md:col-span-4 px-3.5 py-2.5 rounded-xl text-xs font-medium border outline-none focus:ring-2 focus:ring-teal-500 ${
                hudMode ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-900'
              }`}
            />
            <input
              type="text"
              aria-label="Project location or coordinates"
              value={quickLocation}
              onChange={(e) => setQuickLocation(e.target.value)}
              placeholder="Paste school/clinic name, ward, Google Maps link, or GPS (e.g. Rido, Chikun, Kaduna)"
              className={`md:col-span-4 px-3.5 py-2.5 rounded-xl text-xs font-medium border outline-none focus:ring-2 focus:ring-teal-500 ${
                hudMode ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-900'
              }`}
              required
            />
            <input
              type="text"
              aria-label="Approved budget amount in naira"
              value={quickBudget}
              onChange={(e) => setQuickBudget(e.target.value)}
              placeholder="Budget Amount ₦ (optional)"
              className={`md:col-span-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border outline-none focus:ring-2 focus:ring-teal-500 ${
                hudMode ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-900'
              }`}
            />
            <button
              type="submit"
              disabled={inspectingSite}
              className="md:col-span-2 py-2.5 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs shadow-lg flex items-center justify-center gap-1.5 transition-all"
            >
              <Search size={14} /> {inspectingSite ? 'Flying in...' : 'Inspect in 3D'}
            </button>
          </div>

          {inspectedSite && (
            <div className="mt-3 p-3.5 rounded-2xl bg-slate-950/90 border border-amber-500/40 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-black text-amber-300" role="status">
                      Active 3D Inspection: {inspectedSite.title}
                    </p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        inspectedSite.precision === 'exact'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {inspectedSite.precision === 'exact' ? 'High Precision GPS' : 'Approximate · Drag Orange Pin'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    {inspectedSite.locationSource}: {inspectedSite.locationText} ({inspectedSite.lat}, {inspectedSite.lng}) • {buildingCount} 3D buildings loaded
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => captureSiteSnapshot(inspectedSite.title, inspectedSite.lat, inspectedSite.lng)}
                    className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black flex items-center gap-1"
                  >
                    <Camera size={13} /> Capture Snapshot
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareMode(!compareMode)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1"
                  >
                    <Columns2 size={13} /> {compareMode ? 'Close Before/After' : 'Before / After Swipe'}
                  </button>
                  <button
                    type="button"
                    onClick={saveInspectedToProjects}
                    className="px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-black flex items-center gap-1"
                  >
                    <Plus size={13} /> Save &amp; Track Project
                  </button>
                </div>
              </div>

              {/* Candidate Precision Picker (if multiple GRID3 / OSM matches exist) */}
              {locationCandidates.length > 1 && (
                <div className="pt-2 border-t border-slate-800">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                    Refine Exact Location ({locationCandidates.length} Matches Found):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {locationCandidates.map((cand, idx) => {
                      const active =
                        Math.abs(cand.lat - inspectedSite.lat) < 0.0001 &&
                        Math.abs(cand.lng - inspectedSite.lng) < 0.0001;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => focusInspectedLocation(cand, inspectedSite.title)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                            active
                              ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {cand.precision === 'exact' ? '🎯 ' : '📍 '}
                          {cand.label.slice(0, 42)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Live <= 7-Day Sentinel-2 Fresh Capture Strip */}
              <div className="pt-2.5 border-t border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                {loadingFreshCapture ? (
                  <p className="text-[11px] text-teal-300 flex items-center gap-1.5 font-bold">
                    <RefreshCw size={12} className="animate-spin" /> Checking ESA Sentinel-2 live passes (last 7 days)...
                  </p>
                ) : freshCapture?.latest ? (
                  <div className="flex items-center gap-3">
                    {freshCapture.latest.thumbnail && (
                      <img
                        src={freshCapture.latest.thumbnail}
                        alt={`Sentinel-2 capture on ${freshCapture.latest.dateLabel}`}
                        className="w-16 h-12 object-cover rounded-lg border border-teal-500/40 shrink-0"
                      />
                    )}
                    <div className="text-[11px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-emerald-300">
                          Fresh Satellite Pass: {freshCapture.latest.dateLabel} ({freshCapture.latest.daysAgo === 0 ? 'Today' : `${freshCapture.latest.daysAgo}d ago`})
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px]">
                          {freshCapture.latest.cloudCover !== null ? `${freshCapture.latest.cloudCover}% cloud` : 'Sentinel-2 L2A'}
                        </span>
                      </div>
                      <p className="text-slate-400 mt-0.5">
                        10m/px live ESA pass (updated every 5 days) for recent clearing/construction • Use Google HD above for 30–50cm roof detail.
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    {freshCapture?.error || 'No cloud-free Sentinel-2 pass found in the last 14 days for these coordinates.'}
                  </p>
                )}

                <a
                  href={`https://browser.dataspace.copernicus.eu/?zoom=15&lat=${inspectedSite.lat}&lng=${inspectedSite.lng}&datasetId=S2_L2A_CDAS`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0"
                >
                  Open Live 5-Day Sentinel View <ExternalLink size={11} />
                </a>
              </div>
            </div>
          )}
        </form>

        {/* STATE -> LGA -> WARD DRILLDOWN */}
        <div
          className={`rounded-2xl p-3.5 border grid grid-cols-1 md:grid-cols-3 gap-2.5 items-center ${
            hudMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-teal-500 block mb-1">1. State</label>
            <select
              aria-label="Project state"
                  value={activeState}
              onChange={(e) => setActiveState(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl text-xs font-bold border outline-none cursor-pointer ${
                hudMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="">Select State</option>
              {STATES.map((s) => (
                <option key={s} value={s}>{s} State</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-teal-500 block mb-1">
              2. Local Government ({lgaList.length})
            </label>
            <select
              aria-label="Local government area"
                  value={activeLga}
              onChange={(e) => {
                setActiveLga(e.target.value);
                setActiveWard('');
              }}
              className={`w-full px-3 py-2 rounded-xl text-xs font-bold border outline-none cursor-pointer ${
                hudMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="">{activeState ? `All LGAs in ${activeState}` : 'Select a State first'}</option>
              {lgaList.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-teal-500 block mb-1">
              3. Political Ward ({wardList.length})
            </label>
            <select
              aria-label="Ward"
                  value={activeWard}
              onChange={(e) => setActiveWard(e.target.value)}
              disabled={!activeLga}
              className={`w-full px-3 py-2 rounded-xl text-xs font-bold border outline-none cursor-pointer disabled:opacity-50 ${
                hudMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="">{activeLga ? `All Wards in ${activeLga}` : 'Select an LGA first'}</option>
              {wardList.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
        </div>

        {/* MAIN SPLIT: 3D SATELLITE VIEWPORT + SIDE INSPECTOR */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 space-y-3">
            {/* 3D CAMERA & IMAGERY CONTROLS */}
            <div
              className={`rounded-2xl p-3 border flex flex-wrap items-center justify-between gap-2 ${
                hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {Object.entries(BASE_LAYERS).map(([key, cfg]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setBaseLayerKey(key)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                      baseLayerKey === key
                        ? 'bg-teal-500 text-slate-950'
                        : hudMode
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {cfg.name}
                  </button>
                ))}
                {baseLayerKey === 'eox_s2' && (
                  <select
                    aria-label="Sentinel-2 composite year"
                  value={eoxYear}
                    onChange={(e) => setEoxYear(e.target.value)}
                    className="px-2 py-1.5 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[11px] font-bold outline-none"
                  >
                    {['2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018'].map((y) => (
                      <option key={y} value={y} className="text-slate-900">{y}</option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIs3D(!is3D)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black border ${
                    is3D ? 'bg-teal-500/20 border-teal-500/50 text-teal-300' : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  <Box size={12} /> {is3D ? '3D Tilt On' : '2D Flat'}
                </button>
                <button
                  type="button"
                  onClick={() => setShow3DBuildings(!show3DBuildings)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                    show3DBuildings ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  3D Buildings
                </button>
                <button
                  type="button"
                  onClick={() => setEnableTerrain(!enableTerrain)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                    enableTerrain ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300' : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  <Mountain size={12} /> Terrain
                </button>
                <button
                  type="button"
                  onClick={() => setOrbiting(!orbiting)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                    orbiting ? 'bg-teal-500 text-slate-950 border-teal-400' : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <RotateCw size={12} className={orbiting ? 'animate-spin' : ''} /> 360° Orbit
                </button>
                <button
                  type="button"
                  onClick={() => setGlobeView(!globeView)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                    globeView ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-slate-800 border-slate-700 text-sky-300'
                  }`}
                >
                  <Globe size={12} /> 3D Globe
                </button>
                <button
                  type="button"
                  onClick={() => setTourActive(!tourActive)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                    tourActive ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-800 border-slate-700 text-amber-300'
                  }`}
                >
                  {tourActive ? <Square size={11} /> : <Play size={11} />} {tourActive ? 'Stop Tour' : '3D Fly-Over Tour'}
                </button>
                <button
                  type="button"
                  onClick={() => setGodEyeMode(!godEyeMode)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 border border-emerald-400 shadow-sm"
                >
                  <Maximize2 size={12} /> God&rsquo;s Eye Full Screen
                </button>
                <button
                  type="button"
                  onClick={() => setShowLabels(!showLabels)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                    showLabels ? 'bg-slate-800 border-teal-500/40 text-teal-300' : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  Labels
                </button>
              </div>
            </div>

            {/* BEFORE / AFTER SWIPE + GRID3 OVERLAY BAR */}
            <div
              className={`rounded-2xl px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2 ${
                hudMode ? 'bg-slate-900/70 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCompareMode(!compareMode)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                    compareMode
                      ? 'bg-amber-500 text-slate-950 shadow-md'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  <Columns2 size={14} /> {compareMode ? 'Exit Before / After Swipe' : 'Before / After Satellite Swipe'}
                </button>
                {compareMode && (
                  <select
                    aria-label="Esri Wayback release"
                  value={waybackReleaseId}
                    onChange={(e) => setWaybackReleaseId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-bold outline-none"
                  >
                    {waybackReleases.map((r) => (
                      <option key={r.id} value={r.id} className="text-slate-900">
                        Release: {r.label}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => fetch3DBuildingsAt(cursorCoords.lat, cursorCoords.lng)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-teal-300 text-[11px] font-bold"
                >
                  Scan 3D Buildings Here
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 mr-1">GRID3:</span>
                <button
                  type="button"
                  onClick={() => setShowGrid3Layer((p) => ({ ...p, schools: !p.schools }))}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border ${
                    showGrid3Layer.schools ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  <School size={11} /> Schools
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid3Layer((p) => ({ ...p, health: !p.health }))}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border ${
                    showGrid3Layer.health ? 'bg-rose-500/20 border-rose-500/50 text-rose-400' : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  <HeartPulse size={11} /> Clinics
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid3Layer((p) => ({ ...p, water: !p.water }))}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border ${
                    showGrid3Layer.water ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400' : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  <Droplets size={11} /> Water
                </button>
              </div>
            </div>

            {/* 3D SATELLITE VIEWPORT + GOD'S EYE FULL-SCREEN COMMAND MODE + SYNCED BEFORE/AFTER SWIPE */}
            <div
              className={
                godEyeMode
                  ? 'fixed inset-0 z-[1100] bg-slate-950 select-none'
                  : 'relative rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl h-[500px] md:h-[580px] select-none'
              }
            >
              {/* MAIN 3D CURRENT MAP */}
              <div ref={mainContainerRef} role="region" aria-label="Interactive project map" className={`w-full h-full ${pinDropMode ? 'cursor-crosshair' : ''}`} />

              {/* TACTICAL GOD'S EYE TARGET RETICLE & CORNER BRACKETS (FULL-SCREEN COMMAND MODE) */}
              {godEyeMode && (
                <>
                  <div className="pointer-events-none absolute inset-4 z-20">
                    <span className="absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 border-teal-400/70" />
                    <span className="absolute top-0 right-0 w-7 h-7 border-t-2 border-r-2 border-teal-400/70" />
                    <span className="absolute bottom-0 left-0 w-7 h-7 border-b-2 border-l-2 border-teal-400/70" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 border-teal-400/70" />
                  </div>
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20">
                    <div className="relative w-14 h-14">
                      <span className="absolute inset-x-0 top-1/2 h-px bg-teal-400/45" />
                      <span className="absolute inset-y-0 left-1/2 w-px bg-teal-400/45" />
                      <span className="absolute inset-3 rounded-full border border-teal-400/60" />
                    </div>
                  </div>

                  {/* FLOATING TOP-RIGHT GOD'S EYE COMMAND CONTROLS */}
                  <div className="absolute top-4 right-4 z-30 flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setGlobeView(!globeView)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border backdrop-blur flex items-center gap-1.5 ${
                        globeView ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-slate-950/85 text-sky-300 border-sky-500/40 hover:bg-slate-900'
                      }`}
                    >
                      <Globe size={13} /> 3D Globe
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrbiting(!orbiting)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border backdrop-blur flex items-center gap-1.5 ${
                        orbiting ? 'bg-teal-500 text-slate-950 border-teal-400' : 'bg-slate-950/85 text-teal-300 border-teal-500/40 hover:bg-slate-900'
                      }`}
                    >
                      <RotateCw size={13} className={orbiting ? 'animate-spin' : ''} /> 360° Orbit
                    </button>
                    <button
                      type="button"
                      onClick={() => setTourActive(!tourActive)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border backdrop-blur flex items-center gap-1.5 ${
                        tourActive ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-950/85 text-amber-300 border-amber-500/40 hover:bg-slate-900'
                      }`}
                    >
                      {tourActive ? <Square size={12} /> : <Play size={12} />} {tourActive ? 'Stop Tour' : 'Fly-Over Tour'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        captureSiteSnapshot(
                          inspectedSite?.title || selectedProject?.title || 'Gods Eye Target',
                          cursorCoords.lat,
                          cursorCoords.lng
                        )
                      }
                      className="px-3 py-1.5 rounded-xl text-xs font-black bg-slate-950/85 hover:bg-slate-900 text-sky-300 border border-sky-500/40 backdrop-blur flex items-center gap-1.5"
                    >
                      <Camera size={13} /> Snapshot
                    </button>
                    <button
                      type="button"
                      onClick={() => setGodEyeMode(false)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-red-500 hover:bg-red-400 text-white shadow-lg flex items-center gap-1.5"
                    >
                      <Minimize2 size={13} /> Exit God&rsquo;s Eye (ESC)
                    </button>
                  </div>

                  {/* FLOATING BOTTOM-LEFT TARGET DOSSIER CARD */}
                  {(inspectedSite || selectedProject || tourLabel) && (
                    <div className="absolute bottom-5 left-5 z-30 max-w-sm bg-slate-950/90 backdrop-blur border border-teal-500/40 rounded-2xl p-3.5 shadow-2xl space-y-1">
                      <div className="font-mono text-[10px] uppercase tracking-widest text-teal-400 font-bold">
                        {tourActive ? `AUTO FLY-OVER · ${tourLabel}` : "GOD'S EYE ACTIVE TARGET"}
                      </div>
                      <div className="text-sm font-black text-white leading-snug">
                        {selectedProject?.title || inspectedSite?.title || 'Nigeria Civic Surveillance'}
                      </div>
                      <div className="font-mono text-[11px] text-slate-300">
                        {cursorCoords.lat.toFixed(6)}°N, {cursorCoords.lng.toFixed(6)}°E · Z{cursorCoords.zoom} · Tilt {cursorCoords.pitch}°
                      </div>
                      {freshCapture?.latest && (
                        <div className="font-mono text-[10px] text-emerald-300 pt-1">
                          Latest Sentinel-2 Pass: {freshCapture.latest.dateLabel} ({freshCapture.latest.daysAgo}d ago · {freshCapture.latest.cloudCover ?? 0}% cloud)
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* SYNCED HISTORICAL WAYBACK "BEFORE" LAYER (CLIPPED BY SLIDER) */}
              {compareMode && (
                <>
                  <div
                    ref={beforeContainerRef}
                    inert=""
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                  />
                  {/* VERTICAL DIVIDER LINE */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-teal-400 shadow-[0_0_12px_rgba(20,184,166,0.9)] pointer-events-none z-20"
                    style={{ left: `${splitPct}%` }}
                  />
                  {/* LABELS FOR BEFORE & AFTER */}
                  <div className="absolute top-14 left-14 z-20 bg-amber-500 text-slate-950 px-2.5 py-1 rounded-lg text-[11px] font-black shadow-lg pointer-events-none">
                    BEFORE: Esri Wayback · Release {activeWaybackLabel} · Capture date unavailable
                  </div>
                  <div className="absolute top-14 right-4 z-20 bg-teal-500 text-slate-950 px-2.5 py-1 rounded-lg text-[11px] font-black shadow-lg pointer-events-none">
                    AFTER: {BASE_LAYERS[baseLayerKey]?.name || "Selected basemap"} · Capture date unavailable
                  </div>
                  {/* DRAGGABLE RANGE SLIDER AT BOTTOM */}
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 bg-slate-950/90 border border-teal-500/50 px-4 py-2 rounded-2xl flex items-center gap-3 shadow-2xl w-[86%] max-w-md">
                    <span className="text-[10px] font-black text-amber-300 shrink-0">BEFORE</span>
                    <input
                      type="range"
                      aria-label="Before and after imagery split"
                      min="5"
                      max="95"
                      value={splitPct}
                      onChange={(e) => setSplitPct(Number(e.target.value))}
                      className="w-full accent-teal-400 cursor-ew-resize"
                    />
                    <span className="text-[10px] font-black text-teal-300 shrink-0">AFTER</span>
                  </div>
                </>
              )}

              {/* HUD TELEMETRY BAR */}
              <div className="pointer-events-none absolute top-3 left-14 z-20 flex flex-wrap items-center gap-2">
                <div className="bg-slate-950/85 backdrop-blur border border-teal-500/40 text-teal-300 px-3 py-1 rounded-xl font-mono text-[11px] font-bold shadow-lg flex items-center gap-2">
                  <Compass size={13} className="text-teal-400" />
                  <span>
                    {godEyeMode ? "GOD'S EYE | " : ''}
                    {cursorCoords.lat.toFixed(5)}°N, {cursorCoords.lng.toFixed(5)}°E | Z{cursorCoords.zoom} | Tilt {cursorCoords.pitch}°
                  </span>
                </div>
                {tourActive && tourLabel && !godEyeMode && (
                  <div className="bg-amber-500/90 text-slate-950 px-3 py-1 rounded-xl text-[11px] font-black shadow-lg">
                    Tour: {tourLabel}
                  </div>
                )}
                {loadingGeo && (
                  <div className="bg-slate-950/85 backdrop-blur border border-sky-500/40 text-sky-300 px-3 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5">
                    <RefreshCw size={12} className="animate-spin" /> {loadingGeo}
                  </div>
                )}
              </div>

              {/* QUICK EXTERNAL 3D / STREET VIEW BAR */}
              <div className="absolute bottom-4 right-3 z-20 flex flex-wrap items-center gap-1.5">
                <a
                  href={`https://www.google.com/maps/@${cursorCoords.lat},${cursorCoords.lng},19z/data=!3m1!1e3`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-slate-950/90 hover:bg-slate-900 text-sky-300 border border-sky-500/40 px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow-lg flex items-center gap-1"
                >
                  Google Maps HD <ExternalLink size={11} />
                </a>
                <a
                  href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${cursorCoords.lat},${cursorCoords.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-slate-950/90 hover:bg-slate-900 text-amber-300 border border-amber-500/40 px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow-lg flex items-center gap-1"
                >
                  Street View <ExternalLink size={11} />
                </a>
                <a
                  href={`https://earth.google.com/web/@${cursorCoords.lat},${cursorCoords.lng},220a,600d,35y,0h,60t,0r`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-slate-950/90 hover:bg-slate-900 text-teal-300 border border-teal-500/40 px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow-lg flex items-center gap-1"
                >
                  Google Earth 3D <ExternalLink size={11} />
                </a>
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR: PROJECT INSPECTOR & LIST */}
          <div className="lg:col-span-4 space-y-4">
            {/* MINI KPI ROW */}
            <div className="grid grid-cols-3 gap-2">
              <div className={`p-3 rounded-2xl border ${hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <p className="text-[9px] font-black uppercase text-slate-400">Projects</p>
                <p className="text-lg font-black">{projects.length}</p>
              </div>
              <div className={`p-3 rounded-2xl border ${hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <p className="text-[9px] font-black uppercase text-slate-400">Approved</p>
                <p className="text-lg font-black text-teal-400">{formatShortCurrency(stats.totalApproved)}</p>
              </div>
              <div className={`p-3 rounded-2xl border ${hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <p className="text-[9px] font-black uppercase text-slate-400">Red Flags</p>
                <p className={`text-lg font-black ${stats.flaggedCount > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {stats.flaggedCount}
                </p>
              </div>
            </div>

            {selectedProject ? (
              <div
                className={`rounded-3xl p-5 border space-y-4 ${
                  hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${STATUS_META[selectedProject.status]?.bg}`}>
                      {STATUS_META[selectedProject.status]?.label}
                    </span>
                    <h3 className="font-black text-base mt-1.5 leading-snug">{selectedProject.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {selectedProject.state} State{selectedProject.lga ? `, ${selectedProject.lga} LGA` : ''}
                      {selectedProject.ward ? ` (${selectedProject.ward} Ward)` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close project details"
                    onClick={() => setSelectedId(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                  >
                    <X size={16} />
                  </button>
                </div>

                {getRedFlags(selectedProject).length > 0 && (
                  <div className="p-3 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-300 space-y-1">
                    <div className="text-xs font-black flex items-center gap-1.5">
                      <ShieldAlert size={14} /> Red Flag Alert
                    </div>
                    {getRedFlags(selectedProject).map((f, i) => (
                      <p key={i} className="text-[11px]">{f}</p>
                    ))}
                  </div>
                )}

                <div className={`p-3.5 rounded-2xl border ${hudMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Approved: {formatShortCurrency(selectedProject.approved)}</span>
                    <span className="text-teal-400">Released: {formatShortCurrency(selectedProject.released)}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-teal-400"
                      style={{
                        width: `${Math.min(
                          100,
                          selectedProject.approved > 0 ? (selectedProject.released / selectedProject.approved) * 100 : 0
                        )}%`
                      }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-400">Project Status:</label>
                  <select
                    aria-label="Reported project status"
                    value={selectedProject.status}
                    onChange={(e) => updateProject(selectedProject.id, { status: e.target.value })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border outline-none ${
                      hudMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    {Object.entries(STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black flex items-center gap-1.5">
                      <Sparkles size={13} className="text-teal-400" /> Evidence Checklist
                    </span>
                    <span className="text-xs font-black text-teal-400">
                      {computeConfidence(selectedProject.checks)}%
                    </span>
                  </div>
                  {[
                    { key: 'structureVisible', label: 'Building or work visible in 3D / satellite view' },
                    { key: 'waybackChange', label: 'Visible change observed in comparison imagery' },
                    { key: 'notDuplicate', label: 'Checked nearby GRID3 / OSM facilities (not duplicate)' },
                    { key: 'photoAttached', label: 'Field photo or document evidence attached' },
                    { key: 'communityConfirmed', label: 'Community member confirmed on the ground' }
                  ].map((item) => (
                    <label
                      key={item.key}
                      className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer ${
                        hudMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(selectedProject.checks?.[item.key])}
                        onChange={() => toggleProjectCheck(selectedProject.id, item.key)}
                        className="rounded text-teal-500"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => checkNearbyOsm(selectedProject.lat, selectedProject.lng)}
                    disabled={loadingOsm}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                  >
                    <Search size={13} /> {loadingOsm ? 'Scanning...' : 'Nearby Facilities'}
                  </button>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-bold"
                  >
                    <Camera size={13} /> Photo
                  </button>
                </div>

                {nearbyOsm && (
                  <div className={`p-3 rounded-xl border text-xs ${hudMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    {nearbyOsm.error ? (
                      <p className="text-amber-400">{nearbyOsm.error}</p>
                    ) : (
                      <>
                        <p className="font-bold text-teal-400 mb-1">
                          Found {nearbyOsm.count} facility(ies) within 2km:
                        </p>
                        {nearbyOsm.items.length === 0 ? (
                          <p className="text-slate-400">No nearby schools, clinics, or wells were returned by the selected map sources within 2 km.</p>
                        ) : (
                          <ul className="space-y-1 text-[11px] text-slate-300">
                            {nearbyOsm.items.map((it) => (
                              <li key={it.id}>• {it.name} ({it.type})</li>
                            ))}
                          </ul>
                        )}
                      </>
                    )}
                  </div>
                )}

                {selectedProject.photos?.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {selectedProject.photos.map((ph) => (
                      <img key={ph.id} src={ph.dataUrl} alt={ph.name} className="w-full h-16 object-cover rounded-xl border border-slate-700" />
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => deleteProject(selectedProject.id)}
                  className="w-full py-2 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Trash2 size={13} /> Delete Project
                </button>
              </div>
            ) : (
              <div
                className={`rounded-3xl p-5 border flex flex-col max-h-[530px] ${
                  hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-black text-sm">Tracked Projects ({projects.length})</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        state: activeState,
                        lga: activeLga,
                        ward: activeWard,
                        lat: cursorCoords.lat,
                        lng: cursorCoords.lng
                      }));
                      setShowAddForm(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500 text-slate-950 text-[11px] font-black"
                  >
                    <Plus size={12} /> Add
                  </button>
                </div>

                {nearbyOsm && !selectedProject && (
                  <div className="mb-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <p className="font-bold text-teal-400 mb-1">
                      Nearby Mapped Facilities ({nearbyOsm.count || 0}):
                    </p>
                    {(nearbyOsm.items || []).slice(0, 4).map((it) => (
                      <p key={it.id} className="text-[11px] text-slate-300">• {it.name} ({it.type})</p>
                    ))}
                  </div>
                )}

                {projects.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-3">
                    <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center mb-3">
                      <MapPin size={24} />
                    </div>
                    <h4 className="font-black text-sm">Paste a budget line above to inspect in 3D</h4>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      Enter any project name and location from a state budget PDF (for example, a school, clinic, or road in Kaduna) to zoom straight into 3D building view and swipe Before vs. After satellite imagery.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 overflow-y-auto pr-1">
                    {projects.map((p) => {
                      const flags = getRedFlags(p);
                      const conf = computeConfidence(p.checks);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedId(p.id);
                            setNearbyOsm(null);
                            if (mapRef.current) {
                              mapRef.current.flyTo({ center: [p.lng, p.lat], zoom: 17.8, pitch: is3D ? 60 : 0, bearing: -25, duration: 1100 });
                            }
                            fetch3DBuildingsAt(p.lat, p.lng);
                          }}
                          className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                            hudMode
                              ? 'bg-slate-950/70 border-slate-800 hover:border-teal-500/50'
                              : 'bg-slate-50 border-slate-200 hover:border-teal-500'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${STATUS_META[p.status]?.bg}`}>
                              {STATUS_META[p.status]?.label}
                            </span>
                            <span className="text-[10px] font-bold text-teal-400">{conf}% of evidence checks marked</span>
                          </div>
                          <p className="font-bold text-xs leading-snug">{p.title}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {p.state}{p.lga ? ` • ${p.lga}` : ''}{p.ward ? ` • ${p.ward}` : ''}
                          </p>
                          <div className="flex items-center justify-between mt-2 text-[11px]">
                            <span className="font-bold text-slate-300">{formatShortCurrency(p.approved)}</span>
                            {flags.length > 0 && (
                              <span className="inline-flex items-center gap-1 text-red-400 font-bold">
                                <AlertTriangle size={11} /> {flags.length} {flags.length === 1 ? "flag" : "flags"}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ADD PROJECT MODAL */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[1200] flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 w-full max-w-xl rounded-[28px] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MapPin size={18} className="text-teal-400" />
                <h3 className="font-black text-base">Pin New Public Project (3D)</h3>
              </div>
              <button type="button" aria-label="Close project form" onClick={() => setShowAddForm(false)} className="p-1.5 hover:bg-white/10 rounded-xl">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="p-6 space-y-3.5 overflow-y-auto">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Project Title</label>
                <input
                  type="text"
                  required
                  aria-label="Project title"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g. Construction of 6-Classroom Block at GSS Rigasa"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Sector</label>
                  <select
                    aria-label="Project sector"
                  value={draft.sector}
                    onChange={(e) => setDraft({ ...draft, sector: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none"
                  >
                    {SECTORS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Status</label>
                  <select
                    aria-label="Reported status"
                  value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none"
                  >
                    {Object.entries(STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">State</label>
                  <select
                    aria-label="Project state"
                  value={draft.state}
                    onChange={(e) => setDraft({ ...draft, state: e.target.value })}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="" disabled>Select State</option>
                    {STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">LGA</label>
                  <input
                    type="text"
                    aria-label="Project local government area"
                  value={draft.lga}
                    onChange={(e) => setDraft({ ...draft, lga: e.target.value })}
                    placeholder="e.g. Igabi"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Ward</label>
                  <input
                    type="text"
                    aria-label="Project ward"
                  value={draft.ward}
                    onChange={(e) => setDraft({ ...draft, ward: e.target.value })}
                    placeholder="e.g. Rigasa"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    aria-label="Project latitude"
                  value={draft.lat}
                    onChange={(e) => setDraft({ ...draft, lat: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    aria-label="Project longitude"
                  value={draft.lng}
                    onChange={(e) => setDraft({ ...draft, lng: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Approved Budget (₦)</label>
                  <input
                    type="number"
                    min="0"
                    aria-label="Approved budget in naira"
                  value={draft.approved}
                    onChange={(e) => setDraft({ ...draft, approved: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Amount Released (₦)</label>
                  <input
                    type="number"
                    min="0"
                    aria-label="Amount released in naira"
                  value={draft.released}
                    onChange={(e) => setDraft({ ...draft, released: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black flex items-center gap-1.5"
                >
                  <CheckCircle2 size={14} className="text-teal-400" /> Save Project Pin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PLANET 30-DAY FREE TRIAL & DAILY SATELLITE API MODAL */}
      {showPlanetModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[1250] flex items-center justify-center p-4">
          <div className="bg-slate-900 text-slate-100 border border-teal-500/40 w-full max-w-xl rounded-[28px] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Satellite size={18} className="text-sky-400" />
                <div>
                  <h3 className="font-black text-base">Connect Planet 30-Day Trial / Daily Satellite API</h3>
                  <p className="text-[11px] text-slate-400">
                    Stream PlanetScope (3m daily), SkySat (50cm), or Planet Insights WMS layers onto Eagle Eye
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPlanetModal(false)}
                className="p-1.5 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveAndSearchPlanet} className="p-6 space-y-4 overflow-y-auto text-xs">
              {/* Step-by-step quick signup card */}
              <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/30 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-sky-300 uppercase tracking-wider text-[11px]">
                    How to Activate Your Free 30-Day Trial (No Credit Card)
                  </span>
                  <a
                    href="https://www.planet.com/products/planet-insights-platform/"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-[11px] inline-flex items-center gap-1"
                  >
                    1. Sign Up on Planet <ExternalLink size={11} />
                  </a>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-slate-300 leading-relaxed">
                  <li>Click <strong>Sign Up on Planet</strong> above and register with your organization email, then verify your inbox.</li>
                  <li>
                    Log in to <a href="https://insights.planet.com/" target="_blank" rel="noreferrer" className="text-sky-300 underline">insights.planet.com</a>. For instant live map streaming on the 30-day trial, open <strong>Configuration Utility</strong>, create a configuration, and copy its <strong>Instance ID</strong> below.
                  </li>
                  <li>
                    Or, if you have a <strong>Planet API Key (PLAK...)</strong> with PlanetScope/NGO quota, paste it below to search daily 3m and 50cm captures.
                  </li>
                </ol>
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1">
                  Option A: Planet Insights / Sentinel Hub Instance ID (Recommended for 30-Day Free Trial)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={planetConfig.instanceId}
                    onChange={(e) => setPlanetConfig({ ...planetConfig, instanceId: e.target.value })}
                    placeholder="e.g. a1b2c3d4-e5f6-7890-abcd-1234567890ef"
                    className="sm:col-span-2 px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl font-mono text-xs text-white outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    value={planetConfig.layerName}
                    onChange={(e) => setPlanetConfig({ ...planetConfig, layerName: e.target.value })}
                    placeholder="Layer (TRUE-COLOR)"
                    className="px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl font-mono text-xs text-white outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1">
                  Option B: Planet Data API Key (PLAK... for Daily 3m PlanetScope / 50cm SkySat)
                </label>
                <input
                  type="password"
                  value={planetConfig.apiKey}
                  onChange={(e) => setPlanetConfig({ ...planetConfig, apiKey: e.target.value })}
                  placeholder="Paste PLAK... API key (stored only in your browser)"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl font-mono text-xs text-white outline-none focus:border-teal-400"
                />
              </div>

              {planetError && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 leading-relaxed">
                  {planetError}
                </div>
              )}

              {planetScenes.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-black text-teal-300">
                    Recent Planet Captures at ({(inspectedSite?.lat ?? cursorCoords.lat).toFixed(4)}, {(inspectedSite?.lng ?? cursorCoords.lng).toFixed(4)}):
                  </p>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {planetScenes.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => {
                          setActivePlanetScene(sc);
                          showToast(`Streaming ${sc.resLabel} (${sc.dateLabel}) on 3D map`);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl border flex items-center justify-between ${
                          activePlanetScene?.id === sc.id
                            ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span className="font-bold">{sc.dateLabel} · {sc.resLabel}</span>
                        <span className="font-mono text-[10px] text-emerald-300">{sc.daysAgo}d ago · {sc.cloud}% cloud</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setPlanetConfig({ apiKey: '', instanceId: '', layerName: 'TRUE-COLOR' });
                    setActivePlanetScene(null);
                    setPlanetScenes([]);
                    setPlanetError('');
                    localStorage.removeItem(PLANET_CONFIG_STORAGE_KEY);
                    if (baseLayerKey === 'planet_wms') setBaseLayerKey('google_hybrid');
                    showToast('Planet layer disconnected');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                >
                  Clear / Disconnect
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPlanetModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={loadingPlanet}
                    className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black"
                  >
                    {loadingPlanet ? 'Connecting...' : 'Connect & Load Imagery'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
