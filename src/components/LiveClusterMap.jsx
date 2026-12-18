import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Icon from './Icon';
import { PLANT_LOCATION } from '../data/dashboardData';

const NAGPUR_CENTER = [21.1458, 79.0882];
const routeCache = new Map();

function buildDistanceTable(coords) {
  const cum = [0];
  for (let i = 1; i < coords.length; i += 1) {
    const dLat = coords[i][0] - coords[i - 1][0];
    const dLng = coords[i][1] - coords[i - 1][1];
    cum.push(cum[i - 1] + Math.hypot(dLat, dLng));
  }
  return cum;
}

function interpolateByDistance(coords, cumLengths, t) {
  if (!coords || coords.length === 0) return PLANT_LOCATION.coords;
  if (coords.length === 1) return coords[0];
  const total = cumLengths[cumLengths.length - 1];
  if (!total) return coords[0];

  const target = Math.max(0, Math.min(1, t)) * total;
  let lo = 0;
  let hi = cumLengths.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cumLengths[mid] <= target) lo = mid;
    else hi = mid;
  }

  const segLen = cumLengths[hi] - cumLengths[lo] || 1;
  const localT = (target - cumLengths[lo]) / segLen;
  const [lat1, lng1] = coords[lo];
  const [lat2, lng2] = coords[hi];
  return [lat1 + (lat2 - lat1) * localT, lng1 + (lng2 - lng1) * localT];
}

function buildHubIcon(label) {
  return L.divIcon({
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `
      <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
        <span class="map-ping" style="position:absolute;inset:0;border-radius:9999px;background:rgba(30,58,138,0.28);"></span>
        <div style="position:relative;width:32px;height:32px;border-radius:9999px;background:#1e3a8a;border:2.5px solid #fff;box-shadow:0 6px 14px rgba(15,23,42,0.28);display:flex;align-items:center;justify-content:center;color:#fff;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>
            <path d="M17 18h1"/><path d="M12 18h1"/><path d="M7 18h1"/>
          </svg>
        </div>
        ${
          label
            ? `<div style="position:absolute;top:40px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#1e3a8a;color:#fff;font-size:11px;font-weight:600;padding:2px 8px;border-radius:6px;box-shadow:0 2px 6px rgba(15,23,42,0.2);pointer-events:none;">${label}</div>`
            : ''
        }
      </div>
    `,
  });
}

function buildNodeIcon({ isSelected, isSos, label }) {
  const bg = isSelected ? '#166534' : isSos ? '#ef4444' : '#f97316';
  const size = isSelected ? 28 : 22;
  const ping = isSelected
    ? `<span class="map-ping" style="position:absolute;inset:-4px;border-radius:9999px;background:rgba(22,101,52,0.25);"></span>`
    : '';
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `
      <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
        ${ping}
        <div style="position:relative;width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2.5px solid #fff;box-shadow:0 4px 12px rgba(15,23,42,0.24);display:flex;align-items:center;justify-content:center;">
          <span style="width:${isSelected ? 8 : 6}px;height:${isSelected ? 8 : 6}px;border-radius:9999px;background:#fff;"></span>
        </div>
        <div style="position:absolute;top:${size + 4}px;left:50%;transform:translateX(-50%);white-space:nowrap;background:rgba(255,255,255,0.95);color:#0f172a;font-size:11px;font-weight:600;padding:2px 7px;border-radius:6px;border:1px solid #e2e8f0;box-shadow:0 2px 6px rgba(15,23,42,0.1);pointer-events:none;">
          ${label}
        </div>
      </div>
    `,
  });
}

function buildCourierIcon() {
  return L.divIcon({
    className: '',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `
      <div style="position:relative;width:18px;height:18px;display:flex;align-items:center;justify-content:center;">
        <span class="map-ping" style="position:absolute;inset:-4px;border-radius:9999px;background:rgba(249,115,22,0.38);"></span>
        <span style="position:relative;width:12px;height:12px;border-radius:9999px;background:#ea580c;border:2px solid #fff;box-shadow:0 2px 8px rgba(234,88,12,0.6);"></span>
      </div>
    `,
  });
}

/** Real-time interactive Leaflet map with road-by-road OSRM driving routes. */
export default function LiveClusterMap({
  nodes,
  selectedId,
  onSelectNode,
  scope = 'hingna',
  className = 'h-full min-h-[300px]',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef(null);
  const courierRef = useRef(null);
  const lastScopeRef = useRef(scope);

  const [progress, setProgress] = useState(0.15);
  const [roadRoute, setRoadRoute] = useState(null);
  const [routingLoading, setRoutingLoading] = useState(false);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId) || nodes[0],
    [nodes, selectedId]
  );

  const hubCoords = scope === 'india' ? NAGPUR_CENTER : PLANT_LOCATION.coords;

  // Fetch true road-by-road driving geometry from OSRM
  useEffect(() => {
    if (!selectedNode?.coords) {
      setRoadRoute(null);
      return;
    }

    const [fromLat, fromLng] = selectedNode.coords;
    const [toLat, toLng] = hubCoords;
    const isSamePoint =
      Math.abs(fromLat - toLat) < 0.0005 && Math.abs(fromLng - toLng) < 0.0005;

    if (isSamePoint) {
      setRoadRoute(null);
      return;
    }

    const cacheKey = `${fromLat.toFixed(4)},${fromLng.toFixed(4)}->${toLat.toFixed(4)},${toLng.toFixed(4)}`;
    if (routeCache.has(cacheKey)) {
      setRoadRoute(routeCache.get(cacheKey));
      return;
    }

    const controller = new AbortController();
    setRoutingLoading(true);

    const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    fetch(url, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('OSRM failed'))))
      .then((data) => {
        const route = data?.routes?.[0];
        if (!route?.geometry?.coordinates?.length) return;
        const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        const result = {
          coords,
          distanceKm: +(route.distance / 1000).toFixed(1),
          etaMin: Math.max(2, Math.round(route.duration / 60)),
        };
        routeCache.set(cacheKey, result);
        setRoadRoute(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setRoadRoute(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setRoutingLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedNode, hubCoords]);

  const activeCoords = useMemo(() => {
    if (roadRoute?.coords?.length > 1) return roadRoute.coords;
    if (selectedNode?.routeCoords?.length > 1) return selectedNode.routeCoords;
    return null;
  }, [roadRoute, selectedNode]);

  const cumLengths = useMemo(
    () => (activeCoords ? buildDistanceTable(activeCoords) : []),
    [activeCoords]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: PLANT_LOCATION.coords,
      zoom: 14,
      minZoom: 4,
      zoomControl: false,
      attributionControl: true,
    });

    const mapsApiKey = import.meta.env.VITE_MAPS_API_KEY;
    const tileUrl = mapsApiKey
      ? `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(mapsApiKey)}`
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layersRef.current = layerGroup;

    const timer = setTimeout(() => map.invalidateSize(), 120);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
      courierRef.current = null;
    };
  }, []);

  // Render markers, spokes, and road-by-road route
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layersRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    courierRef.current = null;

    const hubLabel =
      scope === 'india'
        ? 'Nagpur Pilot HQ'
        : scope === 'nagpur'
          ? 'Hingna MIDC Hub'
          : null;

    if (scope === 'nagpur') {
      L.circle(NAGPUR_CENTER, {
        radius: 22000,
        color: '#f97316',
        weight: 1.5,
        dashArray: '6 6',
        fillColor: '#f97316',
        fillOpacity: 0.04,
      }).addTo(layerGroup);
    }

    if (scope === 'india') {
      nodes.forEach((node) => {
        if (node.id === 'ind-nagpur') return;
        L.polyline([NAGPUR_CENTER, node.coords], {
          color: '#94a3b8',
          weight: 1.25,
          opacity: 0.45,
          dashArray: '4 6',
        }).addTo(layerGroup);
      });
    }

    if (scope !== 'india') {
      L.marker(hubCoords, { icon: buildHubIcon(hubLabel), zIndexOffset: 300 })
        .bindTooltip(`${PLANT_LOCATION.name} (${PLANT_LOCATION.area})`, {
          direction: 'top',
          offset: [0, -14],
        })
        .addTo(layerGroup);
    }

    // Road-by-road route polyline
    if (activeCoords) {
      L.polyline(activeCoords, {
        color: '#1e3a8a',
        weight: 6,
        opacity: 0.2,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(layerGroup);

      L.polyline(activeCoords, {
        color: '#1e3a8a',
        weight: 3.5,
        opacity: 0.92,
        dashArray: '8 8',
        className: 'route-flow',
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(layerGroup);
    }

    // Node markers
    nodes.forEach((node) => {
      const isSelected = node.id === selectedNode?.id;
      const isNagpurHq = scope === 'india' && node.id === 'ind-nagpur';
      const isSos = node.status === 'SOS active';

      const icon = isNagpurHq
        ? buildHubIcon('Nagpur HQ')
        : buildNodeIcon({ isSelected, isSos, label: node.name });

      const marker = L.marker(node.coords, {
        icon,
        zIndexOffset: isSelected ? 400 : isNagpurHq ? 350 : 200,
      }).addTo(layerGroup);

      marker.on('click', () => onSelectNode?.(node.id));
    });

    // Live courier marker along road path
    if (activeCoords && cumLengths.length > 1) {
      const startPos = interpolateByDistance(activeCoords, cumLengths, progress);
      const courierMarker = L.marker(startPos, {
        icon: buildCourierIcon(),
        zIndexOffset: 500,
        interactive: false,
      }).addTo(layerGroup);
      courierRef.current = courierMarker;
    }

    const allCoords =
      scope === 'india'
        ? nodes.map((n) => n.coords)
        : [hubCoords, ...nodes.map((n) => n.coords)];

    if (allCoords.length > 0) {
      const maxZoom = scope === 'india' ? 5 : scope === 'nagpur' ? 11 : 15;
      const fitOpts = {
        paddingTopLeft: [32, 72],
        paddingBottomRight: [32, 42],
        maxZoom,
      };
      if (lastScopeRef.current !== scope) {
        map.flyToBounds(L.latLngBounds(allCoords), { ...fitOpts, duration: 0.7 });
        lastScopeRef.current = scope;
      } else {
        map.fitBounds(L.latLngBounds(allCoords), fitOpts);
      }
    }
  }, [nodes, selectedNode, activeCoords, cumLengths, scope, hubCoords, onSelectNode]);

  // Real-time courier movement ticker
  useEffect(() => {
    setProgress(0.08);
    const interval = setInterval(() => {
      setProgress((prev) => (prev >= 0.97 ? 0.05 : +(prev + 0.008).toFixed(4)));
    }, 150);
    return () => clearInterval(interval);
  }, [selectedNode?.id, scope]);

  // Smoothly update courier along road vertices
  useEffect(() => {
    if (!courierRef.current || !activeCoords || cumLengths.length < 2) return;
    courierRef.current.setLatLng(interpolateByDistance(activeCoords, cumLengths, progress));
  }, [progress, activeCoords, cumLengths]);

  const baseKm = roadRoute?.distanceKm ?? selectedNode?.distanceKm ?? 4.2;
  const baseEta = roadRoute?.etaMin ?? selectedNode?.etaMin ?? 20;
  const liveKm = Math.max(0.2, +(baseKm * (1 - progress * 0.75)).toFixed(1));
  const liveEta = Math.max(2, Math.round(baseEta * (1 - progress * 0.75)));

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    const allCoords =
      scope === 'india'
        ? nodes.map((n) => n.coords)
        : [hubCoords, ...nodes.map((n) => n.coords)];
    const maxZoom = scope === 'india' ? 5 : scope === 'nagpur' ? 11 : 15;
    map.flyToBounds(L.latLngBounds(allCoords), {
      paddingTopLeft: [32, 72],
      paddingBottomRight: [32, 42],
      maxZoom,
      duration: 0.5,
    });
  };

  return (
    <div className={`relative rounded-lg overflow-hidden border border-gray-200 ${className}`}>
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Live GPS Telemetry Pill */}
      {selectedNode && (
        <div className="absolute top-3 left-3 z-[400] bg-white/95 backdrop-blur-sm px-3.5 py-2 rounded-xl shadow-md border border-gray-200/90 max-w-[85%]">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-600" />
            </span>
            <span className="font-bold text-xs text-gray-900 truncate">
              {selectedNode.name}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-green-50 text-green-700">
              {routingLoading ? 'Routing…' : 'Road Live'}
            </span>
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5 pl-4 tabular-nums">
            {scope === 'india' ? (
              <span>
                {selectedNode.area} •{' '}
                <strong className="text-brand-600">
                  {roadRoute ? `${roadRoute.distanceKm} km by road` : selectedNode.eta}
                </strong>
              </span>
            ) : activeCoords ? (
              <span>
                {liveKm} km road left • <strong className="text-green-700">{liveEta} min ETA</strong>
              </span>
            ) : (
              <span>
                {selectedNode.area} • <strong className="text-green-700">{selectedNode.eta}</strong>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Custom Zoom & Recenter Controls */}
      <div className="absolute bottom-6 right-3 z-[400] bg-white rounded-lg shadow-md border border-gray-200 flex flex-col overflow-hidden">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label="Zoom in"
          className="w-8 h-8 flex items-center justify-center border-b border-gray-200 hover:bg-gray-50 text-gray-600 cursor-pointer"
        >
          <Icon name="plus" className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label="Zoom out"
          className="w-8 h-8 flex items-center justify-center border-b border-gray-200 hover:bg-gray-50 text-gray-600 cursor-pointer"
        >
          <Icon name="minus" className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          title="Recenter map"
          aria-label="Recenter map"
          className="w-8 h-8 flex items-center justify-center hover:bg-gray-50 text-gray-600 cursor-pointer"
        >
          <Icon name="navigation" className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
