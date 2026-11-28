import * as React from "react";
import length from "@turf/length";
import along from "@turf/along";
import bbox from "@turf/bbox";
import type { Feature, LineString, Position } from "geojson";
import { buildSeaRoute } from "@/freight/lib/routing/seaRoute";
import { cachedSeaRoute, hasVerifiedRoute, routeKey, routeNodes, seaRouteFor } from "@/freight/lib/routing/seaRouteLine";
import { inCaspian } from "@/freight/lib/routing/caspianRoute";
import type { Project } from "@/freight/lib/dataverse/entities";

export interface RouteGeometry {
  line: Feature<LineString>;
  totalKm: number;
  bbox: [number, number, number, number];
  positionAt: (progress: number) => Position;
}

/**
 * Compute and cache route geometry for a project.
 *
 * Two-stage strategy:
 *
 * 1. **Initial render** — synchronously build a fallback line from the
 *    corridor waypoints in `vesselPlan.waypoints` (computed by the composer
 *    via `selectCorridor`). The map shows immediately, no flicker.
 *
 * 2. **Background upgrade** — lazy-load `searoute-ts` (`seaRouteLine.ts`) and
 *    compute the Dijkstra-shortest sea route over a maritime network graph,
 *    one leg per stop. When it resolves, replace the line with the accurate
 *    one. Results are cached by the full stop sequence, shared with the
 *    tyroEnergy fleet map.
 *
 * **The live AIS position deliberately does NOT shape this line.** An
 * earlier version threaded the AIS fix through as a `viaPoint` and built a
 * two-segment `LP → AIS → DP` searoute. That doubled the endpoint-snapping
 * at the AIS junction (each segment connects the AIS point to its nearest
 * marine-graph node with a *straight* connector that ignores land), so a
 * fix sitting in a strait / near a coast / between islands produced a route
 * that visibly crossed land. The route is always `LP → stops`; the AIS fix
 * only drives the vessel marker + progress snap in `RouteMap` (`aisSnapped`).
 */

export function deriveGeometry(line: Feature<LineString>): RouteGeometry {
  const totalKm = length(line, { units: "kilometers" });
  const bb = bbox(line) as [number, number, number, number];
  // Pad the bbox a bit for visual breathing room.
  const pad = 5;
  const padded: [number, number, number, number] = [
    bb[0] - pad,
    bb[1] - pad,
    bb[2] + pad,
    bb[3] + pad,
  ];
  return {
    line,
    totalKm,
    bbox: padded,
    positionAt: (progress: number): Position => {
      const clamped = Math.max(0, Math.min(1, progress));
      const km = totalKm * clamped;
      const pt = along(line, km, { units: "kilometers" });
      return pt.geometry.coordinates;
    },
  };
}

/**
 * Koridor çizgisi, kancasız: LP → koridor noktaları → ara duraklar → son durak. Deniz rotası
 * hesaplanana kadar gösterilen ilk çizgi. Limanı tanımsız (0,0) seferde null.
 */
export function corridorRouteLine(project: Pick<Project, "vesselPlan">): Feature<LineString> | null {
  const nodes = routeNodes(project);
  if (!nodes) return null;
  // Hazar'a bölgesel koridor yok, düz çizgi karayı keser: hazır yolu olmayan Hazar seferinde deniz
  // rotası gelene kadar çizgi çizilmez.
  if (!hasVerifiedRoute(nodes) && nodes.some((p) => inCaspian([p.lon, p.lat]))) return null;
  const [lp, ...stops] = nodes;
  return buildSeaRoute(lp, stops[stops.length - 1], [...(project.vesselPlan?.waypoints ?? []), ...stops.slice(0, -1)]);
}

export function useRouteGeometry(project: Project | null): RouteGeometry | null {
  const vp = project?.vesselPlan;
  // Ordered sequence LP → discharge stops. Multi-stop voyages ("Morehead,
  // New Orleans") carry `dischargeStops`; the single-port case falls back to
  // `[dischargePort]`.
  const nodes = React.useMemo(
    () => (vp ? routeNodes({ vesselPlan: vp }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [vp?.loadingPort, vp?.dischargePort, vp?.dischargeStops],
  );
  const cacheKey = nodes ? routeKey(nodes) : null;

  const buildFallback = React.useCallback(
    (): Feature<LineString> | null => (project ? corridorRouteLine(project) : null),
    [project],
  );

  const [line, setLine] = React.useState<Feature<LineString> | null>(() => {
    if (!cacheKey || !nodes) return null;
    return (hasVerifiedRoute(nodes) ? null : cachedSeaRoute(cacheKey)) ?? buildFallback();
  });

  React.useEffect(() => {
    if (!nodes || !cacheKey) {
      setLine(null);
      return;
    }
    const cached = cachedSeaRoute(cacheKey);
    if (cached) {
      setLine(cached);
      return;
    }
    setLine(buildFallback());
    // Elle hazırlanmış, sınanmış yol (koridor çizgisi) deniz ağının hesabından iyidir.
    if (hasVerifiedRoute(nodes)) return;

    let cancelled = false;
    seaRouteFor(nodes)
      .then((route) => {
        if (!cancelled && route) setLine(route);
      })
      .catch((err) => {
        console.warn("[useRouteGeometry] searoute-ts module load failed:", err);
      });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  return React.useMemo(() => {
    if (!line) return null;
    return deriveGeometry(line);
  }, [line]);
}
