import { useEffect, useState } from "react"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { readSeenId, subscribeSeenId } from "@/lib/changelogSeen"
import { entriesSince, latestEntryId, visibleEntries } from "@/data/changelog"
import { loadNews } from "@/lib/newsStore"

/**
 * Okunmamış yenilik SAYISI.
 *
 * ⚠️ Sayaç, PENCEREYİ AÇAN kayıtlarla sınırlı değildir. Pencere yalnız
 * `notify` işaretli kayıtta açılıyor (bkz. WhatsNewDialog); sayaç ise
 * okunmamış HER kaydı sayar — küçük düzeltmelerin de bir yerden görünmesi
 * gerekiyor, yoksa liste sayfası kimsenin bakmadığı bir arşiv olurdu.
 *
 * ⚠️ **KAYITLAR DATAVERSE'TEN** (`loadNews`, `tyro_News`; bir dönem pakette ve giriş yapmadan
 * indirilebiliyordu). Sayaç okuma bitince belirir — bir bildirim rozetinin ödeyebileceği
 * en ucuz bedel; okunamazsa hiç çizilmez.
 *
 * ⚠️ Kendi dosyasında, `NavUser`ın içinde DEĞİL: 2026-09-10'da Yenilikler
 * kullanıcı menüsünden sidebar'a taşındı ve sayacı iki bileşen okuyabilir
 * hâle geldi. Kancayı bileşen dosyasında bırakmak fast refresh'i de
 * bozardı.
 */
export function useUnreadChangelog() {
  const access = useAccess()
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    let cancelled = false
    let all = null
    const compute = () => {
      if (cancelled) return
      const seen = readSeenId()
      // İlk ziyaret: işaret HENÜZ kurulmadı (onu `WhatsNewDialog` kuruyor)
      // ama yakalanacak bir geçmiş de yok.
      if (!seen || !all) {
        setUnread(0)
        return
      }
      const visible = visibleEntries(all, {
        isAdmin: access.isAdmin,
        canOpen: (r) => canOpenRoute(access, r),
      })
      setUnread(seen === latestEntryId(visible) ? 0 : entriesSince(seen, visible).length)
    }
    // İşaret hiç yoksa kataloğu indirmeye bile gerek yok; kurulunca
    // (`subscribeSeenId`) yine buradan geçer ve o zaman indirir.
    const load = () => {
      if (all) return compute()
      loadNews()
        .then((entries) => {
          all = entries
          compute()
        })
        .catch(() => {
          // Katalog inmediyse rozet çizilmez. Bir "yenilik var" göstergesinin
          // arızasını kullanıcıya duyurmak, hiç istemediği bir konuda uyarı
          // olurdu.
        })
    }
    if (readSeenId()) load()
    // ⚠️ AYNI SEKMEDE TAZELENİR (2026-09-10): `/whats-new`i açmak okundu
    // sayılıyor ama sidebar rota değişiminde yeniden mount olmuyor — rozet,
    // sayfa yenilenene kadar yanıyordu. `writeSeenId` artık olay yayınlıyor.
    const unsubscribe = subscribeSeenId(load)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [access])
  return unread
}
