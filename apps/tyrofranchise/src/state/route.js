// Adresler: ekran ve mercek hep adresten açılır; geri tuşu merceği kapatır. Diğer sorgu değerleri korunur.
import { go } from "@tyro/ui/lib/hooks.js"

const read = () => { const [p, q = ""] = window.location.hash.replace(/^#\/?/, "").split("?"); return { parts: p.split("/").filter(Boolean), query: Object.fromEntries(new URLSearchParams(q)) } }
/** Sorguyu yerinde değiştir: setQuery({ m: 12, olcu: null }) (null siler) */
export function setQuery(patch, { replace = true } = {}) { const { parts, query } = read(); go(parts.join("/") || "ag", { ...query, ...patch }, { replace }) }
/** Bayi merceği: Bayiler sayfasında #/bayiler/b-12, başka sayfada …?bayi=b-12 */
export function openDealer(id) { const { parts, query } = read(); if (parts[0] === "bayiler") go(`bayiler/${id}`, query); else go(parts.join("/") || "ag", { ...query, bayi: id }) }
export function closeDealer() { const { parts, query } = read(); if (parts[0] === "bayiler") go("bayiler", { ...query, bayi: null }); else go(parts.join("/") || "ag", { ...query, bayi: null }) }
