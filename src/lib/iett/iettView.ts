import type { Arrival, SavedStop, StopResult } from "./iettStore"

export const STALE_MS = 10 * 60_000

export function upcoming(stop: SavedStop, result: StopResult | undefined, nowMs: number, max = 3) {
  if (!result) return []
  return result.arrivals
    .filter((a: Arrival) => !stop.line || a.line === stop.line)
    .map((a: Arrival) => ({
      ...a,
      eta: a.minutes == null ? null : result.at + a.minutes * 60_000,
    }))
    .filter((a) => a.eta == null || a.eta >= nowMs - 60_000)
    .slice(0, max)
}

export const isStale = (result: StopResult | undefined, nowMs: number) =>
  !result || nowMs - result.at > STALE_MS

export function minutesLeft(eta: number | null, nowMs: number): number | null {
  if (eta == null || eta < nowMs - 30_000) return null
  return Math.max(1, Math.ceil((eta - nowMs) / 60_000))
}
