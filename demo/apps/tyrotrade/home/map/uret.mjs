// Haritanın sabit verisi bir kez üretilir: kıyılar Natural Earth 110m'den, deniz yolları searoute-ts ile. Yeni liman çifti eklenince: node demo/apps/tyrotrade/home/map/uret.mjs
import { readFileSync, writeFileSync } from "node:fs"
import { feature } from "topojson-client"
import * as sr from "searoute-ts"
import { registerHooks } from "node:module"

registerHooks({ resolve: (spec, ctx, next) => next(spec.startsWith("@tyro/world/") ? new URL(`../../../../../packages/tyro-world/src/${spec.slice(12)}`, import.meta.url).href : spec, ctx) })
const { PORTS } = await import("../../overlay/src/lib/fixtures/world.js"), { VOYAGES } = await import("../../overlay/src/lib/fixtures/fleet.js")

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
const routes = {}
for (const v of VOYAGES) {
  const [from, to] = [v[3], v[4]], k = `${from}>${to}`
  if (routes[k]) continue
  const a = PORTS[from].slice(1), b = PORTS[to].slice(1), c = go(point(a), point(b), "kilometers").geometry.coordinates
  routes[k] = thin([a, ...c, b], 0.18).map(([x, y]) => [r(x, 2), r(y, 2)])
}
writeFileSync(at("./land.json"), JSON.stringify(land))
writeFileSync(at("./routes.json"), JSON.stringify(routes))
console.log(key, land.length, "kıyı,", land.reduce((s, q) => s + q.length, 0), "nokta ·", Object.entries(routes).map(([k, p]) => `${k} ${p.length}`).join(" · "))
