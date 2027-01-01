import { formatNumber } from "@/freight/lib/format"
import { isNum } from "./numeric"

export const MISSING = "—"

export const fmtVol = (v) => (isNum(v) ? formatNumber(v) : MISSING)

export const toMmt = (mt) => (isNum(mt) ? mt / 1e6 : null)

export function fmtMmt(mt) {
  if (!isNum(mt)) return MISSING
  return formatNumber(mt / 1e6, mt !== 0 && Math.abs(mt) < 1000 ? 6 : 3)
}

export function fmtPct(v, t, key) {
  if (!isNum(v)) return MISSING
  const rounded = Math.round(v * 10) / 10 || 0
  return t(key, { v: `${rounded > 0 ? "+" : ""}${formatNumber(rounded, 1)}` })
}

export const seriesLine = (i) => ({ token: `var(--series-${i + 1})`, cssVar: `--series-${i + 1}` })

export const averageLine = { token: "var(--muted-foreground)", cssVar: "--muted-foreground" }
