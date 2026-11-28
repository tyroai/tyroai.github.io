import { formatNumber } from "@/freight/lib/format"
import { isNum } from "./numeric"

/** Eksik değer ekranda tire olur, 0 olmaz. */
export const MISSING = "—"

/** Birim sütun başlığında ya da altyazıda yazılır; hücrede yalnız sayı durur. */
export const fmtVol = (v) => (isNum(v) ? formatNumber(v) : MISSING)

/** İşaretli yüzde; "%" işareti sözlükteki kalıpta (`key`: TR "%{v}", EN "{v}%"). */
export function fmtPct(v, t, key) {
  if (!isNum(v)) return MISSING
  const rounded = Math.round(v * 10) / 10 || 0
  return t(key, { v: `${rounded > 0 ? "+" : ""}${formatNumber(rounded, 1)}` })
}

/** Seri rengi: palet belirteci. Ekran `token`ı, PNG göstergesi `cssVar`ı okur. */
export const seriesLine = (i) => ({ token: `var(--series-${i + 1})`, cssVar: `--series-${i + 1}` })

/** Ortalama çizgisi paletin bir serisi değil, nötr gridir: serilerle karışmaz. */
export const averageLine = { token: "var(--muted-foreground)", cssVar: "--muted-foreground" }
