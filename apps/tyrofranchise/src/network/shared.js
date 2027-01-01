// Levhanın iki yeri (Ağ sahnesi, Genel bakış kartı) aynı veriyi ve aynı bakış kutularını kullanır.
import { useMemo } from "react"
import { CITIES } from "@tyro/world"
import { shapeOf, useSel } from "@/state/index.js"
import { lamps, pits, shapeAt, sparks } from "./model.js"
import { X, Y } from "./pins.js"

export const regionOf = new Map(CITIES.map((c) => [c.plate, c.region]))
export const platesOf = (region) => CITIES.filter((c) => c.region === region).map((c) => c.plate)
/** İllerin levhadaki kutusu */
export const boxOf = (plates) => plates.map((p) => shapeOf.get(p).box).reduce((a, b) => [Math.min(a[0], X(b[0])), Math.min(a[1], Y(b[1])), Math.max(a[2], X(b[2])), Math.max(a[3], Y(b[3]))], [99, 99, -99, -99])
/** Bir bayinin çevresi */
export const around = (list, id, r) => { const l = list.find((x) => x.id === id); return l && [l.tx - r, l.ty - r * 0.6, l.tx + r, l.ty + r * 0.6] }
/** Sahnenin verisi: [lambalar, değişti işareti] */
export function useLamps(metric) {
  const a = useSel(lamps), b = useSel(pits), c = useSel(sparks), d = useSel(shapeAt, metric)
  return [a, useMemo(() => ({}), [a, b, c, d])] // eslint-disable-line
}
