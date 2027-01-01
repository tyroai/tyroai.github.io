import * as React from "react";
import type { Feature, LineString } from "geojson";
import { corridorRouteLine, deriveGeometry, type RouteGeometry } from "@/freight/hooks/useRouteGeometry";
import {
  cachedSeaRoute,
  hasVerifiedRoute,
  loadSeaRoute,
  routeKey,
  routeNodes,
  seaRouteNow,
} from "@/freight/lib/routing/seaRouteLine";
import type { Port } from "@/freight/lib/dataverse/entities";
import type { Voyage } from "./model";

const corridors = new WeakMap<object, Feature<LineString> | null>();
const geometries = new WeakMap<object, RouteGeometry>();

function corridorOf(v: Voyage): Feature<LineString> | null {
  if (!corridors.has(v.project)) corridors.set(v.project, corridorRouteLine(v.project));
  return corridors.get(v.project) ?? null;
}

function geometryOf(line: Feature<LineString>): RouteGeometry {
  let g = geometries.get(line);
  if (!g) {
    g = deriveGeometry(line);
    geometries.set(line, g);
  }
  return g;
}

export interface FleetRoute {
  v: Voyage;
  g: RouteGeometry;
  sea: boolean;
}

export function useFleetRoutes(voyages: readonly Voyage[]): FleetRoute[] {
  const [version, setVersion] = React.useState(0);
  const keys = voyages.map((v) => {
    const nodes = routeNodes(v.project);
    return nodes && !hasVerifiedRoute(nodes) ? routeKey(nodes) : "";
  });
  const signature = keys.join("|");

  React.useEffect(() => {
    const pending = [...new Set(signature.split("|"))]
      .filter((key) => key !== "" && cachedSeaRoute(key) === null)
      .map((key) => key.split("#").map((p) => {
        const [lon, lat] = p.split(",").map(Number);
        return { lon, lat } as Port;
      }));
    if (pending.length === 0) return;
    let cancelled = false;
    void (async () => {
      try {
        await loadSeaRoute();
      } catch (err) {
        console.warn("[useFleetRoutes] searoute-ts yüklenemedi, koridor çizgileri kalıyor:", err);
        return;
      }
      for (let i = 0; i < pending.length; i++) {
        if (cancelled) return;
        seaRouteNow(pending[i]);
        if ((i + 1) % 4 === 0) setVersion((n) => n + 1);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      if (!cancelled) setVersion((n) => n + 1);
    })();
    return () => {
      cancelled = true;
    };
  }, [signature]);

  return React.useMemo(
    () =>
      voyages.flatMap((v, i) => {
        const sea = keys[i] ? cachedSeaRoute(keys[i]) : null;
        const line = sea ?? corridorOf(v);
        return line ? [{ v, g: geometryOf(line), sea: sea !== null }] : [];
      }),
    [voyages, signature, version],
  );
}
