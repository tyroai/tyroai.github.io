import { DOC_FOLDERS, ORG_CHART_URL, POLICY_FOLDERS } from "@/data/companyDocs"
import { extOf } from "@/lib/driveItem"
import { fold } from "@/lib/fold"


export function policyTarget(url) {
  let u
  try {
    u = new URL(url)
  } catch {
    return null
  }
  const id = u.searchParams.get("id")
  if (!id) return null
  const parts = id.split("/").filter(Boolean)
  if (parts.length < 4 || (parts[0] !== "sites" && parts[0] !== "teams")) return null
  return {
    host: u.host,
    sitePath: `/${parts[0]}/${parts[1]}`,
    library: parts[2],
    relPath: parts.slice(3).join("/"),
    folderUrl: `${u.origin}/${parts.join("/")}`,
  }
}

export const POLICY_ITEMS = POLICY_FOLDERS.map((f) => ({
  id: `policy:${f.id}`,
  policyId: f.id,
  kind: "folder",
  source: "corporate",
  name: f.name,
  fallbackUrl: f.url,
  target: policyTarget(f.url),
}))

export const POLICY_ROOT_URL = (() => {
  const t = POLICY_ITEMS[0]?.target
  if (!t) return ""
  return t.folderUrl.split("/").slice(0, -1).join("/")
})()

function cdnItem(folder, file) {
  const ext = extOf(file.id)
  return {
    id: `cdn:${folder.id}/${file.id}`,
    lightboxId: file.id,
    kind: "file",
    source: "corporate",
    name: file.name,
    ext,
    size: null,
    modified: null,
    modifiedBy: "",
    webUrl: file.url,
    thumbUrl: file.url,
    folderId: folder.id,
    folderName: folder.name,
    driveId: null,
    itemId: null,
    cdn: true,
  }
}

export const CDN_FOLDERS = DOC_FOLDERS.map((f) => ({
  id: `cdn:${f.id}`,
  cdnFolderId: f.id,
  kind: "folder",
  source: "corporate",
  name: f.name,
  childCount: f.files.length,
  items: f.files.map((file) => cdnItem(f, file)),
  lightbox: f.files,
}))

export const CDN_IMAGE_COUNT = CDN_FOLDERS.reduce((s, f) => s + f.items.length, 0)

export const ORG_CHART_ITEM = {
  id: "org-chart",
  kind: "link",
  source: "corporate",
  webUrl: ORG_CHART_URL,
}

export function searchCorporate(text, labels = {}) {
  const words = fold(text).split(/\s+/).filter(Boolean)
  if (!words.length) return { images: [], folders: [], org: false }
  const hit = (hay) => {
    const h = fold(hay)
    return words.every((w) => h.includes(w))
  }
  const images = CDN_FOLDERS.flatMap((f) =>
    f.items.filter((it) => hit(`${it.name} ${f.name} ${labels.imagesLabel ?? ""}`)),
  )
  const folders = [
    ...CDN_FOLDERS.filter((f) => hit(`${f.name} ${labels.imagesLabel ?? ""}`)),
    ...POLICY_ITEMS.filter((f) => hit(`${f.name} ${labels.policyLabel ?? ""}`)),
  ]
  const org = hit(`${labels.orgLabel ?? ""} organizasyon şeması org chart`)
  return { images, folders, org }
}
