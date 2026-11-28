/**
 * Trade sayfalarının tasarımı: E.M Bakış, Sefer Takibi ve Sabit Giderler yeni tasarımı (tyroEnergy'de
 * kurulan) ya da eski Trade ekranını çizer. Seçim Profil › Görünüm'de; eski tasarım karşılaştırma
 * için açık kalır. Veri, hesap ve yetki iki tasarımda aynıdır.
 *
 * Varsayılan depoya YAZILMAZ: "seçmedim" ile "seçtim" ayrı kalır. Durum React'in dışında durur
 * (`useTradeDesign`).
 */
const STORAGE_KEY = "tyrotrade-trade-design-v1"
const EVENT = "tyrotrade:trade-design"

export const TRADE_DESIGNS = ["new", "classic"]
export const DEFAULT_TRADE_DESIGN = "new"

const VALID = new Set(TRADE_DESIGNS)

export function readTradeDesign() {
  if (typeof window === "undefined") return DEFAULT_TRADE_DESIGN
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw && VALID.has(raw) ? raw : DEFAULT_TRADE_DESIGN
  } catch {
    return DEFAULT_TRADE_DESIGN
  }
}

export function writeTradeDesign(id) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, VALID.has(id) ? id : DEFAULT_TRADE_DESIGN)
  } catch {
    // Depolama kapalı: seçim yenilemede varsayılana döner.
  }
  // Aynı sekmedeki tüketici `storage` olayını görmez; uygulama içi olay şart.
  window.dispatchEvent(new Event(EVENT))
}

export function subscribeTradeDesign(callback) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
