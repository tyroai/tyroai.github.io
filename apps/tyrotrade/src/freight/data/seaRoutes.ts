import type { Waypoint } from "@/freight/lib/dataverse/entities";

const ROUTES: Readonly<Record<string, ReadonlyArray<readonly [number, number]>>> = {};

const toWaypoints = (pts: ReadonlyArray<readonly [number, number]>): Waypoint[] =>
  pts.map(([lon, lat]) => ({ lon, lat }));

export function pairRoute(originKey: string, destKey: string): Waypoint[] | null {
  const fwd = ROUTES[`${originKey}|${destKey}`];
  if (fwd) return toWaypoints(fwd);
  const rev = ROUTES[`${destKey}|${originKey}`];
  return rev ? toWaypoints(rev).reverse() : null;
}
