import { formatNumber } from "@/freight/lib/format"

const isNum = (v) => typeof v === "number" && Number.isFinite(v)

export function dirOf(n, digits = 0) {
  if (!isNum(n)) return undefined
  const k = 10 ** digits
  const r = Math.round(n * k) / k
  return r > 0 ? "up" : r < 0 ? "down" : "flat"
}

export const storyKey = (base, n, digits = 0) => `${base}.${dirOf(n, digits) ?? "none"}`

export const absText = (n, digits = 0) => (isNum(n) ? formatNumber(Math.abs(n), digits) : null)

export const lastValues = (values, n) => (values ?? []).filter(isNum).slice(-n)

export function splitRich(text) {
  return String(text ?? "")
    .split("**")
    .map((part, i) => ({ text: part, bold: i % 2 === 1 }))
    .filter((p) => p.text !== "")
}

export function splitWords(text) {
  let i = 0
  return splitRich(text).map((part) => ({
    bold: part.bold,
    tokens: part.text
      .split(/(\s+)/)
      .filter((piece) => piece !== "")
      .map((piece) => (/^\s+$/.test(piece) ? { text: piece } : { text: piece, i: i++ })),
  }))
}
