import * as React from "react";
import { AttributionControl, Layer, Map, Marker, Source, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Feature, FeatureCollection, LineString } from "geojson";
import lineSliceAlong from "@turf/line-slice-along";
import { resolveCssColorIn } from "@/freight/hooks/useBrandAccent";
import { CARTO_POSITRON, RASTER_FALLBACK_STYLE } from "@/freight/lib/map/style";
import { computeRouteProgress } from "@/freight/lib/routing/progress";
import { useVoyageName } from "./fmt";
import { FocusPorts, FocusShip } from "./FocusRoute";
import { STAGES, type Stage, type Voyage } from "./model";
import { useEvoLocale } from "./strings";
import { useFleetRoutes } from "./useFleetRoutes";
import { collapseAttribution, DEFAULT_VIEW, MapControls } from "./MapControls";

const coarsePointer = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

const CARTO_DARK = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

function progressAt(v: Voyage, date: string | null): number {
  const vp = v.project.vesselPlan;
  if (!date || !vp) return v.progress;
  return computeRouteProgress(vp.milestones, vp.vesselStatus, new Date(`${date}T12:00:00`));
}

function useMapTheme(scope: React.RefObject<HTMLElement | null>) {
  const cache = React.useRef<string | null>(null);
  const subscribe = React.useCallback((fn: () => void) => {
    cache.current = null;
    const mo = new MutationObserver(() => {
      cache.current = null;
      fn();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-palette"] });
    return () => mo.disconnect();
  }, []);
  const snap = React.useCallback(() => {
    if (cache.current !== null) return cache.current;
    const el = scope.current?.closest(".evo") ?? null;
    const dark = document.documentElement.classList.contains("dark");
    return (cache.current = [
      dark ? "1" : "0",
      resolveCssColorIn("var(--evo-accent)", el, "#2563eb"),
      ...STAGES.map((s) => resolveCssColorIn(`var(--evo-s-${s})`, el, "#6b7280")),
    ].join("|"));
  }, [scope]);
  const raw = React.useSyncExternalStore(subscribe, snap, () => "0");
  return React.useMemo(() => {
    const [d, accent, ...c] = raw.split("|");
    const colors = Object.fromEntries(STAGES.map((s, i) => [s, c[i] ?? "#6b7280"])) as Record<Stage, string>;
    return { dark: d === "1", accent: accent ?? "#2563eb", colors };
  }, [raw]);
}

export type MapPadding = number | { top: number; bottom: number; left: number; right: number };

export function FleetMap({
  voyages,
  focus,
  named,
  date = null,
  onPick,
  padding = 40,
}: {
  voyages: readonly Voyage[];
  focus: string | null;
  named?: ReadonlySet<string>;
  date?: string | null;
  onPick?: (no: string) => void;
  padding?: MapPadding;
}) {
  const { t } = useEvoLocale();
  const voyageName = useVoyageName();
  const box = React.useRef<HTMLDivElement>(null);
  const map = React.useRef<MapRef>(null);
  const theme = useMapTheme(box);
  const [failed, setFailed] = React.useState(false);
  const [ready, setReady] = React.useState(false);

  const drawn = useFleetRoutes(voyages);
  const lines = React.useMemo<FeatureCollection<LineString>>(
    () => ({
      type: "FeatureCollection",
      features: drawn
        .filter(({ v }) => v.no !== focus)
        .map(({ v, g }) => ({
          type: "Feature",
          properties: { no: v.no, color: theme.colors[v.stage] },
          geometry: g.line.geometry,
        })),
    }),
    [drawn, focus, theme.colors],
  );

  const focused = drawn.find((d) => d.v.no === focus);
  const focusP = focused ? progressAt(focused.v, date) : 0;
  const focusFull = React.useMemo<FeatureCollection<LineString>>(
    () => ({ type: "FeatureCollection", features: focused ? [focused.g.line] : [] }),
    [focused],
  );
  const focusDone = React.useMemo<FeatureCollection<LineString>>(() => {
    if (!focused || focusP <= 0.001) return { type: "FeatureCollection", features: [] };
    const km = focused.g.totalKm * Math.min(0.9999, focusP);
    return { type: "FeatureCollection", features: [lineSliceAlong(focused.g.line, 0, km, { units: "kilometers" }) as Feature<LineString>] };
  }, [focused, focusP]);

  const padKey = JSON.stringify(padding);
  const fitFocused = React.useCallback(
    (duration: number) => {
      if (!focused) return false;
      const [w, s, e, n] = focused.g.bbox;
      map.current?.fitBounds(
        [
          [w + 5, s + 5],
          [e - 5, n - 5],
        ],
        { padding: JSON.parse(padKey) as MapPadding, maxZoom: 4, duration },
      );
      return true;
    },
    [focused, padKey],
  );
  React.useEffect(() => {
    if (ready) fitFocused(600);
  }, [ready, fitFocused]);
  const resetView = () => {
    if (!fitFocused(500)) map.current?.flyTo({ center: [DEFAULT_VIEW.longitude, DEFAULT_VIEW.latitude], zoom: DEFAULT_VIEW.zoom, duration: 400 });
  };

  return (
    <div ref={box} className="evo-map">
      <Map
        ref={map}
        mapStyle={failed ? RASTER_FALLBACK_STYLE : theme.dark ? CARTO_DARK : CARTO_POSITRON}
        initialViewState={DEFAULT_VIEW}
        attributionControl={false}
        dragRotate={false}
        pitchWithRotate={false}
        cooperativeGestures={coarsePointer()}
        onLoad={() => {
          setReady(true);
          collapseAttribution(map);
        }}
        onError={(event) => {
          const message = (event as unknown as { error?: Error }).error?.message ?? String(event);
          if (/Failed to fetch|AJAXError|NetworkError/.test(message)) setFailed(true);
        }}
      >
        <AttributionControl compact position="bottom-right" />
        <Source id="evo-routes" type="geojson" data={lines}>
          <Layer
            id="evo-route"
            type="line"
            paint={{ "line-color": ["get", "color"], "line-width": 1.25, "line-opacity": focus ? 0.32 : 0.55, "line-dasharray": [2, 1.6] }}
          />
        </Source>
        { }
        <Source id="evo-focus" type="geojson" data={focusFull}>
          <Layer id="evo-focus-casing" type="line" paint={{ "line-color": theme.dark ? "#0b0f14" : "#ffffff", "line-width": 6.5, "line-opacity": 0.9 }} />
          <Layer
            id="evo-focus-left"
            type="line"
            paint={{ "line-color": focused ? theme.colors[focused.v.stage] : theme.accent, "line-width": 2.5, "line-dasharray": [1.4, 1.6] }}
          />
        </Source>
        <Source id="evo-focus-done" type="geojson" data={focusDone}>
          <Layer id="evo-focus-glow" type="line" paint={{ "line-color": theme.accent, "line-width": 10, "line-blur": 6, "line-opacity": 0.35 }} />
          <Layer id="evo-focus-done" type="line" layout={{ "line-cap": "round" }} paint={{ "line-color": theme.accent, "line-width": 3.5 }} />
        </Source>
        {focused && <FocusPorts route={focused} />}
        {focused && <FocusShip route={focused} progress={focusP} at={focused.g.positionAt(focusP)} />}
        {drawn.map(({ v, g }) => {
          if (v.no === focus) return null;
          const [lon, lat] = g.positionAt(progressAt(v, date));
          const label = voyageName(v);
          return (
            <Marker key={v.no} longitude={lon} latitude={lat} anchor="center" style={{ zIndex: 1 }}>
              <button
                type="button"
                className="evo-maplabel"
                data-compact={!named?.has(v.no) ? "" : undefined}
                aria-label={`${label}, ${v.segment ? `${v.segment}, ` : ""}${t(`evo.stage.${v.stage}`)}`}
                aria-pressed={false}
                onClick={(e) => {
                  e.stopPropagation();
                  onPick?.(v.no);
                }}
              >
                <i style={{ background: theme.colors[v.stage] }} />
                <span className="nm">{label}</span>
              </button>
            </Marker>
          );
        })}
      </Map>
      <MapControls map={map} onReset={resetView} />
    </div>
  );
}
