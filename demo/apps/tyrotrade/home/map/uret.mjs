// Haritanın sabit verisi bir kez üretilir: kıyılar Natural Earth 110m'den, deniz yolları searoute-ts ile; kara yolu elle, hava yolu yay. Yeni liman çifti eklenince: node demo/apps/tyrotrade/home/map/uret.mjs
import { readFileSync, writeFileSync } from "node:fs"
import { feature } from "topojson-client"
import * as sr from "searoute-ts"
import { registerHooks } from "node:module"

registerHooks({ resolve: (spec, ctx, next) => next(spec.startsWith("@tyro/world/") ? new URL(`../../../../../packages/tyro-world/src/${spec.slice(12)}`, import.meta.url).href : spec, ctx) })
const { PORTS } = await import("../../overlay/src/lib/fixtures/world.js"), { VOYAGES } = await import("../../overlay/src/lib/fixtures/fleet.js"), { GATES } = await import("../../overlay/src/lib/fixtures/loads.js")

const at = (f) => new URL(f, import.meta.url), r = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d
const world = JSON.parse(readFileSync(at("../../../../../apps/tyrostock/src/data/world-110m.json")))
const key = Object.keys(world.objects).find((k) => k === "land") ?? Object.keys(world.objects)[0]
const shapes = [feature(world, world.objects[key])].flat().flatMap((f) => f.features ?? [f]).flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates))
const land = shapes.map(([ring]) => ring.slice(0, -1).map(([x, y]) => [r(x), r(y)])).filter((ring) => ring.some(([x, y]) => x > -112 && x < 152 && y > -48 && y < 74))

/** Douglas-Peucker: yol birkaç düğümle aynı görünür */
function thin(p, tol) {
  if (p.length < 3) return p
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1], L = Math.hypot(bx - ax, by - ay) || 1
  let far = 0, at = 0
  p.forEach(([x, y], i) => { const d = L < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L; if (d > far) { far = d; at = i } })
  return far > tol ? [...thin(p.slice(0, at + 1), tol).slice(0, -1), ...thin(p.slice(at), tol)] : [p[0], p[p.length - 1]]
}
const point = (c) => ({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: c } }), go = sr.seaRoute ?? sr.default
/** Kara yolunun düğümleri elle: [boylam, enlem]. Sınır noktaları `GATES`ten gelir, yol tam üstünden geçer. */
const P = { ist: [28.8, 41.1], edi: [26.55, 41.67], kap: GATES["Kapıkule"], sof: [23.3, 42.7], nis: [21.9, 43.3], bel: [20.5, 44.8], bud: [19.1, 47.5], bra: [17.1, 48.15], brn: [16.6, 49.2], ost: [18.3, 49.8], wro: [17.04, 51.1], can: [26.4, 40.15], vie: [16.4, 48.2], nur: [11.1, 49.45], cgn: [6.96, 50.9], cal: GATES.Calais, lon: [-0.1, 51.5], mil: [9.2, 45.5], zag: [16, 45.8] }
const south = [P.kap, P.sof, P.nis, P.bel, P.bud, P.bra]
const LAND_WAYS = {
  "truck:Derince>Łódź": [P.ist, P.edi, ...south, P.brn, P.ost], "truck:İzmir>Łódź": [P.can, P.edi, ...south, P.brn, P.ost], "truck:Derince>Poznań": [P.ist, P.edi, ...south, P.brn, P.wro], "truck:İzmir>Poznań": [P.can, P.edi, ...south, P.brn, P.wro],
  "truck:İzmir>Leeds": [P.can, P.edi, P.kap, P.sof, P.nis, P.bel, P.bud, P.vie, P.nur, P.cgn, P.cal, P.lon], "truck:Genoa>Derince": [P.mil, P.zag, P.bel, P.nis, P.sof, P.kap, P.edi, P.ist],
  "rail:Xi'an>Derince": [[103.8, 36.06], [95.8, 40.5], [87.6, 43.8], [76.9, 43.2], [65.5, 44.8], [57.2, 46], [51.2, 43.65], [49.9, 40.4], [44.8, 41.7], GATES.Kars, [41.3, 39.9], [37, 39.75], [32.9, 39.9]], "rail:Derince>Poznań": [P.ist, P.edi, ...south, P.brn, P.wro],
}
/** Uçağın yolu: iki kent arasındaki en kısa yay */
function arc([x1, y1], [x2, y2], n = 22) {
  const R = Math.PI / 180, v = (x, y) => [Math.cos(y * R) * Math.cos(x * R), Math.cos(y * R) * Math.sin(x * R), Math.sin(y * R)], a = v(x1, y1), b = v(x2, y2), w = Math.acos(a.reduce((t, q, i) => t + q * b[i], 0))
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = a.map((q, k) => (Math.sin((1 - t) * w) * q + Math.sin(t * w) * b[k]) / Math.sin(w)); return [Math.atan2(p[1], p[0]) / R, Math.asin(p[2]) / R] })
}
const routes = {}
for (const v of VOYAGES) {
  const [from, to] = [v[3], v[4]], mode = v.at(-1)?.mode ?? "ship", sea = mode === "ship" || mode === "box", k = `${sea ? "" : `${mode}:`}${from}>${to}`
  if (routes[k]) continue
  if (!sea) {
    const a = PORTS[from].slice(1), b = PORTS[to].slice(1)
    if (mode !== "air" && !LAND_WAYS[k]) throw new Error(`Kara yolu çizilmemiş: ${k}`)
    routes[k] = (mode === "air" ? arc(a, b) : [a, ...LAND_WAYS[k], b]).map(([x, y]) => [r(x, 2), r(y, 2)])
    continue
  }
  const a = PORTS[from].slice(1), b = PORTS[to].slice(1), c = go(point(a), point(b), "kilometers").geometry.coordinates
  routes[k] = thin([a, ...c, b], 0.18).map(([x, y]) => [r(x, 2), r(y, 2)])
}
writeFileSync(at("./land.json"), JSON.stringify(land))
writeFileSync(at("./routes.json"), JSON.stringify(routes))
console.log(key, land.length, "kıyı,", land.reduce((s, q) => s + q.length, 0), "nokta ·", Object.entries(routes).map(([k, p]) => `${k} ${p.length}`).join(" · "))
