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


export function deriveGeometry(line: Feature<LineString>): RouteGeometry {
  const totalKm = length(line, { units: "kilometers" });
  const bb = bbox(line) as [number, number, number, number];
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

export function corridorRouteLine(project: Pick<Project, "vesselPlan">): Feature<LineString> | null {
  const nodes = routeNodes(project);
  if (!nodes) return null;
  if (!hasVerifiedRoute(nodes) && nodes.some((p) => inCaspian([p.lon, p.lat]))) return null;
  const [lp, ...stops] = nodes;
  return buildSeaRoute(lp, stops[stops.length - 1], [...(project.vesselPlan?.waypoints ?? []), ...stops.slice(0, -1)]);
}

export function useRouteGeometry(project: Project | null): RouteGeometry | null {
  const vp = project?.vesselPlan;
  const nodes = React.useMemo(
    () => (vp ? routeNodes({ vesselPlan: vp }) : null),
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
  }, [cacheKey]);

  return React.useMemo(() => {
    if (!line) return null;
    return deriveGeometry(line);
  }, [line]);
}
