/**
 * ERP'nin gemi planı tarihlerini İSTANBUL GÜNÜ olarak okur ve yazar.
 *
 * ⚠️ BL ve tahliye limanının dört tarihi (DP-ETA · DP-NOR · DP-SD · DP-ED)
 * F&O'da TARİH-SAAT alanıdır ve UTC tutulur: operasyonun İstanbul'da girdiği
 * "21.11 00:00" Dataverse'ten `2026-11-20T21:00:00Z` olarak gelir. Değerin
 * ilk on karakterini kesmek o kayıtları bir GÜN ERKEN gösteriyordu (sahada
 * bildirildi). Ölçüldü (canlı, 501 sefer): 305 seferde en az bir
 * tarih kayıyordu — DP-ETA 280, BL 268, DP-NOR 234, DP-SD 219, DP-ED 206.
 * Yükleme limanının dört tarihi DÜZ TARİH (hep `T00:00:00Z`); çeviri onları
 * değiştirmez.
 *
 * ⚠️ TARAYICININ SAAT DİLİMİ DEĞİL, İSTANBUL: Venezuela'daki bir ekranda
 * yerel güne çevirmek düz tarihleri de bir gün geri atardı. Türkiye kalıcı
 * UTC+3 (yaz saati yok), yani sabit fark yeterli.
 */
const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000

const DAY = /^\d{4}-\d{2}-\d{2}$/

function instant(v: string): number {
  // Bölgesiz bir tarih-saat UTC sayılır; Date.parse onu tarayıcı saatine çekerdi.
  const zoned = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(v) ? v : `${v}Z`
  return Date.parse(zoned)
}

/** `YYYY-MM-DD` (İstanbul günü), okunamazsa `null`. */
export function erpDay(v: unknown): string | null {
  if (!v || typeof v !== "string") return null
  if (DAY.test(v)) return v
  const t = instant(v)
  if (Number.isNaN(t)) return null
  return new Date(t + ISTANBUL_OFFSET_MS).toISOString().slice(0, 10)
}

/** Seçilen İstanbul gününü, kaydın İstanbul'daki SAATİNİ koruyarak UTC'ye
 *  yazar. Saati olmayan (boş ya da düz tarih) kayıtta çıplak gün döner. */
export function withErpDay(raw: unknown, day: string): string | null {
  if (!day) return null
  if (typeof raw !== "string" || raw.length <= 10 || raw[10] !== "T") return day
  const t = instant(raw)
  if (Number.isNaN(t)) return day
  const time = new Date(t + ISTANBUL_OFFSET_MS).toISOString().slice(10)
  const out = Date.parse(`${day}${time}`) - ISTANBUL_OFFSET_MS
  return new Date(out).toISOString().replace(/\.000Z$/, "Z")
}
