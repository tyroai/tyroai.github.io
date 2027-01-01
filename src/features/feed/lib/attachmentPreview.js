
const IMAGE = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  svg: "image/svg+xml",
}
const TEXT = new Set([
  "txt",
  "csv",
  "tsv",
  "json",
  "xml",
  "md",
  "log",
  "ini",
  "yaml",
  "yml",
  "sql",
  "ics",
  "vcf",
  "eml",
])
const HTML = new Set(["html", "htm"])
const OFFICE = new Set(["docx", "xlsx", "pptx"])

const MB = 1024 * 1024
export const PREVIEW_LIMIT = {
  image: 25 * MB,
  pdf: 25 * MB,
  text: 8 * MB,
  html: 5 * MB,
  office: 15 * MB,
}
export const TEXT_READ = 1_000_000

export function previewKind({ ext = "", contentType = "" } = {}) {
  const e = String(ext).toLowerCase()
  if (IMAGE[e]) return "image"
  if (e === "pdf") return "pdf"
  if (HTML.has(e)) return "html"
  if (TEXT.has(e)) return "text"
  if (OFFICE.has(e)) return "office"
  const type = String(contentType).toLowerCase()
  if (e) return null
  if (/^image\/(png|jpe?g|gif|webp|bmp)$/.test(type)) return "image"
  if (type === "application/pdf") return "pdf"
  if (type === "text/html") return "html"
  if (type.startsWith("text/")) return "text"
  return null
}

export function previewPlan(att) {
  const kind = previewKind(att)
  const tooLarge = Boolean(kind && att?.size != null && att.size > PREVIEW_LIMIT[kind])
  return { kind, tooLarge }
}

export function blobType(att, kind) {
  if (kind === "pdf") return "application/pdf"
  if (kind === "image") return IMAGE[String(att?.ext ?? "").toLowerCase()] ?? att?.contentType ?? ""
  return ""
}
