import type { Arrival, SavedStop, StopResult } from "./iettStore"

/** Bakış bu kadar eskiyse saatler "eski" sayılır (kart soluklaşır, Yenile önerilir). */
export const STALE_MS = 10 * 60_000

/**
 * Durağın gösterilecek varışları: hat süzgeci varsa yalnız o hat; tahmini varış saati bakış
 * anına dakika eklenerek (İETT'nin "(22:10)" saati sefer saatidir, varış değil). Geçmişte kalan atlanır.
 */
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

/** Varışa kalan dakika, saatin kendisinden (yeni istek yok): en az 1, varış geçtiyse null. */
export function minutesLeft(eta: number | null, nowMs: number): number | null {
  if (eta == null || eta < nowMs - 30_000) return null
  return Math.max(1, Math.ceil((eta - nowMs) / 60_000))
}
