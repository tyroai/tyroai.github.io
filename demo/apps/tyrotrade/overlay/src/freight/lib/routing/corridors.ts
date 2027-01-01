import type { Waypoint } from "@/freight/lib/dataverse/entities";

/**
 * DEMO: kaynaktaki elle çizilmiş koridor tabloları yok. Deniz yolu `searoute-ts` ile hesaplanır
 * (`seaRouteLine.ts`); buradaki orta nokta yalnız o yüklenene kadarki ilk çizgi içindir.
 */
export function selectCorridor(
  _originKey: string,
  _destKey: string,
  [ox, oy]: [number, number],
  [dx, dy]: [number, number],
): Waypoint[] {
  return Number.isFinite(ox) && Number.isFinite(dx) ? [{ lon: (ox + dx) / 2, lat: (oy + dy) / 2 }] : [];
}
