import type { Feature, LineString, Position } from "geojson";
import type { Port, Project } from "@/freight/lib/dataverse/entities";
import { pairRoute } from "@/freight/data/seaRoutes";
import { caspianLeg, inCaspian } from "./caspianRoute";
import { canonicalPortKey } from "./portCoordinates";
import { riverAccess } from "./riverAccess";


type SeaRouteFn = (
  origin: Feature<{ type: "Point"; coordinates: Position }>,
  destination: Feature<{ type: "Point"; coordinates: Position }>,
  units?: "kilometers" | "miles" | "nauticalmiles" | "degrees" | "radians",
) => Feature<LineString>;

let searouteFn: SeaRouteFn | null = null;
let searouteLoadPromise: Promise<SeaRouteFn> | null = null;

export function seaRouteReady(): boolean {
  return searouteFn !== null;
}

export async function loadSeaRoute(): Promise<SeaRouteFn> {
  if (searouteFn) return searouteFn;
  if (searouteLoadPromise) return searouteLoadPromise;
  searouteLoadPromise = import("searoute-ts").then((m) => {
    const mod = m as unknown as { seaRoute?: SeaRouteFn; default?: SeaRouteFn };
    const fn = mod.seaRoute ?? mod.default;
    if (!fn) throw new Error("searoute-ts: seaRoute export not found");
    searouteFn = fn;
    return fn;
  });
  return searouteLoadPromise;
}

const lineCache: Map<string, Feature<LineString>> = new Map();

const isUnset = (p: Port) => p.lat === 0 && p.lon === 0;

export function routeNodes(project: Pick<Project, "vesselPlan">): Port[] | null {
  const vp = project.vesselPlan;
  const lp = vp?.loadingPort;
  const dp = vp?.dischargePort;
  const stops: Port[] = vp?.dischargeStops && vp.dischargeStops.length > 0 ? vp.dischargeStops : dp ? [dp] : [];
  if (!lp || stops.length === 0 || isUnset(lp) || stops.some(isUnset)) return null;
  return [lp, ...stops];
}

export function hasVerifiedRoute(nodes: readonly Port[]): boolean {
  if (nodes.length !== 2) return false;
  return pairRoute(canonicalPortKey(nodes[0].name), canonicalPortKey(nodes[1].name)) !== null;
}

export function routeKey(nodes: readonly Port[]): string {
  return nodes.map((p) => `${p.lon.toFixed(4)},${p.lat.toFixed(4)}`).join("#");
}

export function cachedSeaRoute(key: string): Feature<LineString> | null {
  return lineCache.get(key) ?? null;
}

function makePoint(lon: number, lat: number): Feature<{ type: "Point"; coordinates: Position }> {
  return { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [lon, lat] } };
}

function nearlyEqual(a: Position, b: Position): boolean {
  return Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01;
}

function seaLeg(seaRoute: SeaRouteFn, from: Position, to: Position): Position[] | null {
  if (nearlyEqual(from, to)) return [from];
  const up = riverAccess(from);
  const down = riverAccess(to);
  if (up && down && up.river === down.river) return [from, to];
  const a = up ? up.path[up.path.length - 1] : from;
  const b = down ? down.path[down.path.length - 1] : to;
  const c = seaRoute(makePoint(a[0], a[1]), makePoint(b[0], b[1]), "kilometers")?.geometry?.coordinates;
  if (!c || c.length < 2) return null;
  const sea = [...(nearlyEqual(c[0], a) ? [] : [a]), ...c, ...(nearlyEqual(c[c.length - 1], b) ? [] : [b])];
  return [...(up ? up.path.slice(0, -1) : []), ...sea, ...(down ? [...down.path].reverse().slice(1) : [])];
}

function chainSeaRoute(seaRoute: SeaRouteFn, nodes: readonly Port[]): Feature<LineString> | null {
  const coords: Position[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const from: Position = [nodes[i].lon, nodes[i].lat];
    const to: Position = [nodes[i + 1].lon, nodes[i + 1].lat];
    const sea = (a: Position, b: Position) => seaLeg(seaRoute, a, b);
    const stitched = caspianLeg(from, to, sea) ?? (inCaspian(from) || inCaspian(to) ? null : sea(from, to));
    if (!stitched || stitched.length < 2) return null;
    if (i === 0) coords.push(...stitched);
    else coords.push(...stitched.slice(1));
  }
  if (coords.length < 2) return null;
  return { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } };
}

export function seaRouteNow(nodes: readonly Port[]): Feature<LineString> | null {
  const key = routeKey(nodes);
  const hit = lineCache.get(key);
  if (hit) return hit;
  if (!searouteFn) return null;
  try {
    const route = chainSeaRoute(searouteFn, nodes);
    if (route) lineCache.set(key, route);
    return route;
  } catch (err) {
    console.warn(`[seaRoute] ${key} hesaplanamadı, koridor çizgisi kalıyor:`, err);
    return null;
  }
}

export async function seaRouteFor(nodes: readonly Port[]): Promise<Feature<LineString> | null> {
  const hit = lineCache.get(routeKey(nodes));
  if (hit) return hit;
  await loadSeaRoute();
  return seaRouteNow(nodes);
}
