// Haritanın geometrisi: izdüşüm (Miller), kıyılar, yollar ve "t anında yük nerede". Çizim SeaMap.jsx'te. Veri: uret.mjs.
import { GATES } from "@/lib/fixtures/loads"
import { PORTS } from "@/lib/fixtures/world"
import { DAY } from "../state/time.js"
import LAND from "./land.json"
import ROUTES from "./routes.json"

const RAD = Math.PI / 180
const my = (lat) => -(1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD))) / RAD
const flat = ([x, y]) => [x, my(y)]
/** Tarih çizgisini geçen kıyı öbür yana atlamasın: boylam kesintisiz sürer */
const unwrap = (ring) => { let d = 0; return ring.map(([x, y], i) => { const g = i ? x - ring[i - 1][0] : 0; if (g > 180) d -= 360; else if (g < -180) d += 360; return [x + d, y] }) }
export const COAST = LAND.map((ring) => unwrap(ring).map(flat))
export const portAt = (name) => (PORTS[name] ? flat(PORTS[name].slice(1)) : GATES[name] ? flat(GATES[name]) : null)
export const countryOf = (name) => PORTS[name]?.[0] ?? ""

const WAYS = new Map(Object.entries(ROUTES).map(([k, line]) => {
  const p = line.map(flat), len = [0]
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  return [k, { p, len, all: len[len.length - 1] }]
}))
/** Yol: hesaplanmamış liman çifti çıkarsa iki liman arası düz çizgi */
export function wayOf(from, to, mode = "ship") {
  const k = `${mode === "ship" || mode === "box" ? "" : `${mode}:`}${from}>${to}`
  if (!WAYS.has(k)) { const a = portAt(from), b = portAt(to); WAYS.set(k, { p: [a, b], len: [0, Math.hypot(b[0] - a[0], b[1] - a[1])], all: Math.hypot(b[0] - a[0], b[1] - a[1]) }) }
  return WAYS.get(k)
}
/** Beklenen yerin (sınır) yoldaki payı; yük varış noktasında bekliyorsa 1 */
export function stopOf(way, s) {
  if (s.at === s.to || !GATES[s.at]) return 1
  const [x, y] = portAt(s.at), i = way.p.reduce((best, p, k) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(way.p[best][0] - x, way.p[best][1] - y) ? k : best), 0)
  return way.len[i] / way.all
}
/** Yolun f payındaki nokta: { x, y, a: yön (derece), i: geçilen son düğüm } */
export function along(way, f) {
  const d = Math.min(1, Math.max(0, f)) * way.all
  let i = way.len.findIndex((l) => l > d) - 1
  if (i < 0) i = f <= 0 ? 0 : way.p.length - 2
  const [a, b] = [way.p[i], way.p[i + 1]], k = (d - way.len[i]) / (way.len[i + 1] - way.len[i] || 1)
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, a: Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, i }
}

/** t anında yük: { stage, f: yolun payı, burnt: o güne dek yanan para }. Henüz çağrılmamışsa ya da işi bittiyse null. */
export function spot(s, t, now, stop = 1) {
  const live = t == null, at = live ? now : t, plan = s.stage === "open" || s.stage === "booked"
  // Bugün dosyadaki rakamın aynısı; geçmişe doğru azalır, geleceğe doğru işin sonundaki toplama yürür
  const { soFar, toCome } = s.risk, due = s.clock?.due ?? Infinity
  const burnt = at <= now ? (live || at >= now ? soFar : at <= due ? 0 : (soFar * (at - due)) / (now - due)) : soFar + toCome * Math.max(0, Math.min(1, (at - Math.max(now, due)) / Math.max(1, s.costEnd - Math.max(now, due))))
  const stage = live ? (plan ? "plan" : s.stage) : at >= s.doneAt ? "done" : at >= s.berthAt ? "berth" : at >= s.notice ? "wait" : at >= s.bl ? "sea" : at >= s.ld ? "load" : "plan"
  if (stage === "done" || (stage === "plan" && !live && at < s.loadEta - 14 * DAY)) return null
  const f = stage === "sea" ? Math.min(0.985, Math.max(0.02, (at - s.bl) / (s.notice - s.bl))) * stop : stage === "wait" ? stop : stage === "berth" ? stop + (1 - stop) * Math.min(0.97, (at - s.berthAt) / (s.doneAt - s.berthAt)) : 0
  return { stage, f, burnt, over: burnt > 0 }
}

/** Yakınlaştırma: [ad, batı, kuzey, doğu, güney] */
export const ZONES = { dunya: [-100, 62, 150, -42], avrupa: [-16, 61, 38, 29], asya: [60, 32, 130, -14], afrika: [-22, 38, 62, -40], amerika: [-98, 48, -4, -24] }
export const boxOf = (z) => { const [w, n, e, s] = ZONES[z] ?? ZONES.dunya; return [w, my(n), e, my(s)] }
/** Bütün yollar tek bölgede kalıyorsa o bölge, yoksa dünya */
export const zoneOf = (ways) => (ways.length && Object.keys(ZONES).slice(1).find((z) => { const [a, t, c, d] = boxOf(z); return ways.every((w) => w.p.every(([x, y]) => x >= a && x <= c && y >= t && y <= d)) })) || "dunya"
/** Kutuyu ekrana oturtur: { k, x, y } → ekran = boylam * k + x */
export function fit([x0, y0, x1, y1], w, h) { const k = Math.min(w / (x1 - x0), h / (y1 - y0)); return { k, x: w / 2 - ((x0 + x1) / 2) * k, y: h / 2 - ((y0 + y1) / 2) * k } }
