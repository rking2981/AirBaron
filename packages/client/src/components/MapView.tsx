import React, { useEffect, useRef, useState, useCallback } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./MapView.css";

export interface MapRoute {
  id: string;
  originIcao: string;
  destIcao: string;
  originLon: number;
  originLat: number;
  destLon: number;
  destLat: number;
}

// ---------------------------------------------------------------------------
// Tile configurations
// Each style is a full MapLibre style object so we control layer order exactly.
// Our GeoJSON sources/layers are always added last and survive style changes.
// ---------------------------------------------------------------------------

const CARTO_DARK      = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const CARTO_VOYAGER   = "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json";
const CARTO_POSITRON  = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";
// CartoDB labels-only overlay (transparent background, just text + icons)
const CARTO_LABELS    = "https://basemaps.cartocdn.com/gl/dark-matter-only-labels-gl-style/style.json";

type StyleId = "dark" | "streets" | "satellite" | "terrain";

interface TileStyle {
  id: StyleId;
  label: string;
  // Either a URL (for vector styles) or "satellite" sentinel
  type: "vector" | "satellite";
  url?: string;
}

const TILE_STYLES: TileStyle[] = [
  { id: "dark",      label: "Dark",      type: "vector",    url: CARTO_DARK },
  { id: "streets",   label: "Streets",   type: "vector",    url: CARTO_VOYAGER },
  { id: "satellite", label: "Satellite", type: "satellite" },
  { id: "terrain",   label: "Terrain",   type: "vector",    url: CARTO_POSITRON },
];

// ---------------------------------------------------------------------------
// Great circle arc
// ---------------------------------------------------------------------------
function greatCircleArc(
  lon1: number, lat1: number,
  lon2: number, lat2: number,
  steps = 64
): [number, number][] {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;

  const φ1 = toRad(lat1), λ1 = toRad(lon1);
  const φ2 = toRad(lat2), λ2 = toRad(lon2);

  const d = 2 * Math.asin(Math.sqrt(
    Math.sin((φ2 - φ1) / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin((λ2 - λ1) / 2) ** 2
  ));

  if (d === 0) return [[lon1, lat1]];

  const coords: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
    const z = A * Math.sin(φ1) + B * Math.sin(φ2);
    const φ = Math.atan2(z, Math.sqrt(x * x + y * y));
    const λ = Math.atan2(y, x);
    coords.push([toDeg(λ), toDeg(φ)]);
  }
  return coords;
}

// ---------------------------------------------------------------------------
// Layer helpers — add our GeoJSON sources + layers onto any style
// ---------------------------------------------------------------------------
function addDataLayers(map: maplibregl.Map) {
  if (!map.getSource("routes")) {
    map.addSource("routes", {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
  }
  if (!map.getLayer("routes-glow")) {
    map.addLayer({
      id: "routes-glow",
      type: "line",
      source: "routes",
      paint: {
        "line-color": ["case", ["==", ["get", "active"], true], "#60a5fa", "#3b82f6"],
        "line-width": ["case", ["==", ["get", "active"], true], 8, 4],
        "line-opacity": ["case", ["==", ["get", "active"], true], 0.4, 0.18],
        "line-blur": 5,
      },
    });
  }
  if (!map.getLayer("routes-line")) {
    map.addLayer({
      id: "routes-line",
      type: "line",
      source: "routes",
      paint: {
        "line-color": ["case", ["==", ["get", "active"], true], "#bfdbfe", "#60a5fa"],
        "line-width": ["case", ["==", ["get", "active"], true], 2.5, 1.5],
        "line-opacity": ["case", ["==", ["get", "active"], true], 1, 0.65],
        "line-dasharray": [2, 1.5],
      },
    });
  }
  if (!map.getSource("airports")) {
    map.addSource("airports", {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
  }
  if (!map.getLayer("airports-dot")) {
    map.addLayer({
      id: "airports-dot",
      type: "circle",
      source: "airports",
      paint: {
        "circle-radius": ["case", ["==", ["get", "active"], true], 7, 5],
        "circle-color": ["case", ["==", ["get", "active"], true], "#bfdbfe", "#60a5fa"],
        "circle-stroke-width": 2,
        "circle-stroke-color": "#fff",
        "circle-opacity": ["case", ["==", ["get", "active"], true], 1, 0.75],
      },
    });
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
interface AirportLabel {
  icao: string;
  x: number;
  y: number;
  active: boolean;
}

interface Props {
  routes?: MapRoute[];
  activeRouteId?: string | null;
}

export function MapView({ routes = [], activeRouteId = null }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [styleId, setStyleId] = useState<StyleId>("dark");
  const [ready, setReady] = useState(false);
  const [labels, setLabels] = useState<AirportLabel[]>([]);

  // Track latest props in refs so the style-load callback always sees fresh data
  const routesRef = useRef(routes);
  const activeRef = useRef(activeRouteId);
  routesRef.current = routes;
  activeRef.current = activeRouteId;

  // Track previous routes identity to know when routes genuinely changed vs ready toggling
  const prevRoutesRef = useRef<MapRoute[]>([]);

  // Reproject all airport coordinates to pixel positions
  // Accepts explicit routes/activeId so it always uses current values,
  // whether called from an effect or a map event listener.
  const updateLabels = useCallback((
    currentRoutes: MapRoute[] = routesRef.current,
    currentActive: string | null = activeRef.current,
  ) => {
    const map = mapRef.current;
    if (!map) return;
    if (currentRoutes.length === 0) { setLabels([]); return; }
    const airportSet = new Map<string, { lon: number; lat: number; active: boolean }>();
    currentRoutes.forEach((r) => {
      const isActive = r.id === currentActive;
      airportSet.set(r.originIcao, { lon: r.originLon, lat: r.originLat, active: isActive || (airportSet.get(r.originIcao)?.active ?? false) });
      airportSet.set(r.destIcao,   { lon: r.destLon,   lat: r.destLat,   active: isActive || (airportSet.get(r.destIcao)?.active   ?? false) });
    });
    const next: AirportLabel[] = [];
    airportSet.forEach(({ lon, lat, active }, icao) => {
      const pt = map.project([lon, lat]);
      next.push({ icao, x: pt.x, y: pt.y, active });
    });
    setLabels(next);
  }, []);

  // ---------------------------------------------------------------------------
  // Init — create the map once with the dark vector style
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: CARTO_DARK,
      center: [0, 30],
      zoom: 2,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");

    map.on("load", () => {
      addDataLayers(map);
      setReady(true);
    });

    // Reproject labels on every camera move — pass refs so always current
    const onMove = () => updateLabels(routesRef.current, activeRef.current);
    map.on("move",   onMove);
    map.on("zoom",   onMove);
    map.on("rotate", onMove);

    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; setReady(false); };
  }, []);

  // ---------------------------------------------------------------------------
  // Update GeoJSON data — runs when ready toggles OR routes/active changes
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    const routeFeatures: GeoJSON.Feature[] = routes.map((r) => ({
      type: "Feature",
      properties: { id: r.id, active: r.id === activeRouteId },
      geometry: {
        type: "LineString",
        coordinates: greatCircleArc(r.originLon, r.originLat, r.destLon, r.destLat),
      },
    }));

    const airportSet = new Map<string, { lon: number; lat: number; active: boolean }>();
    routes.forEach((r) => {
      const isActive = r.id === activeRouteId;
      const prev = airportSet.get(r.originIcao);
      airportSet.set(r.originIcao, { lon: r.originLon, lat: r.originLat, active: isActive || (prev?.active ?? false) });
      const prev2 = airportSet.get(r.destIcao);
      airportSet.set(r.destIcao, { lon: r.destLon, lat: r.destLat, active: isActive || (prev2?.active ?? false) });
    });

    const airportFeatures: GeoJSON.Feature[] = Array.from(airportSet.entries()).map(([icao, a]) => ({
      type: "Feature",
      properties: { icao, active: a.active },
      geometry: { type: "Point", coordinates: [a.lon, a.lat] },
    }));

    (map.getSource("routes") as maplibregl.GeoJSONSource)?.setData({ type: "FeatureCollection", features: routeFeatures });
    (map.getSource("airports") as maplibregl.GeoJSONSource)?.setData({ type: "FeatureCollection", features: airportFeatures });

    updateLabels(routes, activeRouteId);
  }, [routes, activeRouteId, ready, updateLabels]);

  // ---------------------------------------------------------------------------
  // Fit bounds — only when routes array identity changes or activeRouteId changes
  // Excludes `ready` so style switches don't re-trigger the camera animation
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    // Skip if routes reference hasn't changed (e.g. ready just flipped after style swap)
    if (routes === prevRoutesRef.current && activeRouteId === activeRef.current) return;
    prevRoutesRef.current = routes;

    if (activeRouteId) {
      const active = routes.find((r) => r.id === activeRouteId);
      if (active) {
        map.fitBounds(
          new maplibregl.LngLatBounds([active.originLon, active.originLat], [active.destLon, active.destLat]),
          { padding: 80, maxZoom: 7, duration: 800 }
        );
      }
    } else if (routes.length > 0) {
      const bounds = new maplibregl.LngLatBounds();
      routes.forEach((r) => { bounds.extend([r.originLon, r.originLat]); bounds.extend([r.destLon, r.destLat]); });
      map.fitBounds(bounds, { padding: 60, maxZoom: 5, duration: 600 });
    }
  }, [routes, activeRouteId, ready]);

  // ---------------------------------------------------------------------------
  // Tile style switching
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const style = TILE_STYLES.find((s) => s.id === styleId)!;
    setReady(false);

    if (style.type === "satellite") {
      // Build a hybrid style inline: Esri imagery + CartoDB dark labels on top
      const hybridStyle: maplibregl.StyleSpecification = {
        version: 8,
        glyphs: "https://fonts.openmaptiles.org/{fontstack}/{range}.pbf",
        sprite: "https://openmaptiles.github.io/osm-bright-gl-style/sprite",
        sources: {
          "esri-imagery": {
            type: "raster",
            tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
            tileSize: 256,
            attribution: "© Esri, Maxar, Earthstar Geographics",
            maxzoom: 19,
          },
          "carto-labels": {
            type: "raster",
            tiles: [
              "https://a.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}@2x.png",
              "https://b.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}@2x.png",
              "https://c.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}@2x.png",
            ],
            tileSize: 256,
            attribution: "© CARTO",
            maxzoom: 19,
          },
        },
        layers: [
          { id: "esri-satellite", type: "raster", source: "esri-imagery" },
          { id: "carto-labels-overlay", type: "raster", source: "carto-labels" },
        ],
      };
      map.setStyle(hybridStyle as any);
    } else {
      map.setStyle(style.url!);
    }

    map.once("styledata", () => {
      addDataLayers(map);
      // Restore current data after style swap
      const currentRoutes = routesRef.current;
      const currentActive = activeRef.current;

      const routeFeatures: GeoJSON.Feature[] = currentRoutes.map((r) => ({
        type: "Feature",
        properties: { id: r.id, active: r.id === currentActive },
        geometry: { type: "LineString", coordinates: greatCircleArc(r.originLon, r.originLat, r.destLon, r.destLat) },
      }));

      const airportSet = new Map<string, { lon: number; lat: number; active: boolean }>();
      currentRoutes.forEach((r) => {
        const isActive = r.id === currentActive;
        airportSet.set(r.originIcao, { lon: r.originLon, lat: r.originLat, active: isActive || (airportSet.get(r.originIcao)?.active ?? false) });
        airportSet.set(r.destIcao, { lon: r.destLon, lat: r.destLat, active: isActive || (airportSet.get(r.destIcao)?.active ?? false) });
      });

      const airportFeatures: GeoJSON.Feature[] = Array.from(airportSet.entries()).map(([icao, a]) => ({
        type: "Feature",
        properties: { icao, active: a.active },
        geometry: { type: "Point", coordinates: [a.lon, a.lat] },
      }));

      (map.getSource("routes") as maplibregl.GeoJSONSource)?.setData({ type: "FeatureCollection", features: routeFeatures });
      (map.getSource("airports") as maplibregl.GeoJSONSource)?.setData({ type: "FeatureCollection", features: airportFeatures });

      setReady(true);
    });
  }, [styleId]);

  return (
    <div className="mapview">
      <div ref={containerRef} className="mapview__map" />

      {/* HTML ICAO label overlay — works on every tile style including satellite */}
      <div className="mapview__labels" aria-hidden>
        {labels.map((l) => (
          <span
            key={l.icao}
            className={`mapview__icao-label ${l.active ? "mapview__icao-label--active" : ""}`}
            style={{ transform: `translate(${l.x}px, ${l.y}px)` }}
          >
            {l.icao}
          </span>
        ))}
      </div>

      <div className="mapview__tile-switcher">
        {TILE_STYLES.map((s) => (
          <button
            key={s.id}
            className={`mapview__tile-btn ${styleId === s.id ? "mapview__tile-btn--active" : ""}`}
            onClick={() => setStyleId(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
