import NumberFlow from "@number-flow/react"
import { locale, parts, symbol, tx } from "./lib/format.js"

/**
 * Dönen rakam. kind: num · pct · money. Büyük sayılar kısalır (48,6 Mn), birim küçük ve soluk yazılır.
 *   <Num v={48612300} kind="money" />  <Num v={0.124} kind="pct" digits={1} />  <Num v={14820} unit="ton" />
 * still: dönmeden değişir (sürüklerken, imleç gezdirirken: rakamlar üst üste binmesin)
 */
export function Num({ v, kind = "num", cur = "TRY", unit, digits, full = false, sign = false, still = false, className = "" }) {
  const en = locale() === "en-US"
  if (v == null || Number.isNaN(v)) return <span className={`ty-num ${className}`}>–</span>
  const p = kind === "pct" ? { n: v * 100, unit: "", digits: digits ?? 0 } : full ? { n: v, unit: "", digits: digits ?? 0 } : parts(v, digits)
  // Eksi işareti simgenin önünde durur (−₺58), sıfıra yuvarlanan değer işaretsizdir
  const size = Math.abs(p.n), zero = Number(size.toFixed(p.digits)) === 0
  const plus = zero ? "" : v < 0 ? "−" : sign ? "+" : ""
  const pre = kind === "pct" ? (en ? plus : `${plus}%`) : kind === "money" ? plus + symbol(cur) : plus
  const suf = kind === "pct" && en ? "%" : ""
  const u = [p.unit, unit].filter(Boolean).join(" ")
  const format = { minimumFractionDigits: p.digits, maximumFractionDigits: p.digits }
  return (
    <span className={`ty-num ${className}`}>
      {/* Dönen haneler ekran okuyucuda tek tek okunur; rakam orada tek cümledir */}
      <span className="ty-sr">{pre}{new Intl.NumberFormat(locale(), format).format(size)}{suf}{u && ` ${u}`}</span>
      <NumberFlow aria-hidden="true" value={size} locales={locale()} format={format} prefix={pre} suffix={suf} animated={!still} willChange />
      {u && <small aria-hidden="true">{u}</small>}
    </span>
  )
}

/** Küçük fark işareti: yön oku + değer. good: artış iyi mi (yoksa ters) */
export function Delta({ v, kind = "pct", digits = 1, good = true, unit = "", className = "" }) {
  if (v == null || Number.isNaN(v)) return null
  const flat = Math.abs(v) < 0.0005
  const tone = flat ? "flat" : (v > 0) === good ? "good" : "bad"
  const en = locale() === "en-US"
  const n = new Intl.NumberFormat(locale(), { maximumFractionDigits: digits }).format(Math.abs(kind === "pct" ? v * 100 : v))
  return (
    <span className={`ty-delta ${className}`} data-tone={tone}>
      <svg viewBox="0 0 10 10" aria-hidden="true"><path d={flat ? "M2 5h6" : v > 0 ? "M5 8V2M2.200 4.600 5 1.800l2.800 2.800" : "M5 2v6M2.200 5.400 5 8.200l2.800-2.800"} /></svg>
      <span className="ty-sr">{flat ? tx("değişmedi", "unchanged") : v > 0 ? tx("arttı", "up") : tx("azaldı", "down")}</span>
      {kind === "pct" ? (en ? `${n}%` : `%${n}`) : n}{unit && ` ${unit}`}
    </span>
  )
}
