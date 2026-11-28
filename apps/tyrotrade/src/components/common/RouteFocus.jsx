import { useEffect, useRef } from "react"
import { useLocation } from "react-router-dom"
import { useLocale } from "@/hooks/useLocale"

/**
 * Rota değişiminde ODAK ve DUYURU. Kendi çizmez (ekran okuyucu dışında).
 *
 * ─── NEDEN GEREKLİ ───────────────────────────────────────────────────────
 *
 * Bir SPA'da sayfa değişince tarayıcı hiçbir şey yapmaz: odak tıklanan
 * bağlantıda kalır, ekran okuyucu da hiçbir şey duyurmaz. Sonuç iki ayrı
 * kayıp:
 *
 * 1. KLAVYE: sidebar'dan Sabit Giderler'e geçen kullanıcının bir sonraki
 *    Tab'ı yeni sayfanın başına değil, sidebar'ın kaldığı yere gidiyordu —
 *    yani her sayfa geçişinden sonra menünün geri kalanını yeniden geçmek
 *    zorunda.
 * 2. EKRAN OKUYUCU: sayfa sessizce değişiyordu. Kullanıcı tıkladı, hiçbir
 *    şey duymadı; içeriğin değişip değişmediğini ancak gezinerek anlıyor.
 *
 * ─── ÇÖZÜM VE İKİ İNCELİK ────────────────────────────────────────────────
 *
 * ⚠️ ODAK `<main>`E VERİLİR, İÇİNDEKİ İLK ÖĞEYE DEĞİL. İlk odaklanabilir
 * öğeye atlamak (bir düğme, bir sekme) kullanıcıyı sayfanın ORTASINA
 * bırakır ve üstündeki başlığı hiç duymaz. `tabIndex={-1}` taşıyan kabuk,
 * odağı alır ama Tab sırasına GİRMEZ — yani fare kullanan için hiçbir şey
 * değişmez.
 *
 * ⚠️ İLK YÜKLEMEDE ÇALIŞMAZ. Uygulama açılırken odağı zorla taşımak,
 * kullanıcının kendi başlattığı bir gezinme olmadığı hâlde imleci
 * kaçırmaktır; üstelik giriş akışı odağı kendi yönetiyor. Yalnızca GERÇEK
 * bir rota değişiminde devreye girer.
 *
 * Duyuru ayrı bir `aria-live="polite"` bölgesinden gider: `<main>`e odak
 * vermek her ekran okuyucuda başlığı okutmuyor, kısa bir metin ise her
 * yerde okunuyor. `polite` bilinçli — sayfa geçişi kullanıcının o an
 * yazdığı şeyi bölmeyi hak etmiyor.
 */
export function RouteFocus({ targetRef, label }) {
  const { pathname } = useLocation()
  const { t } = useLocale()
  const first = useRef(true)
  const announceRef = useRef(null)

  // Sayfa kimliği yolun ilk parçası: /vessels/PRJ… içinde sefer değişince odak <main>'e atılmaz.
  const page = pathname.split("/")[1] ?? ""
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    targetRef.current?.focus({ preventScroll: true })
    if (announceRef.current) {
      // Metni her seferinde YENİDEN yazmak şart: aynı dize tekrar
      // atandığında canlı bölge hiçbir şey duyurmaz.
      announceRef.current.textContent = ""
      announceRef.current.textContent = t("a11y.routeChanged").replace("{page}", label || pathname)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnız sayfa değişince
  }, [page, targetRef, label, t])

  return <span ref={announceRef} aria-live="polite" aria-atomic="true" className="sr-only" />
}
