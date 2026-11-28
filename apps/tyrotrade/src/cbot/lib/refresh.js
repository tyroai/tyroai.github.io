// "Verileri yenile" düğmesinin saf yardımcıları (React bilmez; tests/unit/cbotRefresh.test.js).
import { formatDate } from "@/freight/lib/format"

/** Manifesttaki en yeni alım zamanı (ISO); manifest ya da zaman yoksa null. Aynı biçimli ISO metinler sözlük sırasıyla karşılaşır. */
export function latestFetch(manifest) {
  const times = Object.values(manifest?.sources ?? {})
    .map((source) => source?.fetchedAt)
    .filter(Boolean)
  return times.length ? times.reduce((a, b) => (a > b ? a : b)) : null
}

/**
 * Yenilemenin sonucu: "failed" (bir dosya okunamadı ya da manifest yok), "same" (alım zamanı değişmedi),
 * "fresh" (yeni alım var ya da ekranda daha önce veri yoktu).
 */
export function refreshOutcome({ before, after, failed }) {
  if (failed.length || !after) return "failed"
  return before && after <= before ? "same" : "fresh"
}

/** "01.11.2026 20:12" — gün uygulamanın ortak biçimi, saat tarayıcının dilimi. */
export function formatStamp(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  const time = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(date)
  return `${formatDate(iso)} ${time}`
}
