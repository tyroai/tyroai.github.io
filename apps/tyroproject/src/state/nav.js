// Adresler. Sayfa: #/tezgah · #/projeler · #/ekip · #/taslar · #/sunum. Mercek: kendi sayfasında yolun ikinci parçası,
// başka sayfada ?proje= ya da ?kisi= (sahne yerinde kalır).
import { go } from "@tyro/ui"
import { MEMBER, PROJECT } from "./build.js"

export const HOME = "tezgah"
const read = () => { const [p, q = ""] = window.location.hash.replace(/^#\/?/, "").split("?"); const parts = (p || HOME).split("/").filter(Boolean); return { page: parts[0] ?? HOME, path: parts.join("/"), query: Object.fromEntries(new URLSearchParams(q)) } }
const put = (own, key, id) => { const r = read(); if (r.page === own) go(`${own}/${id}`); else go(r.path || HOME, { ...r.query, proje: undefined, kisi: undefined, [key]: id }) }

export const openProject = (id) => put("projeler", "proje", id)
export const openPerson = (id) => put("ekip", "kisi", id)
export const openStone = (id) => go(`taslar/${id}`)
export const closeLens = () => { const r = read(); if (r.query.proje || r.query.kisi) go(r.path, { ...r.query, proje: undefined, kisi: undefined }); else go(r.page) }
/** Adresteki mercek: { kind: "proje" | "kisi", id } | null (bilinmeyen kimlik yok sayılır) */
export function lensOf({ page, parts, query }) {
  if (PROJECT.has(query.proje)) return { kind: "proje", id: query.proje }
  if (MEMBER.has(query.kisi)) return { kind: "kisi", id: query.kisi }
  if (page === "projeler" && PROJECT.has(parts[1])) return { kind: "proje", id: parts[1] }
  if (page === "ekip" && MEMBER.has(parts[1])) return { kind: "kisi", id: parts[1] }
  return null
}
