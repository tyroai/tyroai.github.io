import { getDateTimeFormat, getNumberFormat } from "@/lib/intl-cache"

export const FILE_TONE = {
  doc: "#2B579A",
  docx: "#2B579A",
  rtf: "#2B579A",
  odt: "#2B579A",
  xls: "#217346",
  xlsx: "#217346",
  xlsm: "#217346",
  csv: "#217346",
  ppt: "#B7472A",
  pptx: "#B7472A",
  pdf: "#C4314B",
  png: "#7C4DFF",
  jpg: "#7C4DFF",
  jpeg: "#7C4DFF",
  gif: "#7C4DFF",
  svg: "#7C4DFF",
  heic: "#7C4DFF",
  webp: "#7C4DFF",
  zip: "#B26A00",
  rar: "#B26A00",
  "7z": "#B26A00",
  msg: "#0F6CBD",
  eml: "#0F6CBD",
  txt: "#5B6B7B",
  md: "#5B6B7B",
  json: "#5B6B7B",
  xml: "#5B6B7B",
  one: "#7719AA",
  onetoc2: "#7719AA",
}
export const NEUTRAL_TONE = "#8A94A6"

export function formatSize(bytes, locale) {
  if (bytes == null) return ""
  const u = ["B", "KB", "MB", "GB"]
  let n = bytes
  let i = 0
  while (n >= 1024 && i < u.length - 1) {
    n /= 1024
    i++
  }
  const digits = i === 0 ? 0 : n < 10 ? 1 : 0
  const shown = locale
    ? getNumberFormat(locale, {
        maximumFractionDigits: digits,
        minimumFractionDigits: digits,
      }).format(n)
    : i === 0
      ? n
      : n.toFixed(digits)
  return `${shown} ${u[i]}`
}

const OPTS_DATE = { day: "numeric", month: "short" }

export function fileMeta(item, locale) {
  return [
    item.modifiedBy,
    item.modified ? getDateTimeFormat(locale, OPTS_DATE).format(new Date(item.modified)) : "",
    formatSize(item.size),
  ]
    .filter(Boolean)
    .join(" · ")
}
