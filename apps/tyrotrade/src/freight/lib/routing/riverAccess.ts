import type { Position } from "geojson";

interface River {
  id: string;
  path: Position[];
}

const RIVERS: River[] = [
  { id: "kutch", path: [[70.22, 23.03], [70.0, 22.9], [69.6, 22.75], [69.2, 22.62], [68.85, 22.45], [68.6, 22.1]] },
];

const ON_RIVER_KM = 60;

export function km(a: Position, b: Position): number {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b[1] - a[1]) / 2) ** 2 + Math.cos(r(a[1])) * Math.cos(r(b[1])) * Math.sin(r(b[0] - a[0]) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export interface RiverAccess {
  river: string;
  path: Position[];
}

export function riverAccess(port: Position): RiverAccess | null {
  let best: { river: River; i: number; d: number } | null = null;
  for (const river of RIVERS) {
    river.path.forEach((p, i) => {
      const d = km(port, p);
      if (!best || d < best.d) best = { river, i, d };
    });
  }
  const hit = best as { river: River; i: number; d: number } | null;
  if (!hit || hit.d > ON_RIVER_KM) return null;
  return { river: hit.river.id, path: [port, ...hit.river.path.slice(hit.i + 1)] };
}
