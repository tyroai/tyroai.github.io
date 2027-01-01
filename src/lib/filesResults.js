import { normaliseDriveItem } from "@/lib/driveItem"
import { familyOfExt, typeFamily } from "@/lib/filesTypes"


export function parseSummary(summary) {
  const src = String(summary ?? "").replace(/<ddd\/>/g, "…")
  const out = []
  const re = /<c0>(.*?)<\/c0>/g
  let last = 0
  let m
  while ((m = re.exec(src))) {
    if (m.index > last) out.push({ text: stripTags(src.slice(last, m.index)), mark: false })
    out.push({ text: stripTags(m[1]), mark: true })
    last = m.index + m[0].length
  }
  if (last < src.length) out.push({ text: stripTags(src.slice(last)), mark: false })
  return out.filter((p) => p.text)
}
function stripTags(s) {
  return s.replace(/<[^>]*>/g, "")
}

export function normaliseHit(hit) {
  const r = hit?.resource
  if (!r?.id) return null
  return { ...normaliseDriveItem(r), summary: hit.summary ?? "" }
}

export function typeCounts({ aggregations = null, items = [] } = {}) {
  const agg = Array.isArray(aggregations)
    ? aggregations.find((a) => String(a?.field ?? "").toLowerCase() === "filetype")
    : null
  if (Array.isArray(agg?.buckets)) {
    const counts = {}
    for (const b of agg.buckets) {
      const key = String(b?.key ?? "").trim()
      if (!key) continue
      const fam = familyOfExt(key)
      counts[fam] = (counts[fam] ?? 0) + (Number(b.count) || 0)
    }
    return { counts, approx: true, source: "aggregation" }
  }
  const counts = {}
  for (const it of items ?? []) {
    if (it?.kind !== "file") continue
    const fam = typeFamily(it)
    counts[fam] = (counts[fam] ?? 0) + 1
  }
  return { counts, approx: false, source: "loaded" }
}

export function folderOfUrl(webUrl) {
  if (!webUrl) return null
  let url
  try {
    url = new URL(webUrl)
  } catch {
    return null
  }
  if (/\/_layouts\//i.test(url.pathname)) return null
  const parts = url.pathname.split("/").filter(Boolean)
  if (parts.length < 2) return null
  const parentPath = `/${parts.slice(0, -1).join("/")}`
  let name = parts[parts.length - 2]
  try {
    name = decodeURIComponent(name)
  } catch {
  }
  return { url: `${url.origin}${parentPath}`, name }
}

const LIBRARY_ROOTS = new Set(["documents", "shared documents", "belgeler", "paylaşılan belgeler"])

export function locationParts(item, { myRoot = "" } = {}) {
  const parent = folderOfUrl(item.webUrl)
  if (!parent) return null
  let path
  try {
    path = decodeURIComponent(new URL(parent.url).pathname)
  } catch {
    return null
  }
  const parts = path.split("/").filter(Boolean)
  const mine =
    myRoot && parent.url.toLowerCase().startsWith(myRoot.replace(/\/+$/, "").toLowerCase())
  if (parts[0] === "personal") {
    return { root: mine ? "onedrive" : "sharedOnedrive", siteName: "", segments: parts.slice(3) }
  }
  if (parts[0] === "sites" || parts[0] === "teams") {
    const rest = parts.slice(2)
    const lib = rest[0] && LIBRARY_ROOTS.has(rest[0].toLowerCase()) ? 1 : 0
    return { root: "site", siteName: parts[1] ?? "", segments: rest.slice(lib) }
  }
  const lib = parts[0] && LIBRARY_ROOTS.has(parts[0].toLowerCase()) ? 1 : 0
  return { root: "site", siteName: "", segments: parts.slice(lib) }
}

export function joinSegments(segments, max = 3) {
  const s = segments.filter(Boolean)
  if (s.length <= max) return s.join(" › ")
  return [s[0], "…", ...s.slice(-(max - 1))].join(" › ")
}

export function facetFolders(items, limit = 50) {
  const byUrl = new Map()
  for (const it of items) {
    if (it.kind !== "file") continue
    const f = folderOfUrl(it.webUrl)
    if (!f || LIBRARY_ROOTS.has(f.name.toLowerCase())) continue
    const key = f.url.toLowerCase()
    const prev = byUrl.get(key)
    if (prev) prev.count += 1
    else
      byUrl.set(key, {
        ...f,
        count: 1,
        driveId: it.driveId ?? null,
        parentId: it.parentId ?? null,
        sample: it,
      })
  }
  return [...byUrl.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "tr"))
    .slice(0, limit)
}
