/**
 * Arayüz yoğunluğu (Profil › Görünüm): Rahat (varsayılan) ya da Sıkı. Sıkı, masaüstünde kök yazıyı
 * bir kademe küçültür (`styles/theme.css` › `data-density`): yazı, boşluk ve kontroller birlikte
 * iner, düzen bozulmaz. Dokunmatikte etkisiz: hedefler 44 px kalır. Tercih bu tarayıcıda tutulur.
 */
export type Density = "comfortable" | "compact"

export const DENSITY_KEY = "tyro-density-v1"
/** Yoğunluk değişince yayılan olay: px ile ölçeklenen parçalar (`useUiScale`) yeniden ölçer. */
export const DENSITY_EVENT = "tyro-density"

export function readDensity(): Density {
  try {
    return localStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "comfortable"
  } catch {
    return "comfortable"
  }
}

export function applyDensity(value: Density = readDensity()): void {
  const root = document.documentElement
  if (value === "compact") root.dataset.density = "compact"
  else delete root.dataset.density
}

export function setDensity(value: Density): void {
  try {
    if (value === "compact") localStorage.setItem(DENSITY_KEY, "compact")
    else localStorage.removeItem(DENSITY_KEY)
  } catch {
    // Depo kapalıysa (gizli pencere) tercih yalnız bu oturumda geçerli.
  }
  applyDensity(value)
  window.dispatchEvent(new Event(DENSITY_EVENT))
}
