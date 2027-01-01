import type { Position } from "geojson";

/** DEMO: kurgusal seferlerin hiçbiri iç denize uğramaz. */
export function inCaspian(_port: Position): boolean {
  return false;
}

export function caspianLeg(
  _from: Position,
  _to: Position,
  _sea: (a: Position, b: Position) => Position[] | null,
): Position[] | null {
  return null;
}
