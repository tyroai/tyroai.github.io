import { useMemo } from "react"
import { minutesLeft, upcoming, isStale } from "@/lib/iett/iettView"
import {
  locateStop,
  nextBus,
  positionAgeSec,
  scheduleNow,
  splitStopName,
  stripOf,
} from "@/lib/iett/iettLive"

/** Canlı konum bu kadar eskiyse haritada gösterilmez (otobüs çoktan ilerlemiştir). */
const LIVE_MAX_AGE_S = 5 * 60

/**
 * Seçili durağın ekrana hazır görünümü (saf türetim, istek yok): sıradaki varışlar (dakika saatten
 * düşer), haritadaki otobüs ve kalan yolu, durak şeridi, tarifeden kalkış bilgisi, duyuru.
 */
export function useIettView(s, stop, now) {
  return useMemo(() => {
    if (!stop) return null
    const result = s.results[stop.code]
    const data = (stop.line && s.lines[stop.line]) || {}
    const arrivals = upcoming(stop, result, now, 4)
      .map((a) => ({ ...a, left: minutesLeft(a.eta, now) }))
      .filter((a) => a.eta == null || a.left != null)
    // iett.istanbul durak kodu vermiyor: ad ve yönle eşleşir (aynı adlı karşı durak ayrılır).
    const raw = String(stop.name ?? "").split(" - ")[0]
    const towards = stop.towards || splitStopName(stop.name).towards
    const at = locateStop(data.route, stop.code, raw, towards)
    const age = (b) => positionAgeSec(b.at, now)
    const live = data.live?.buses?.filter((b) => (age(b) ?? 1e9) <= LIVE_MAX_AGE_S)
    const bus = nextBus(data.route, live, stop.code, raw, towards)
    const here =
      stop.lat != null ? { lat: stop.lat, lon: stop.lon } : at ? at.stops[at.index] : null
    return {
      result,
      stale: isStale(result, now),
      first: arrivals[0] ?? null,
      later: arrivals.slice(1, 3),
      bus: bus ? { ...bus, line: stop.line, age: age(bus) } : null,
      strip: stripOf(data.route, stop.code, bus ? bus.stopsAway : null, 3, 1, raw, towards),
      coords: here,
      // Haritada gerçek yol çizgisi (varsa), yoksa durakları birleştiren çizgi.
      route: at ? (data.route?.lines?.[at.dir] ?? at.stops.map((x) => [x.lon, x.lat])) : null,
      schedule: scheduleNow(data.schedule?.tables, data.route, at?.dir, now),
      notice: result?.notices.find((n) => !stop.line || n.line === stop.line) ?? null,
      liveError: data.liveError ?? null,
      error: s.errors[stop.code] ?? null,
    }
  }, [s, stop, now])
}
