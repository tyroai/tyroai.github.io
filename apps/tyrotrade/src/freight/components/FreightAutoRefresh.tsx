import * as React from "react"
import { useIsAuthenticated } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { listCacheSnapshots } from "@/freight/lib/storage/entityCache"
import { useLocale } from "@/hooks/useLocale"
import { AUTO_REFRESH_FLAG_KEY, CORE_SETS, MIRROR_FRESH_MS, runMirrorRefresh } from "@/freight/lib/mirrorRefresh"

/**
 * Pulls the freight data down in the background after sign-in.
 *
 * Without this the mirror is only ever filled by the Refresh button on Data
 * Management, so Vessel Ops and E.M Overview open empty until someone walks
 * over to an admin page and presses a button — a fine contract for the person
 * who maintains the data, an absurd one for an executive who just wants to
 * read the period.
 *
 * Three guards, in order:
 *  - once per tab (sessionStorage), marked BEFORE the request so React's
 *    double-mount in dev can't fire it twice;
 *  - skipped while the mirror is still fresh, so reopening the app or a
 *    second tab doesn't re-pull every entity set for nothing;
 *  - never in a signed-out or MSAL-less session, where the token request
 *    would fail anyway.
 *
 * A failure is reported with a "Tekrar dene" action and the per-tab flag is
 * cleared (both live in mirrorRefresh.ts), so a hiccup no longer silences the
 * auto-refresh for the whole tab; partial caches stay put and are still
 * worth something.
 */
const FLAG_KEY = AUTO_REFRESH_FLAG_KEY

function alreadyRanThisTab(): boolean {
  try {
    return sessionStorage.getItem(FLAG_KEY) === "1"
  } catch {
    // Unreadable storage means we can't guarantee "once" — skip rather than
    // risk refetching everything on every render.
    return true
  }
}

function markRan(): void {
  try {
    sessionStorage.setItem(FLAG_KEY, "1")
  } catch {
    /* see above */
  }
}

/**
 * Ayna taze mi?
 *
 * Soru "herhangi bir kutu yakın zamanda yazıldı mı?" DEĞİLDİR — öyle sorulduğu
 * sürece cevap neredeyse hep "evet"ti: proje tıklaması (fatura/alım/tahmini
 * gider kutuları), bütçe okuması ve düzenleme kaydı da kendi kutularını
 * damgalıyor. Bir projeye tıklayan kullanıcı, saatlerdir yenilenmemiş bir
 * aynayı bir saatliğine taze ilan ediyor ve ertesi sekmenin otomatik
 * yenilemesini susturuyordu.
 *
 * Doğru soru: çekirdek kümelerin HEPSİ yakın zamanda mı yenilendi? En ESKİ
 * damgaya bakılır; biri hiç yoksa taze değildir.
 */
function mirrorIsFresh(): boolean {
  const stamps = new Map(listCacheSnapshots().map((s) => [s.entitySet, s.fetchedAt]))
  let oldest = Infinity
  for (const set of CORE_SETS) {
    const at = stamps.get(set)
    if (!at) return false
    const parsed = Date.parse(at)
    if (!Number.isFinite(parsed)) return false
    oldest = Math.min(oldest, parsed)
  }
  return Date.now() - oldest < MIRROR_FRESH_MS
}

export function FreightAutoRefresh() {
  const isAuthenticated = useIsAuthenticated()
  const { t } = useLocale()

  React.useEffect(() => {
    if (!isMsalConfigured || !isAuthenticated) return
    if (alreadyRanThisTab()) return
    if (mirrorIsFresh()) {
      markRan()
      return
    }
    markRan()

    // Koşucu ortak (mirrorRefresh.ts): şerit düğmesi ve "Tekrar dene" ile
    // aynı yol. Başarısızlıkta bayrağı koşucu geri siler — sonraki sekme
    // otomatik turu yeniden dener.
    void runMirrorRefresh(t)
  }, [isAuthenticated, t])

  return null
}
