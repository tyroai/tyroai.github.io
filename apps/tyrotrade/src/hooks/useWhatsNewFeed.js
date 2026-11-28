import { useEffect, useState } from "react"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { readSeenId, subscribeSeenId } from "@/lib/changelogSeen"
import { entriesSince, visibleEntries } from "@/data/changelog"
import { loadNews } from "@/lib/newsStore"

/**
 * Sidebar kartının VERİSİ: en yeni `limit` kayıt + okunmamış sayısı.
 *
 * ⚠️ **KAYITLAR DATAVERSE'TEN** (`loadNews`) — `useUnreadChangelog` ile aynı kaynak. Kart boş
 * başlar (aynı yükseklikte iskelet), okuma bitince dolar.
 *
 * ⚠️ **GÖRÜNÜRLÜK SÜZGECİ SAYFANIN AYNISI** (`visibleEntries`): yetkisi
 * olmayana Sabit Giderler'in yeniliğini kartta göstermek, olmayan bir
 * sayfayı vaat etmek olurdu.
 *
 * ⚠️ **OKUNMAMIŞ = işaretten SONRAKİLER.** İşaret yoksa (ilk ziyaret) 0 —
 * `entriesSince`in kendi kuralı; kart yine de son kayıtları gösterir, yalnız
 * "yeni" demez. Okundu işareti değişince (sayfa açıldı, pencere kapandı)
 * `subscribeSeenId` sayesinde aynı sekmede anında tazelenir.
 */
export function useWhatsNewFeed(limit = 3) {
  const access = useAccess()
  const [state, setState] = useState({ loaded: false, entries: [], unread: 0, unreadIds: [] })

  useEffect(() => {
    let cancelled = false
    let all = null

    const compute = () => {
      if (!all || cancelled) return
      const visible = visibleEntries(all, {
        isAdmin: access.isAdmin,
        canOpen: (r) => canOpenRoute(access, r),
        // Düzeltme kayıtları burada ÇİZİLMEZ — yalnız Yenilikler sayfasında
        // ve yalnız yöneticide (bkz. `visibleEntries`).
        surface: "card",
      })
      const seen = readSeenId()
      const fresh = seen ? entriesSince(seen, visible) : []
      setState({
        loaded: true,
        entries: visible.slice(0, limit),
        unread: fresh.length,
        unreadIds: fresh.map((e) => e.id),
      })
    }

    loadNews()
      .then((entries) => {
        all = entries
        compute()
      })
      .catch(() => {
        // Katalog inmediyse kart boş durumunu çizer; "yenilikler alınamadı"
        // demek, hiç istenmeyen bir konuda uyarı olurdu.
        if (!cancelled) setState((s) => ({ ...s, loaded: true }))
      })

    const unsubscribe = subscribeSeenId(compute)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [access, limit])

  return state
}
