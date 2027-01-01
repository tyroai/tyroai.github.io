// Adresler: her ekran, her ayrıntı ve her süzgeç adresten açılır; geri tuşu bir önceki yere döner.
import { go } from "@tyro/ui/lib/hooks.js"

const read = () => { const [p, q = ""] = window.location.hash.replace(/^#\/?/, "").split("?"); return { parts: p.split("/").filter(Boolean), query: Object.fromEntries(new URLSearchParams(q)) } }
/** Sorguyu yerinde değiştir: setQuery({ m: 12, olcu: null }) (null siler) */
export function setQuery(patch, { replace = true } = {}) { const { parts, query } = read(); go(parts.join("/") || "genel", { ...query, ...patch }, { replace }) }
/** Bayinin sayfası */
export const openDealer = (id, sekme) => go(`bayiler/${id}`, sekme ? { sekme } : undefined)
export const openCustomer = (id) => go(`musteriler/${id}`)
/** Ayrıntıdan listeye: süzgeç bozulmadan geri döner, doğrudan açıldıysa listeye gider */
export function back(to) { const had = window.history.length > 1 && document.referrer !== undefined && back.seen; if (had) window.history.back(); else go(to) }
if (typeof window !== "undefined") window.addEventListener?.("hashchange", () => { back.seen = true })
