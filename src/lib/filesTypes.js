import { FILE_TONE, NEUTRAL_TONE } from "@/lib/fileMeta"


export const TYPE_FAMILIES = [
  { id: "word", exts: ["docx", "doc", "docm", "dotx", "dot", "rtf", "odt"] },
  { id: "excel", exts: ["xlsx", "xls", "xlsm", "xlsb", "csv", "ods"] },
  { id: "powerpoint", exts: ["pptx", "ppt", "pptm", "ppsx", "pps", "odp"] },
  { id: "pdf", exts: ["pdf"] },
  { id: "image", exts: ["png", "jpg", "jpeg", "gif", "bmp", "svg", "webp", "heic", "tif", "tiff"] },
  { id: "video", exts: ["mp4", "mov", "m4v", "avi", "wmv", "mkv", "webm"] },
  { id: "archive", exts: ["zip", "rar", "7z", "tar", "gz"] },
  { id: "mail", exts: ["msg", "eml"] },
].map((f) => ({ ...f, tone: FILE_TONE[f.exts[0]] ?? NEUTRAL_TONE }))

const FAMILY_OF_EXT = new Map(TYPE_FAMILIES.flatMap((f) => f.exts.map((e) => [e, f.id])))
export const KNOWN_FAMILIES = new Set([...TYPE_FAMILIES.map((f) => f.id), "other"])
export const KNOWN_EXTS = TYPE_FAMILIES.flatMap((f) => f.exts)

export function typeFamily(item) {
  if (item.kind !== "file") return "folder"
  return FAMILY_OF_EXT.get(item.ext) ?? "other"
}

export function familyOfExt(ext) {
  const e = String(ext ?? "")
    .trim()
    .toLowerCase()
    .replace(/^\./, "")
  return FAMILY_OF_EXT.get(e) ?? "other"
}

export function activeTypes(types) {
  return [...new Set((types ?? []).filter((t) => KNOWN_FAMILIES.has(t)))]
}
