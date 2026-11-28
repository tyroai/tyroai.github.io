import { onSessionClear } from "@/lib/sessionCache"

/**
 * Anlat'ın okuduğu değerleri başka sayfanın formuna taşır (Kadran'ın "TYRO'ya anlat"ı → Self
 * Servis'in talep formu, Takvim'in toplantı ve görev penceresi). Adres yalnız `?new=<tür>` taşır:
 * kişisel veri (tutar, ad, tarih) URL'e ve geçmişe yazılmaz. Bellekte tek kayıt: bir dakikada
 * bayatlar, alındıktan iki saniye sonra düşer; çıkışta da silinir.
 */
const TTL = 60_000
let parked = null

export function parkNarrated(kind, preset) {
  parked = { kind, preset, at: Date.now() }
}

// Alındıktan sonra bu süre içinde aynı tür yine sorulursa aynı değerler: açılış etkisi iki kez
// koşarsa (React StrictMode, yeniden bağlanma) ikincisi formu boş açmasın.
const GRACE = 2_000

/** `kind` için bekleyen değerler; yoksa, bayatsa ya da alınalı `GRACE` geçtiyse null. */
export function takeNarrated(kind) {
  const p = parked
  if (!p || p.kind !== kind) return null
  const now = Date.now()
  if (p.takenAt ? now - p.takenAt > GRACE : now - p.at > TTL) {
    parked = null
    return null
  }
  p.takenAt ??= now
  return p.preset
}

onSessionClear(() => {
  parked = null
}, "narrateHandoff")
