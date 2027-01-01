import { fold } from "@/lib/fold"
import { dayBucket } from "@/lib/filesDates"
import { bcp47, getDateTimeFormat } from "@/lib/intl-cache"


const UNITS = ["B", "KB", "MB", "GB", "TB"]
const numberFormats = new Map()
function numberFormat(locale, digits) {
  const key = `${locale}|${digits}`
  if (!numberFormats.has(key))
    numberFormats.set(key, new Intl.NumberFormat(bcp47(locale), { maximumFractionDigits: digits }))
  return numberFormats.get(key)
}

export function formatBytes(bytes, locale) {
  if (bytes == null || Number.isNaN(Number(bytes))) return ""
  let n = Number(bytes)
  let i = 0
  while (n >= 1024 && i < UNITS.length - 1) {
    n /= 1024
    i += 1
  }
  return `${numberFormat(locale, i === 0 || n >= 10 ? 0 : 1).format(n)} ${UNITS[i]}`
}

const relFormats = new Map()
function relFormat(locale) {
  if (!relFormats.has(locale))
    relFormats.set(locale, new Intl.RelativeTimeFormat(bcp47(locale), { numeric: "auto" }))
  return relFormats.get(locale)
}

export function formatFileTime(iso, now, locale) {
  const t = iso ? Date.parse(iso) : NaN
  if (Number.isNaN(t)) return ""
  const diff = now - t
  const rtf = relFormat(locale)
  if (diff >= -60e3 && diff < 60 * 60e3)
    return rtf.format(-Math.max(0, Math.round(diff / 60e3)), "minute")
  if (diff >= 0 && diff < 24 * 60 * 60e3 && dayBucket(iso, now) === "today")
    return rtf.format(-Math.round(diff / (60 * 60e3)), "hour")
  if (diff >= 0 && diff < 7 * 24 * 60 * 60e3) {
    const days = Math.round((startOfDay(now) - startOfDay(t)) / (24 * 60 * 60e3))
    return rtf.format(-days, "day")
  }
  const sameYear = new Date(t).getFullYear() === new Date(now).getFullYear()
  return getDateTimeFormat(locale, sameYear ? OPTS_DAY : OPTS_DAY_YEAR).format(new Date(t))
}
const OPTS_DAY = { day: "numeric", month: "short" }
const OPTS_DAY_YEAR = { day: "numeric", month: "short", year: "numeric" }
function startOfDay(t) {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function highlightRanges(name, text) {
  const words = fold(text)
    .split(/\s+/)
    .filter((w) => w.length >= 2)
  if (!words.length) return []
  const folded = fold(name)
  if (folded.length !== String(name).length) return []
  const ranges = []
  for (const w of words) {
    let from = 0
    let i
    while ((i = folded.indexOf(w, from)) >= 0) {
      ranges.push([i, i + w.length])
      from = i + w.length
    }
  }
  ranges.sort((a, b) => a[0] - b[0])
  const merged = []
  for (const r of ranges) {
    const last = merged[merged.length - 1]
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1])
    else merged.push([...r])
  }
  return merged
}

const EXTERNAL_EXTS = new Set(["aspx", "url", "one", "onetoc2", "lnk", "exe", "msi"])

export function opensExternally(item) {
  return item.kind === "link" || (item.kind === "file" && !item.cdn && EXTERNAL_EXTS.has(item.ext))
}
