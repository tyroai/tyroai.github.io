/**
 * Sade Anasayfa (Profil › Görünüm, isteğe bağlı, varsayılan kapalı): iş saati dışında (hafta sonu,
 * 19:00–07:00) Kadran Anasayfa'sı yalnız selamı ve TYRO brifingini gösterir; "Tamamını göster"
 * o oturum için bütün panoyu açar. Tercih bu tarayıcıda, açılma oturumda tutulur.
 */
export const CALM_HOME_KEY = "tyro-calm-home-v1"
const REVEAL_KEY = "tyro-calm-home-reveal"

/** İş saati dışı: hafta sonu ya da 19:00–07:00. */
export function isOffHours(at: Date): boolean {
  const day = at.getDay()
  if (day === 0 || day === 6) return true
  const h = at.getHours()
  return h < 7 || h >= 19
}

export function calmHomeOn(): boolean {
  try {
    return localStorage.getItem(CALM_HOME_KEY) === "1"
  } catch {
    return false
  }
}

export function setCalmHome(on: boolean): void {
  try {
    if (on) localStorage.setItem(CALM_HOME_KEY, "1")
    else localStorage.removeItem(CALM_HOME_KEY)
  } catch {
    // Depo kapalıysa tercih kalıcı olmaz.
  }
}

/** Bu oturumda "Tamamını göster"e basıldı mı. */
export function calmRevealed(): boolean {
  try {
    return sessionStorage.getItem(REVEAL_KEY) === "1"
  } catch {
    return false
  }
}

export function revealCalm(): void {
  try {
    sessionStorage.setItem(REVEAL_KEY, "1")
  } catch {
    // Oturum deposu yoksa açılma yalnız bu sayfada geçerli.
  }
}

/** Sade görünüm şimdi gösterilsin mi. */
export function calmNow(at: Date = new Date()): boolean {
  return calmHomeOn() && isOffHours(at) && !calmRevealed()
}
