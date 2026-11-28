/**
 * tyroEnergy Overview'un görünümü: kişinin Profil › Görünüm'de seçtiği yerleşim.
 * İki görünüm aynı veriyi çizer (`useEmOverview`); değişen yalnız düzendir.
 *
 * Varsayılan depoya YAZILMAZ: "seçmedim" ile "seçtim" ayrı kalır, varsayılan değişirse yalnız hiç
 * seçmemiş tarayıcı etkilenir. Durum React'in dışında durur (`useEnergyOverviewStyle`).
 */
const STORAGE_KEY = "tyrotrade-nonagro-overview-style-v1"
const EVENT = "tyrotrade:energy-overview-style"

export const ENERGY_OVERVIEW_STYLES = ["widget", "sharp"]
export const DEFAULT_ENERGY_OVERVIEW_STYLE = "widget"

const VALID = new Set(ENERGY_OVERVIEW_STYLES)

export function readEnergyOverviewStyle() {
  if (typeof window === "undefined") return DEFAULT_ENERGY_OVERVIEW_STYLE
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw && VALID.has(raw) ? raw : DEFAULT_ENERGY_OVERVIEW_STYLE
  } catch {
    return DEFAULT_ENERGY_OVERVIEW_STYLE
  }
}

export function writeEnergyOverviewStyle(id) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, VALID.has(id) ? id : DEFAULT_ENERGY_OVERVIEW_STYLE)
  } catch {
    // Depolama kapalı: seçim bu oturumda görünür, yenilemede varsayılana döner.
  }
  // Aynı sekmedeki tüketici `storage` olayını görmez; uygulama içi olay şart.
  window.dispatchEvent(new Event(EVENT))
}

export function subscribeEnergyOverviewStyle(callback) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
