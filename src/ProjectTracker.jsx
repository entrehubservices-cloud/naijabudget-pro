import React, { useState, useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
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
  Camera
} from 'lucide-react';
import {
  STATES,
  NIGERIA_STATE_CENTERS,
  KADUNA_LGAS,
  FISCAL_YEARS,
  formatCurrency,
  formatShortCurrency,
  parseCurrency
} from './sample-data';

const PROJECTS_STORAGE_KEY = 'naijabudget_projects_v1';

const GRID3_BASE = 'https://services3.arcgis.com/BU6Aadhn6tbBEdyk/arcgis/rest/services';
const WAYBACK_CONFIG_URL = 'https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json';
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
  esri_sat: {
    name: 'Satellite (Current)',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics',
    maxZoom: 19
  },
  wayback_before: {
    name: 'Wayback Satellite (Before)',
    url: 'https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/{release}/{z}/{y}/{x}',
    attribution: 'Esri World Imagery Wayback',
    maxZoom: 19
  },
  eox_s2: {
    name: 'Sentinel-2 Yearly (EOX)',
    url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-{year}_3857/default/g/{z}/{y}/{x}.jpg',
    attribution: 'Sentinel-2 cloudless by EOX IT Services GmbH (Copernicus data)',
    maxZoom: 14
  },
  nasa_lights: {
    name: 'Night Lights (NASA VIIRS)',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_DayNightBand_At_Sensor_Radiance/default/2025-11-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg',
    attribution: 'Imagery provided by NASA GIBS (ESDIS)',
    maxZoom: 8
  },
  osm: {
    name: 'Street Map (OSM)',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }
};

const DEFAULT_WAYBACK_RELEASES = [
  { id: '3692', label: '2026-11 (Latest)' },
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
    flags.push(`${pct.toFixed(0)}% released while status is ${STATUS_META[project.status]?.label || project.status}`);
  }
  if (project.expectedEnd && project.status !== 'completed') {
    const end = new Date(project.expectedEnd);
    if (!isNaN(end.getTime()) && end < new Date()) {
      flags.push(`Overdue (expected ${project.expectedEnd})`);
    }
  }
  if (computeConfidence(project.checks) < 40 && project.released > 0) {
    flags.push('Low remote verification score');
  }
  return flags;
}

function makePinIcon(color, selected) {
  const size = selected ? 20 : 14;
  return L.divIcon({
    className: 'nbp-custom-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 0 0 ${selected ? '4px rgba(20,184,166,0.45)' : '1px rgba(15,23,42,0.4)'},0 3px 10px rgba(0,0,0,0.45);"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2]
  });
}

function parseCoordsInput(text) {
  const clean = (text || '').trim().replace(/^geo:/i, '');
  const match = clean.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const lat = parseFloat(match[1]);
  const lng = parseFloat(match[2]);
  if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
    return { lat, lng };
  }
  return null;
}

export default function ProjectTracker() {
  // Projects state (clean start, zero fake demo projects)
  const [projects, setProjects] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  // Navigation & drill-down state
  const [activeState, setActiveState] = useState('Kaduna');
  const [activeLga, setActiveLga] = useState('');
  const [activeWard, setActiveWard] = useState('');
  const [lgaList, setLgaList] = useState(KADUNA_LGAS);
  const [wardList, setWardList] = useState([]);
  const [loadingGeo, setLoadingGeo] = useState('');

  // Map & HUD state
  const [hudMode, setHudMode] = useState(true);
  const [baseLayerKey, setBaseLayerKey] = useState('esri_sat');
  const [showLabels, setShowLabels] = useState(true);
  const [eoxYear, setEoxYear] = useState('2025');
  const [waybackReleases, setWaybackReleases] = useState(DEFAULT_WAYBACK_RELEASES);
  const [waybackReleaseId, setWaybackReleaseId] = useState('32337');
  const [showGrid3Layer, setShowGrid3Layer] = useState({ schools: false, health: false, water: false });
  const [cursorCoords, setCursorCoords] = useState({ lat: 10.5105, lng: 7.4165, zoom: 8 });

  // Search & Pin-drop mode
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [pinDropMode, setPinDropMode] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [nearbyOsm, setNearbyOsm] = useState(null);
  const [loadingOsm, setLoadingOsm] = useState(false);
  const [toast, setToast] = useState('');

  // New Project Draft
  const [draft, setDraft] = useState({
    title: '',
    sector: 'Education',
    state: 'Kaduna',
    lga: '',
    ward: '',
    lat: 10.5105,
    lng: 7.4165,
    mda: 'Ministry of Education',
    contractor: '',
    budgetYear: 2026,
    approved: 0,
    released: 0,
    expectedEnd: '',
    status: 'ongoing',
    notes: ''
  });

  // Leaflet refs
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const baseTileRef = useRef(null);
  const labelTileRef = useRef(null);
  const boundaryLayerRef = useRef(null);
  const wardLayerRef = useRef(null);
  const facilityLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const importInputRef = useRef(null);
  const photoInputRef = useRef(null);
  const wardFeaturesCacheRef = useRef([]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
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

  // Persist projects
  useEffect(() => {
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // ignore
    }
  }, [projects]);

  // Load Esri Wayback release list once
  useEffect(() => {
    let active = true;
    fetch(WAYBACK_CONFIG_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const entries = Object.entries(data)
          .map(([id, item]) => {
            const match = (item.itemTitle || '').match(/(\d{4}-\d{2}-\d{2})/);
            return { id, date: match ? match[1] : '', label: match ? `${match[1]}` : item.itemTitle };
          })
          .filter((e) => e.date)
          .sort((a, b) => b.date.localeCompare(a.date));

        // Pick one release per year (most recent in each year) for a clean selector
        const byYear = [];
        const seenYears = new Set();
        for (const e of entries) {
          const yr = e.date.slice(0, 4);
          if (!seenYears.has(yr)) {
            seenYears.add(yr);
            byYear.push({ id: e.id, label: `${e.date}` });
          }
        }
        if (byYear.length > 0) {
          setWaybackReleases(byYear);
          const yr2022 = byYear.find((r) => r.label.startsWith('2022')) || byYear[Math.min(3, byYear.length - 1)];
          if (yr2022) setWaybackReleaseId(yr2022.id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [10.5105, 7.4165],
      zoom: 8,
      zoomControl: true
    });

    mapRef.current = map;
    boundaryLayerRef.current = L.layerGroup().addTo(map);
    wardLayerRef.current = L.layerGroup().addTo(map);
    facilityLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    map.on('mousemove', (e) => {
      setCursorCoords({
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5)),
        zoom: map.getZoom()
      });
    });

    map.on('zoomend', () => {
      const c = map.getCenter();
      setCursorCoords({
        lat: Number(c.lat.toFixed(5)),
        lng: Number(c.lng.toFixed(5)),
        zoom: map.getZoom()
      });
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Click on map to drop pin when pinDropMode is active
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const onClick = (e) => {
      if (!pinDropMode) return;
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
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
      showToast(`Pinned location: ${lat}, ${lng}`);
    };

    map.on('click', onClick);
    return () => {
      map.off('click', onClick);
    };
  }, [pinDropMode, activeState, activeLga, activeWard]);

  // Update Base Tile Layer & Place Labels Overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (baseTileRef.current) {
      map.removeLayer(baseTileRef.current);
      baseTileRef.current = null;
    }

    const cfg = BASE_LAYERS[baseLayerKey] || BASE_LAYERS.esri_sat;
    let url = cfg.url;
    if (baseLayerKey === 'wayback_before') {
      url = url.replace('{release}', waybackReleaseId || '32337');
    } else if (baseLayerKey === 'eox_s2') {
      url = url.replace('{year}', eoxYear || '2025');
    }

    baseTileRef.current = L.tileLayer(url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom
    }).addTo(map);
    baseTileRef.current.bringToBack();

    if (labelTileRef.current) {
      map.removeLayer(labelTileRef.current);
      labelTileRef.current = null;
    }

    if (showLabels && baseLayerKey !== 'osm') {
      labelTileRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19, opacity: 0.9 }
      ).addTo(map);
    }
  }, [baseLayerKey, showLabels, waybackReleaseId, eoxYear]);

  // Fetch live LGA & Ward boundaries from GRID3 when State changes
  useEffect(() => {
    const map = mapRef.current;
    if (!activeState) return;

    const center = NIGERIA_STATE_CENTERS[activeState] || [9.082, 8.6753];
    if (map) {
      map.flyTo(center, 8, { duration: 0.9 });
    }

    setActiveLga('');
    setActiveWard('');
    setWardList([]);
    wardFeaturesCacheRef.current = [];
    if (boundaryLayerRef.current) boundaryLayerRef.current.clearLayers();
    if (wardLayerRef.current) wardLayerRef.current.clearLayers();
    if (facilityLayerRef.current) facilityLayerRef.current.clearLayers();

    if (activeState === 'Kaduna') {
      setLgaList(KADUNA_LGAS);
    } else {
      setLgaList([]);
    }

    const controller = new AbortController();
    setLoadingGeo(`Loading ${activeState} LGAs from GRID3...`);

    const stateEsc = activeState.replace(/'/g, "''");
    const lgaUrl = `${GRID3_BASE}/NGA_LGA_Boundaries_2/FeatureServer/0/query?where=${encodeURIComponent(
      `statename='${stateEsc}'`
    )}&outFields=lganame,statename&returnGeometry=true&maxAllowableOffset=0.002&outSR=4326&f=geojson`;

    fetch(lgaUrl, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((geo) => {
        if (!geo || !Array.isArray(geo.features) || geo.features.length === 0) return;
        const names = Array.from(
          new Set(geo.features.map((f) => f.properties?.lganame).filter(Boolean))
        ).sort();
        if (names.length > 0) setLgaList(names);

        if (boundaryLayerRef.current) {
          boundaryLayerRef.current.clearLayers();
          const layer = L.geoJSON(geo, {
            style: {
              color: '#14b8a6',
              weight: 1.6,
              fillColor: '#14b8a6',
              fillOpacity: 0.06
            },
            onEachFeature: (feature, lyr) => {
              const name = feature.properties?.lganame || 'LGA';
              lyr.bindTooltip(`${name} LGA`, { sticky: true });
              lyr.on('click', () => {
                setActiveLga(name);
              });
            }
          }).addTo(boundaryLayerRef.current);

          if (map && layer.getBounds().isValid()) {
            map.fitBounds(layer.getBounds(), { padding: [24, 24] });
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoadingGeo(''));

    return () => controller.abort();
  }, [activeState]);

  // Fetch live Wards from GRID3 when LGA changes
  useEffect(() => {
    const map = mapRef.current;
    if (!activeState || !activeLga) {
      setWardList([]);
      if (wardLayerRef.current) wardLayerRef.current.clearLayers();
      return;
    }

    const controller = new AbortController();
    setLoadingGeo(`Loading ${activeLga} wards from GRID3...`);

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
        const wards = Array.from(
          new Set(geo.features.map((f) => f.properties?.ward).filter(Boolean))
        ).sort();
        setWardList(wards);

        if (wardLayerRef.current) {
          wardLayerRef.current.clearLayers();
          const layer = L.geoJSON(geo, {
            style: (feature) => ({
              color: feature.properties?.ward === activeWard ? '#f59e0b' : '#38bdf8',
              weight: feature.properties?.ward === activeWard ? 3 : 1.5,
              fillColor: feature.properties?.ward === activeWard ? '#f59e0b' : '#38bdf8',
              fillOpacity: feature.properties?.ward === activeWard ? 0.2 : 0.08
            }),
            onEachFeature: (feature, lyr) => {
              const wName = feature.properties?.ward || 'Ward';
              lyr.bindTooltip(`Ward: ${wName}`, { sticky: true });
              lyr.on('click', () => {
                setActiveWard(wName);
              });
            }
          }).addTo(wardLayerRef.current);

          if (map && layer.getBounds().isValid()) {
            map.fitBounds(layer.getBounds(), { padding: [28, 28] });
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoadingGeo(''));

    return () => controller.abort();
  }, [activeState, activeLga]);

  // Highlight selected Ward & zoom to it
  useEffect(() => {
    const map = mapRef.current;
    if (!activeWard || !wardFeaturesCacheRef.current.length || !wardLayerRef.current) return;

    const match = wardFeaturesCacheRef.current.find((f) => f.properties?.ward === activeWard);
    if (!match) return;

    wardLayerRef.current.clearLayers();
    const allLayer = L.geoJSON(
      { type: 'FeatureCollection', features: wardFeaturesCacheRef.current },
      {
        style: (feature) => ({
          color: feature.properties?.ward === activeWard ? '#f59e0b' : '#38bdf8',
          weight: feature.properties?.ward === activeWard ? 3.2 : 1.2,
          fillColor: feature.properties?.ward === activeWard ? '#f59e0b' : '#38bdf8',
          fillOpacity: feature.properties?.ward === activeWard ? 0.22 : 0.05
        }),
        onEachFeature: (feature, lyr) => {
          const wName = feature.properties?.ward || 'Ward';
          lyr.bindTooltip(`Ward: ${wName}`, { sticky: true });
          lyr.on('click', () => setActiveWard(wName));
        }
      }
    ).addTo(wardLayerRef.current);

    const targetLayer = L.geoJSON(match);
    if (map && targetLayer.getBounds().isValid()) {
      map.fitBounds(targetLayer.getBounds(), { padding: [36, 36] });
    }
    void allLayer;
  }, [activeWard]);

  // Load GRID3 existing facilities (Schools, Health, Water) for active State / LGA
  useEffect(() => {
    if (!facilityLayerRef.current) return;
    facilityLayerRef.current.clearLayers();

    const anyOn = showGrid3Layer.schools || showGrid3Layer.health || showGrid3Layer.water;
    if (!anyOn || !activeState) return;

    const controller = new AbortController();
    const stateEsc = activeState.replace(/'/g, "''");
    const lgaEsc = activeLga.replace(/'/g, "''");

    const tasks = [];
    if (showGrid3Layer.schools) {
      const where = activeLga
        ? `statename='${stateEsc}' AND lganame='${lgaEsc}'`
        : `statename='${stateEsc}'`;
      tasks.push({
        color: '#22c55e',
        type: 'School',
        url: `${GRID3_BASE}/Schools_in_Nigeria/FeatureServer/0/query?where=${encodeURIComponent(
          where
        )}&outFields=name,lganame,wardname,education&resultRecordCount=250&outSR=4326&f=geojson`
      });
    }
    if (showGrid3Layer.health) {
      const where = activeLga
        ? `state_standard='${stateEsc}' AND lga_standard='${lgaEsc}'`
        : `state_standard='${stateEsc}'`;
      tasks.push({
        color: '#f43f5e',
        type: 'Health Facility',
        url: `${GRID3_BASE}/GRID3_NGA_Health_Facilities_v4_0/FeatureServer/0/query?where=${encodeURIComponent(
          where
        )}&outFields=facility_name,lga_standard,ward_standard,facility_level&resultRecordCount=250&outSR=4326&f=geojson`
      });
    }
    if (showGrid3Layer.water) {
      const where = activeLga
        ? `statename='${stateEsc}' AND lganame='${lgaEsc}'`
        : `statename='${stateEsc}'`;
      tasks.push({
        color: '#06b6d4',
        type: 'Water Point',
        url: `${GRID3_BASE}/Water_points_in_Nigeria/FeatureServer/0/query?where=${encodeURIComponent(
          where
        )}&outFields=name,water_typ,lganame,wardname&resultRecordCount=250&outSR=4326&f=geojson`
      });
    }

    setLoadingGeo('Loading GRID3 public facilities...');
    Promise.all(
      tasks.map((t) =>
        fetch(t.url, { signal: controller.signal })
          .then((r) => (r.ok ? r.json() : null))
          .then((geo) => ({ ...t, geo }))
          .catch(() => null)
      )
    )
      .then((results) => {
        if (!facilityLayerRef.current) return;
        results.forEach((res) => {
          if (!res?.geo?.features) return;
          res.geo.features.forEach((f) => {
            const coords = f.geometry?.coordinates;
            if (!coords || coords.length < 2) return;
            const props = f.properties || {};
            const title = props.name || props.facility_name || res.type;
            const sub = props.wardname || props.ward_standard || props.lganame || props.lga_standard || '';
            L.circleMarker([coords[1], coords[0]], {
              radius: 4.5,
              color: '#ffffff',
              weight: 1,
              fillColor: res.color,
              fillOpacity: 0.9
            })
              .bindPopup(
                `<div style="font-size:12px"><strong>${title}</strong><br/><span style="color:#475569">${res.type}${sub ? ' - ' + sub : ''}</span><br/><span style="font-size:10px;color:#0d9488">Source: GRID3 Nigeria</span></div>`
              )
              .addTo(facilityLayerRef.current);
          });
        });
      })
      .finally(() => setLoadingGeo(''));

    return () => controller.abort();
  }, [showGrid3Layer, activeState, activeLga]);

  // Render Project Markers
  useEffect(() => {
    if (!markersLayerRef.current) return;
    markersLayerRef.current.clearLayers();

    projects.forEach((p) => {
      if (typeof p.lat !== 'number' || typeof p.lng !== 'number') return;
      const meta = STATUS_META[p.status] || STATUS_META.unverified;
      const marker = L.marker([p.lat, p.lng], {
        icon: makePinIcon(meta.color, p.id === selectedId)
      });

      marker.bindTooltip(`${p.title} (${meta.label})`, { direction: 'top' });
      marker.on('click', () => {
        setSelectedId(p.id);
        setNearbyOsm(null);
      });
      marker.addTo(markersLayerRef.current);
    });
  }, [projects, selectedId]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedId) || null,
    [projects, selectedId]
  );

  // Place / coordinate search (Nominatim + direct lat,lng / geo:)
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const direct = parseCoordsInput(searchQuery);
    if (direct && mapRef.current) {
      mapRef.current.flyTo([direct.lat, direct.lng], 16, { duration: 1 });
      showToast(`Moved to ${direct.lat}, ${direct.lng}`);
      return;
    }

    setSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        searchQuery.trim()
      )}&format=json&countrycodes=ng&limit=1`;
      const res = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0 && mapRef.current) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        mapRef.current.flyTo([lat, lng], 15, { duration: 1.1 });
        showToast(`Found: ${data[0].display_name.split(',').slice(0, 2).join(', ')}`);
      } else {
        showToast('Location not found in Nigeria. Try another town, school, or coordinates.');
      }
    } catch {
      showToast('Search temporarily unavailable.');
    } finally {
      setSearching(false);
    }
  };

  // Query nearby OSM facilities around selected project
  const checkNearbyOsm = async (project) => {
    setLoadingOsm(true);
    setNearbyOsm(null);
    const query = `[out:json][timeout:18];(nwr["amenity"~"school|hospital|clinic|college|university"](around:2000,${project.lat},${project.lng});nwr["man_made"="water_well"](around:2000,${project.lat},${project.lng}););out center 25;`;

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
    setNearbyOsm({ error: 'OSM check timed out. Try again or enable GRID3 facility overlays.' });
    setLoadingOsm(false);
  };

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
      mapRef.current.flyTo([newProj.lat, newProj.lng], 16, { duration: 1 });
    }
    showToast('Project added to Eagle Eye Watch');
  };

  const updateProject = (id, patch) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const toggleProjectCheck = (id, key) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, checks: { ...(p.checks || {}), [key]: !(p.checks || {})[key] } }
          : p
      )
    );
  };

  const handleAttachPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedProject) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      updateProject(selectedProject.id, {
        photos: [...(selectedProject.photos || []), { id: Date.now(), name: file.name, dataUrl, addedAt: new Date().toISOString() }],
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

  // Export GeoJSON / JSON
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
    a.download = `NaijaBudget_EagleEye_Projects_${activeState}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('GeoJSON exported');
  };

  // Import CSV / GeoJSON (KoboToolbox / ODK compatible)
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
          // Simple CSV parser (title,sector,state,lga,ward,lat,lng,approved,released,status)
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

  // Export standalone HTML Civic Dossier
  const exportDossierHtml = () => {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Eagle Eye Civic Project Monitoring Dossier</title>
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
    <h1>Eagle Eye Civic Project Verification Dossier</h1>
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
    a.download = `EagleEye_Civic_Dossier_${activeState}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Civic Field Dossier downloaded');
  };

  // Summary metrics
  const stats = useMemo(() => {
    const totalApproved = projects.reduce((s, p) => s + (p.approved || 0), 0);
    const totalReleased = projects.reduce((s, p) => s + (p.released || 0), 0);
    const flaggedCount = projects.filter((p) => getRedFlags(p).length > 0).length;
    const completedCount = projects.filter((p) => p.status === 'completed').length;
    return { totalApproved, totalReleased, flaggedCount, completedCount };
  }, [projects]);

  return (
    <div className={`min-h-[calc(100vh-110px)] ${hudMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} transition-colors`}>
      {toast && (
        <div className="fixed top-24 right-6 z-[1000] bg-slate-900 text-teal-300 px-4 py-2.5 rounded-xl shadow-2xl border border-teal-500/40 text-xs font-bold">
          {toast}
        </div>
      )}

      <input ref={importInputRef} type="file" accept=".csv,.geojson,.json" onChange={handleImportFile} className="hidden" />
      <input ref={photoInputRef} type="file" accept="image/*" onChange={handleAttachPhoto} className="hidden" />

      <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-5 space-y-4">
        {/* TOP COMMAND HEADER */}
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
                <h2 className="font-black text-lg md:text-xl tracking-tight">Eagle Eye Project Watch</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-teal-500/15 text-teal-400 border border-teal-500/30">
                  Remote Satellite + Ward Monitor
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${hudMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Track schools, clinics, roads, boreholes, and ward projects across States, LGAs, and Wards using live keyless satellite imagery and GRID3 boundaries.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPinDropMode(!pinDropMode);
                if (!pinDropMode) showToast('Click anywhere on the map to drop a project pin');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                pinDropMode
                  ? 'bg-amber-500 text-slate-950 shadow-lg ring-2 ring-amber-300'
                  : 'bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-md'
              }`}
            >
              <Crosshair size={15} /> {pinDropMode ? 'Click Map to Pin...' : 'Pin Project on Map'}
            </button>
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
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                hudMode
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-900 text-white'
              }`}
            >
              <Plus size={14} /> Add Project
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                hudMode ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Import KoboToolbox CSV or GeoJSON"
            >
              <Upload size={14} /> Import
            </button>
            <button
              type="button"
              onClick={exportGeoJSON}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                hudMode ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Download size={14} /> GeoJSON
            </button>
            <button
              type="button"
              onClick={exportDossierHtml}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                hudMode ? 'bg-slate-800 border-slate-700 text-teal-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-teal-700 hover:bg-teal-50'
              }`}
            >
              <FileDown size={14} /> Dossier
            </button>
            <button
              type="button"
              onClick={() => setHudMode(!hudMode)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                hudMode ? 'bg-slate-800 border-teal-500/40 text-teal-300' : 'bg-slate-900 text-white border-slate-900'
              }`}
            >
              <Eye size={14} /> {hudMode ? 'HUD Dark' : 'Daylight'}
            </button>
          </div>
        </div>

        {/* STATE -> LGA -> WARD DRILLDOWN + SEARCH BAR */}
        <div
          className={`rounded-2xl p-3.5 border grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center ${
            hudMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="md:col-span-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-teal-500 block mb-1">1. State</label>
            <select
              value={activeState}
              onChange={(e) => setActiveState(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl text-xs font-bold border outline-none cursor-pointer ${
                hudMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              {STATES.map((s) => (
                <option key={s} value={s}>{s} State</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="text-[10px] font-black uppercase tracking-wider text-teal-500 block mb-1">
              2. Local Government ({lgaList.length})
            </label>
            <select
              value={activeLga}
              onChange={(e) => {
                setActiveLga(e.target.value);
                setActiveWard('');
              }}
              className={`w-full px-3 py-2 rounded-xl text-xs font-bold border outline-none cursor-pointer ${
                hudMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="">All LGAs in {activeState}</option>
              {lgaList.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="text-[10px] font-black uppercase tracking-wider text-teal-500 block mb-1">
              3. Political Ward ({wardList.length})
            </label>
            <select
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

          <form onSubmit={handleSearch} className="md:col-span-4">
            <label className="text-[10px] font-black uppercase tracking-wider text-teal-500 block mb-1">
              Fly To Place or GPS (lat, lng)
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. Zaria, Kafanchan, or 10.52, 7.43"
                className={`flex-1 px-3 py-2 rounded-xl text-xs font-medium border outline-none ${
                  hudMode ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              />
              <button
                type="submit"
                disabled={searching}
                className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black flex items-center gap-1"
              >
                <Search size={14} /> {searching ? '...' : 'Go'}
              </button>
            </div>
          </form>
        </div>

        {/* KPI STRIP */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className={`p-3.5 rounded-2xl border ${hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Tracked Projects</p>
            <p className="text-xl font-black mt-0.5">{projects.length}</p>
          </div>
          <div className={`p-3.5 rounded-2xl border ${hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Approved Value</p>
            <p className="text-xl font-black text-teal-400 mt-0.5">{formatShortCurrency(stats.totalApproved)}</p>
          </div>
          <div className={`p-3.5 rounded-2xl border ${hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Funds Released</p>
            <p className="text-xl font-black text-sky-400 mt-0.5">{formatShortCurrency(stats.totalReleased)}</p>
          </div>
          <div className={`p-3.5 rounded-2xl border ${hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Red Flag Alerts</p>
            <p className={`text-xl font-black mt-0.5 ${stats.flaggedCount > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {stats.flaggedCount}
            </p>
          </div>
        </div>

        {/* MAIN SPLIT: SATELLITE MAP + SIDE INSPECTOR */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT: SATELLITE MAP & LAYER CONTROLS */}
          <div className="lg:col-span-8 space-y-3">
            {/* IMAGERY & OVERLAY TOOLBAR */}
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
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cfg.name}
                  </button>
                ))}
              </div>

              {/* YEAR / RELEASE PICKER FOR WAYBACK OR SENTINEL-2 */}
              <div className="flex flex-wrap items-center gap-2">
                {baseLayerKey === 'wayback_before' && (
                  <select
                    value={waybackReleaseId}
                    onChange={(e) => setWaybackReleaseId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-bold outline-none"
                  >
                    {waybackReleases.map((r) => (
                      <option key={r.id} value={r.id} className="text-slate-900">
                        Wayback: {r.label}
                      </option>
                    ))}
                  </select>
                )}
                {baseLayerKey === 'eox_s2' && (
                  <select
                    value={eoxYear}
                    onChange={(e) => setEoxYear(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[11px] font-bold outline-none"
                  >
                    {['2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018', '2017'].map((y) => (
                      <option key={y} value={y} className="text-slate-900">
                        Sentinel-2 {y}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => setShowLabels(!showLabels)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                    showLabels
                      ? 'bg-teal-500/15 border-teal-500/40 text-teal-400'
                      : hudMode
                      ? 'bg-slate-800 border-slate-700 text-slate-400'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  Labels {showLabels ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            {/* GRID3 PUBLIC FACILITY OVERLAYS (GHOST PROJECT DETECTOR) */}
            <div
              className={`rounded-2xl px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2 ${
                hudMode ? 'bg-slate-900/70 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                <Layers size={13} className="text-teal-400" /> GRID3 Existing Infrastructure Overlay:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowGrid3Layer((p) => ({ ...p, schools: !p.schools }))}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    showGrid3Layer.schools
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                      : hudMode
                      ? 'bg-slate-800 border-slate-700 text-slate-400'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <School size={12} /> Schools
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid3Layer((p) => ({ ...p, health: !p.health }))}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    showGrid3Layer.health
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                      : hudMode
                      ? 'bg-slate-800 border-slate-700 text-slate-400'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <HeartPulse size={12} /> Clinics
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid3Layer((p) => ({ ...p, water: !p.water }))}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    showGrid3Layer.water
                      ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400'
                      : hudMode
                      ? 'bg-slate-800 border-slate-700 text-slate-400'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <Droplets size={12} /> Boreholes
                </button>
              </div>
            </div>

            {/* MAP VIEWPORT WITH TACTICAL HUD OVERLAY */}
            <div className="relative rounded-3xl overflow-hidden border border-slate-700/70 shadow-2xl h-[480px] md:h-[560px]">
              <div ref={mapContainerRef} className={`w-full h-full z-0 ${pinDropMode ? 'cursor-crosshair' : ''}`} />

              {/* HUD TELEMETRY BAR */}
              <div className="pointer-events-none absolute top-3 left-14 z-[400] flex flex-wrap items-center gap-2">
                <div className="bg-slate-950/85 backdrop-blur border border-teal-500/40 text-teal-300 px-3 py-1 rounded-xl font-mono text-[11px] font-bold shadow-lg flex items-center gap-2">
                  <Compass size={13} className="text-teal-400" />
                  <span>
                    {cursorCoords.lat.toFixed(4)}°N, {cursorCoords.lng.toFixed(4)}°E | Z{cursorCoords.zoom}
                  </span>
                </div>
                {loadingGeo && (
                  <div className="bg-slate-950/85 backdrop-blur border border-sky-500/40 text-sky-300 px-3 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5">
                    <RefreshCw size={12} className="animate-spin" /> {loadingGeo}
                  </div>
                )}
                {pinDropMode && (
                  <div className="bg-amber-500 text-slate-950 px-3 py-1 rounded-xl text-[11px] font-black shadow-lg">
                    CLICK ANY SPOT ON MAP TO PIN PROJECT
                  </div>
                )}
              </div>

              {/* QUICK BEFORE / AFTER SATELLITE FLIP BUTTON */}
              <div className="absolute bottom-5 left-3 z-[400] flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setBaseLayerKey(baseLayerKey === 'wayback_before' ? 'esri_sat' : 'wayback_before')
                  }
                  className="bg-slate-950/90 hover:bg-slate-900 text-white border border-teal-500/50 px-3 py-2 rounded-xl text-xs font-black shadow-xl flex items-center gap-1.5"
                >
                  <Clock size={14} className="text-teal-400" />
                  {baseLayerKey === 'wayback_before' ? 'Switch to Current Satellite' : 'Compare Past Satellite (Before)'}
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: PROJECT LIST & REMOTE VERIFICATION INSPECTOR */}
          <div className="lg:col-span-4 space-y-4">
            {/* SELECTED PROJECT INSPECTOR */}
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
                    onClick={() => setSelectedId(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* RED FLAGS */}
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

                {/* BUDGET BAR */}
                <div className={`p-3.5 rounded-2xl border ${hudMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Approved: {formatShortCurrency(selectedProject.approved)}</span>
                    <span className="text-teal-400">Released: {formatShortCurrency(selectedProject.released)}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-teal-400 transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          selectedProject.approved > 0 ? (selectedProject.released / selectedProject.approved) * 100 : 0
                        )}%`
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1.5">
                    <span>{selectedProject.mda || selectedProject.sector}</span>
                    <span>{selectedProject.contractor || 'Contractor not listed'}</span>
                  </div>
                </div>

                {/* STATUS UPDATER */}
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-400">Status:</label>
                  <select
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

                {/* REMOTE VERIFICATION CHECKLIST */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black flex items-center gap-1.5">
                      <Sparkles size={13} className="text-teal-400" /> Remote Verification Checklist
                    </span>
                    <span className="text-xs font-black text-teal-400">
                      {computeConfidence(selectedProject.checks)}% Confidence
                    </span>
                  </div>
                  {[
                    { key: 'structureVisible', label: 'Site or building visible on current satellite' },
                    { key: 'waybackChange', label: 'Construction progress visible on Wayback before/after' },
                    { key: 'notDuplicate', label: 'Checked nearby GRID3 / OSM facilities (not duplicate)' },
                    { key: 'photoAttached', label: 'Geo-tagged photo or document evidence attached' },
                    { key: 'communityConfirmed', label: 'Local resident or community champion confirmed' }
                  ].map((item) => (
                    <label
                      key={item.key}
                      className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer ${
                        hudMode ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700' : 'bg-slate-50 border-slate-200'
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

                {/* OSM NEARBY DUPLICATE CHECK + PHOTO UPLOAD */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => checkNearbyOsm(selectedProject)}
                    disabled={loadingOsm}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                  >
                    <Search size={13} /> {loadingOsm ? 'Scanning 2km...' : 'Check Nearby (OSM)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold ${
                      hudMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-100 border-slate-200 text-slate-800'
                    }`}
                  >
                    <Camera size={13} /> Add Photo
                  </button>
                </div>

                {nearbyOsm && (
                  <div className={`p-3 rounded-xl border text-xs ${hudMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    {nearbyOsm.error ? (
                      <p className="text-amber-400">{nearbyOsm.error}</p>
                    ) : (
                      <>
                        <p className="font-bold text-teal-400 mb-1">
                          Found {nearbyOsm.count} mapped facility(ies) within 2km:
                        </p>
                        {nearbyOsm.items.length === 0 ? (
                          <p className="text-slate-400">No existing schools, clinics, or wells mapped on OSM within 2km.</p>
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

                {/* ATTACHED PHOTOS */}
                {selectedProject.photos?.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {selectedProject.photos.map((ph) => (
                      <img key={ph.id} src={ph.dataUrl} alt={ph.name} className="w-full h-16 object-cover rounded-xl border border-slate-700" />
                    ))}
                  </div>
                )}

                {/* EXTERNAL DEEP LINKS AT EXACT COORDINATES */}
                <div className="pt-2 border-t border-slate-800/60">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
                    Inspect Exact Coordinates Externally
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <a
                      href={`https://earth.google.com/web/@${selectedProject.lat},${selectedProject.lng},250a,800d,35y,0h,0t,0r`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-teal-300"
                    >
                      Google Earth <ExternalLink size={11} />
                    </a>
                    <a
                      href={`https://browser.dataspace.copernicus.eu/?zoom=16&lat=${selectedProject.lat}&lng=${selectedProject.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-sky-300"
                    >
                      Copernicus <ExternalLink size={11} />
                    </a>
                    <a
                      href={`https://www.mapillary.com/app/?lat=${selectedProject.lat}&lng=${selectedProject.lng}&z=17`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-emerald-300"
                    >
                      Street View <ExternalLink size={11} />
                    </a>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => deleteProject(selectedProject.id)}
                  className="w-full py-2 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Trash2 size={13} /> Delete Project
                </button>
              </div>
            ) : (
              /* PROJECT LIST */
              <div
                className={`rounded-3xl p-5 border flex flex-col max-h-[600px] ${
                  hudMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-black text-sm">Tracked Projects ({projects.length})</h3>
                  <span className="text-[11px] text-slate-400">{activeState} State</span>
                </div>

                {projects.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4">
                    <div className="w-14 h-14 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center mb-3">
                      <MapPin size={26} />
                    </div>
                    <h4 className="font-black text-sm">No projects pinned yet</h4>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      Click <strong>Pin Project on Map</strong>, click <strong>Add Project</strong>, or import a KoboToolbox CSV / GeoJSON file to start tracking projects across LGAs and Wards.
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
                            if (mapRef.current) mapRef.current.flyTo([p.lat, p.lng], 16, { duration: 1 });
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
                            <span className="text-[10px] font-bold text-teal-400">{conf}% verified</span>
                          </div>
                          <p className="font-bold text-xs leading-snug">{p.title}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {p.state}{p.lga ? ` • ${p.lga}` : ''}{p.ward ? ` • ${p.ward}` : ''}
                          </p>
                          <div className="flex items-center justify-between mt-2 text-[11px]">
                            <span className="font-bold text-slate-300">{formatShortCurrency(p.approved)}</span>
                            {flags.length > 0 && (
                              <span className="inline-flex items-center gap-1 text-red-400 font-bold">
                                <AlertTriangle size={11} /> {flags.length} flag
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
                <h3 className="font-black text-base">Pin New Public Project</h3>
              </div>
              <button type="button" onClick={() => setShowAddForm(false)} className="p-1.5 hover:bg-white/10 rounded-xl">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="p-6 space-y-3.5 overflow-y-auto">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Project Title</label>
                <input
                  type="text"
                  required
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
                    value={draft.state}
                    onChange={(e) => setDraft({ ...draft, state: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    {STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">LGA</label>
                  <input
                    type="text"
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
                    value={draft.released}
                    onChange={(e) => setDraft({ ...draft, released: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">MDA / Agency</label>
                  <input
                    type="text"
                    value={draft.mda}
                    onChange={(e) => setDraft({ ...draft, mda: e.target.value })}
                    placeholder="e.g. KADSUBEB"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Contractor</label>
                  <input
                    type="text"
                    value={draft.contractor}
                    onChange={(e) => setDraft({ ...draft, contractor: e.target.value })}
                    placeholder="Optional"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">Expected Finish</label>
                  <input
                    type="date"
                    value={draft.expectedEnd}
                    onChange={(e) => setDraft({ ...draft, expectedEnd: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none"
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
    </div>
  );
}
