import { routeOf } from "@tyro/ui/lib/route.js"
import { lookOf } from "@tyro/ui/look.jsx"
import { view } from "./store.js"

export const { setQuery, back, useSift, useTab } = routeOf("genel", ["q", "birim", "rol", "durum", "app", "gun", "cihaz", "sehir", "kim", "tur", "saat"])
export const useLook = lookOf(view, "genel")
export { finder } from "@tyro/ui/lib/route.js"
