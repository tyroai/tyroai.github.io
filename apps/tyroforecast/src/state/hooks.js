// Ekranların kapısı: hangi dünyaya bakıyorum, hangi seçim, hangi mercek.
import { useCallback, useSyncExternalStore } from "react"
import { go, slug, useRoute } from "@tyro/ui"
import { FAMILIES, PRODUCTS, REGIONS } from "../ufuk/data.js"
import { draft, store, view } from "./store.js"
import { worldOf } from "./world.js"

const whatOf = (s, levers = s.base, events = s.events) => ({ levers, events, fixes: s.fixes, guards: s.guards, cells: s.cells, held: s.held, byCalendar: s.byCalendar })
/** Plan dünyası: Ürünler, Mevsim, Senaryolar, Plan, İsabet ve bütün içgörüler buna bakar */
export const planWorld = (s = store.get()) => worldOf(whatOf(s))
export const usePlan = () => planWorld(store.use())
/** Plan dünyası, o an pencerede oynatılan kampanya ya da zamla birlikte */
export function useDated() { const s = store.use(), d = draft.use(); return worldOf(whatOf(s, s.base, d.event ? s.events.map((e) => (e.id === d.event.id ? d.event : e)) : s.events)) }
/** Deneme masasının dünyası: denenen kollar ve sürüklenen taş içinde. { w, plan, trial: plandan farklı mı, levers, dragging } */
export function useLive() {
  const s = store.use(), d = draft.use(), levers = d.levers ?? s.levers, events = d.event ? s.events.map((e) => (e.id === d.event.id ? d.event : e)) : s.events
  const w = worldOf(whatOf(s, levers, events)), plan = planWorld(s), trial = Object.keys(levers).some((k) => levers[k] !== s.base[k])
  return { w, plan, trial, levers, dragging: !!(d.levers || d.event) }
}
/** Senaryonun dünyası (planın düzeltmeleriyle, senaryonun kolları ve ek olaylarıyla) */
export const scenarioWorld = (x, s = store.get()) => worldOf(whatOf(s, x.levers, [...s.events, ...x.extra.filter((e) => !s.events.some((q) => q.id === e.id))]))

const find = (list, q) => list.find((x) => slug(x) === q)
/** Süzgeç adreste durur: ?aile=dis-cephe&bolge=ege&urun=120120 → [{ family, region, code }, set(yama)] */
export function useScope() {
  const { page, parts, query } = useRoute("ufuk"), sel = { family: find(FAMILIES, query.aile), region: find(REGIONS, query.bolge), code: PRODUCTS.some((p) => p.code === query.urun) ? query.urun : undefined }
  const set = useCallback((patch) => { const n = { ...sel, ...patch }; if (patch.family && n.code && PRODUCTS.find((p) => p.code === n.code).family !== patch.family) n.code = undefined; go(parts.join("/"), { ...query, aile: n.family && slug(n.family), bolge: n.region && slug(n.region), urun: n.code }, { replace: true }) }, [page, JSON.stringify(query), JSON.stringify(sel)]) // eslint-disable-line
  return [sel, set]
}
/** Ürün merceği her sayfada açılır: ?mercek=120120 ya da ?mercek=120120.ege; #/urunler/120120 da aynı merceği açar */
export function useProductLens() {
  const { page, parts, query } = useRoute("ufuk"), [code, r] = (query.mercek ?? (page === "urunler" ? parts[1] : "") ?? "").split("."), item = PRODUCTS.find((p) => p.code === code)
  const close = useCallback(() => { const { mercek: _, ...rest } = query; go(page, rest) }, [page, JSON.stringify(query)]) // eslint-disable-line
  return { item, region: find(REGIONS, r), close }
}
export function openProduct(code, region) { const [p, q] = window.location.hash.replace(/^#\/?/, "").split("?"); go((p || "ufuk").split("/")[0], { ...Object.fromEntries(new URLSearchParams(q)), mercek: region ? `${code}.${slug(region)}` : code }) }
/** Kapanan pencere ya da silinen öğe odağı düşürdüyse ilk bulunana ver */
export const refocus = (...where) => setTimeout(() => { if (document.activeElement && document.activeElement !== document.body) return; where.map((q) => document.querySelector(q)).find(Boolean)?.focus({ preventScroll: true }) }, 90)
/** Dar sahne (telefon ve dikey tablet): aile rafı ve isabet notları yan yana sığmaz, telefondaki düzene geçer. CSS karşılığı max-width: 900px */
const SLIM = typeof matchMedia === "undefined" ? null : matchMedia("(max-width: 900px)")
export const useSlim = () => useSyncExternalStore((f) => { SLIM?.addEventListener("change", f); return () => SLIM?.removeEventListener("change", f) }, () => !!SLIM?.matches)
/** Birim ve ufuk (kalıcı): { unit, months, prism } */
export const useView = () => view.use()
