import { useState } from "react"

export function useCardPager(count) {
  const [raw, setRaw] = useState(0)
  const index = count === 0 ? 0 : Math.min(raw, count - 1)
  const setIndex = (i) => setRaw(count === 0 ? 0 : Math.max(0, Math.min(i, count - 1)))
  const next = () => setRaw(count === 0 ? 0 : (index + 1) % count)
  const prev = () => setRaw(count === 0 ? 0 : (index - 1 + count) % count)
  return { index, setIndex, next, prev }
}

export function counterText(index, count) {
  const pad = (n) => String(n).padStart(2, "0")
  return `${pad(index + 1)} / ${pad(count)}`
}

const MONTH_FMT = new Map()

function monthFormatter(locale) {
  const tag = locale === "ar" ? "en" : locale || "tr"
  if (!MONTH_FMT.has(tag)) {
    MONTH_FMT.set(tag, new Intl.DateTimeFormat(tag, { day: "numeric", month: "short" }))
  }
  return MONTH_FMT.get(tag)
}

export function formatCardDate(iso, locale) {
  const [y, m, d] = String(iso).split("-").map(Number)
  if (!y || !m || !d) return iso
  const parts = monthFormatter(locale).formatToParts(new Date(y, m - 1, d))
  const day = parts.find((p) => p.type === "day")?.value ?? String(d)
  const month = parts.find((p) => p.type === "month")?.value ?? ""
  const tag = locale === "ar" ? "en" : locale || "tr"
  return `${day} ${month.toLocaleUpperCase(tag)}`
}
