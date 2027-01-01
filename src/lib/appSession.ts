/**
 * Oturum kaydının ilk paketteki küçük girişi. Asıl iş `sessionTracker`ta, giriş sonrası tembel
 * iner (ilk JS bütçesi). Hiç fırlatmaz; geliştirmede (`api/tyro` yok) çalışmaz.
 * Belge: docs/features/oturum-kaydi.md.
 */

type Tracker = typeof import("@/lib/sessionTracker")

let tracker: Tracker | null = null
let loading: Promise<Tracker | null> | null = null
let pendingPage: string | null = null

const enabled = () => !(import.meta.env.DEV && !import.meta.env.VITEST)

/** Sayfa anahtarı: yol + yalnız `tab` (görevlideki `cleanPage` ile aynı kural). */
export function pageKey(pathname: string, search: string): string {
  const tab = new URLSearchParams(search).get("tab")
  return tab ? `${pathname}?tab=${tab}` : pathname
}

/** Giriş sonrası kabuk açılınca bir kez; sonraki çağrılar yalnız sayfayı bildirir. */
export function trackAppPage(pathname: string, search: string): void {
  if (!enabled()) return
  const page = pageKey(pathname, search)
  if (tracker) {
    tracker.trackPage(page)
    return
  }
  pendingPage = page
  loading ??= import("@/lib/sessionTracker").then(
    (m) => {
      tracker = m
      m.startTracking(pendingPage ?? page)
      return m
    },
    () => null,
  )
}

/** Çıkıştan hemen önce (yönlendirme başlamadan): oturum "çıkış yaptı" diye kapanır. */
export function endAppSession(): void {
  try {
    tracker?.endTracking("logout")
  } catch {
    // kayıt çıkışı hiçbir koşulda durdurmaz
  }
}
