// Kabartma harita için coğrafya: il sınırları, nokta il içinde mi, işletme kıvılcımlarının yeri. Hepsi istenince kurulur.
import shapes from "@tyro/world/provinces.json"
import { rng } from "@tyro/ui/lib/rng.js"
import { B, DEALERS } from "./world.js"

/** [{ plate, name, polys: [[halka: [lon, lat][]]…], box: [minLon, minLat, maxLon, maxLat] }] */
export const SHAPES = shapes.features.map((f) => {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates
  const box = [180, 90, -180, -90]
  for (const [ring] of polys) for (const [x, y] of ring) { if (x < box[0]) box[0] = x; if (y < box[1]) box[1] = y; if (x > box[2]) box[2] = x; if (y > box[3]) box[3] = y }
  return { plate: f.properties.number, name: f.properties.name, polys, box }
})
export const shapeOf = new Map(SHAPES.map((s) => [s.plate, s]))
/** Ülke çerçevesi: [batı, güney, doğu, kuzey] */
export const BOUNDS = [25.6, 35.8, 44.9, 42.15]

export function inside(shape, lon, lat) {
  const b = shape.box
  if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) return false
  for (const poly of shape.polys) {
    let hit = false
    const ring = poly[0]
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x, y] = ring[i], [u, v] = ring[j]
      if (y > lat !== v > lat && lon < ((u - x) * (lat - y)) / (v - y) + x) hit = !hit
    }
    if (hit) return true
  }
  return false
}
/** Noktanın düştüğü il (plaka) ya da null */
export const plateAt = (lon, lat) => SHAPES.find((s) => inside(s, lon, lat))?.plate ?? null
export function km(aLat, aLon, bLat, bLon) { const k = Math.PI / 180, x = (bLon - aLon) * k * Math.cos(((aLat + bLat) / 2) * k), y = (bLat - aLat) * k; return Math.sqrt(x * x + y * y) * 6371 }

let points = null
/** İşletme yerleri: { lon: Float32Array, lat: Float32Array } (sıra = işletme no). Bayinin çevresine dağılır, il dışına ve denize taşmaz. */
export function bizPoints() {
  if (points) return points
  const lon = new Float32Array(B.n), lat = new Float32Array(B.n), r = rng("isletme:yer")
  for (let b = 0; b < B.n; b++) {
    const d = DEALERS[B.dealer[b]], shape = shapeOf.get(d.plate), wide = d.plate === 34 ? 0.045 : 0.05 + Math.min(0.11, d.size / 1400)
    let x = d.lon, y = d.lat
    for (let k = 0; k < 7; k++) { const a = r() * 6.2832, q = Math.sqrt(-Math.log(1 - r() * 0.98)) * wide * (1 - k * 0.12); const u = d.lon + Math.cos(a) * q * 1.28, v = d.lat + Math.sin(a) * q; if (inside(shape, u, v)) { x = u; y = v; break } }
    lon[b] = x; lat[b] = y
  }
  return (points = { lon, lat })
}
