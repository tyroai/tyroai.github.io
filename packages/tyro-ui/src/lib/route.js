// Adres: her ekran, ayrıntı ve süzgeç adresten açılır; görünüm değişince süzgeç kalır, geri tuşu bir önceki yere döner.
// Uygulama bir kez kurar: export const { setQuery, back, useSift, useTab } = routeOf("genel", ["q", "durum", …])
import { useMemo } from "react"
import { go, useRoute } from "./hooks.js"
import { fold } from "./format.js"

const read = () => { const [p, q = ""] = window.location.hash.replace(/^#\/?/, "").split("?"); return { parts: p.split("/").filter(Boolean), query: Object.fromEntries(new URLSearchParams(q)) } }
let seen = false
if (typeof window !== "undefined") window.addEventListener?.("hashchange", () => { seen = true })
/** Ayrıntıdan listeye: süzgeç bozulmadan geri döner, doğrudan açıldıysa listeye gider */
export const back = (to) => { if (seen && window.history.length > 1) window.history.back(); else go(to) }

/** home: boş adresin sayfası · keys: "Temizle"nin sildiği süzgeçler */
export function routeOf(home, keys = ["q"]) {
  /** Sorguyu yerinde değiştir: setQuery({ m: 12, olcu: null }) (null siler) */
  const setQuery = (patch, { replace = true } = {}) => { const { parts, query } = read(); go(parts.join("/") || home, { ...query, ...patch }, { replace }) }
  /** Adresteki süzgeçler: { q, …, set(patch), clear(), on } */
  const useSift = () => {
    const { query } = useRoute(home)
    return useMemo(() => ({ ...query, q: query.q ?? "", set: (patch) => setQuery(Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v ?? null]))), clear: () => setQuery(Object.fromEntries(keys.map((k) => [k, null]))), on: keys.some((k) => query[k]) }), [query])
  }
  /** Açık sekme: adres doğruysa o, yoksa ilki */
  const useTab = (tabs) => { const { query } = useRoute(home); return tabs.some((t) => t.id === query.sekme) ? query.sekme : tabs[0].id }
  return { setQuery, back, useSift, useTab }
}
/** Metin araması: sözcüklerin hepsi alanlarda geçmeli. const ok = finder(q); ok(ad, il) */
export const finder = (q) => { const ws = fold(q).split(/\s+/).filter(Boolean); return ws.length ? (...fields) => { const t = fold(fields.join(" ")); return ws.every((w) => t.includes(w)) } : () => true }
