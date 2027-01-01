import { MARKET_CATALOG } from "@/lib/marketCatalog"
import { headerOf } from "@/features/widgets/registry"


export const faceLabelKey = (id, show) =>
  headerOf(id).labels?.[show] ?? `headerWidgets.face.${show}`

export const MARKET_FACE_MAX = 2
export const MARKET_FACE_DEFAULT = ["usd"]
const MARKET_IDS = new Set(MARKET_CATALOG.map((r) => r.id))

export function faceOptionsOf(id) {
  return { shows: headerOf(id).shows ?? [], codes: id === "market", city: id === "world-clock" }
}

export function sanitizeFace(id, raw) {
  const opts = faceOptionsOf(id)
  if (!raw || typeof raw !== "object" || !opts.shows.length) return null
  const out = {}
  if (opts.shows.includes(raw.show) && raw.show !== opts.shows[0]) out.show = raw.show
  if (opts.codes && Array.isArray(raw.codes)) {
    const codes = [...new Set(raw.codes.filter((c) => MARKET_IDS.has(c)))].slice(0, MARKET_FACE_MAX)
    if (codes.length && codes.join() !== MARKET_FACE_DEFAULT.join()) out.codes = codes
  }
  if (opts.city && typeof raw.city === "string" && /^[a-z-]{2,40}$/.test(raw.city))
    out.city = raw.city
  return Object.keys(out).length ? out : null
}

export function faceOf(id, saved) {
  const opts = faceOptionsOf(id)
  return {
    show: saved?.show ?? opts.shows[0] ?? "icon",
    codes: saved?.codes ?? (opts.codes ? MARKET_FACE_DEFAULT : []),
    city: saved?.city ?? null,
  }
}

export function toggleCode(codes, id) {
  if (codes.includes(id)) return codes.length > 1 ? codes.filter((c) => c !== id) : codes
  return codes.length < MARKET_FACE_MAX ? [...codes, id] : codes
}
