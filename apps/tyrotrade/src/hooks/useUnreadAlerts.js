import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { ALERTS } from "@/lib/alertsPolicy"
import { ownerHash, readAlertSnapshot } from "@/lib/alertsStore"

/**
 * Header'daki zilin rozet SAYISI.
 *
 * ⚠️ **SAYILAN ŞEY "OKUNMAMIŞ" DEĞİL, "VAR OLAN"** (2026-09-11, istek
 * üzerine: *"notification'ın içinde bildirim varsa bildirim sayısını HEP
 * ikonun üstüne yaz, mail ve takvim butonundaki gibi"*). Eskiden yalnız
 * GÖRÜLMEMİŞ kayıtlar sayılıyordu ve sahada şu görüldü: panel "1 uyarı"
 * diyor, zil boş. Takvim rozeti de o günün TÜM etkinliklerini sayıyor
 * (`todayCount`), yani satırdaki üç rozet artık aynı soruyu cevaplıyor:
 * "burada kaç şey var".
 *
 * ⚠️ **BEDELİ: "Tümünü okundu say" ARTIK ROZETİ SÖNDÜRMEZ.** Bir bütçe
 * aşımı ay boyunca sürüyor ve okunmuş uyarı SİLİNMİYOR, SOLUYOR (bkz.
 * CLAUDE.md); dolayısıyla rozet, aşım geçene kadar yanık kalır. Okundu
 * bilgisi kaybolmuyor — panelin içindeki NOKTA ve mürekkep onu anlatmaya
 * devam ediyor. `unseenItems` bu yüzden hâlâ ihraç ediliyor ve iki yüzey
 * tarafından okunuyor.
 *
 * ⚠️ Bu kanca GİRİŞ PAKETİNDE yaşıyor (menü ilk boyamada çiziliyor), o
 * yüzden `alertsStore` bilinçli olarak KÜÇÜK ve bağımlılıksız: iki
 * `getItem` + `JSON.parse`. Kuralın kendisi (freight veri katmanı) tembel
 * ada, buraya HİÇ import edilmez.
 *
 * ⚠️ Sayaç, pencereyi AÇAN kayıtlarla da sınırlı değildir: pencere en fazla
 * üç tanesini gösteriyor ve gerisinin bir yerden görünmesi gerekiyor.
 */
export function useAlertCount() {
  const { accounts } = useMsal()
  const identity = accounts?.[0]?.username ?? ""
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!ALERTS.enabled) return undefined
    if (isMsalConfigured && !identity) return undefined
    const read = () => setCount(readAlertSnapshot(ownerHash(identity))?.items?.length ?? 0)
    read()
    // Motor arka planda özeti tazeleyebiliyor ve sayfa "okundu" yazıyor;
    // ikisi de aynı sekmede olduğu için `storage` olayı ATEŞLENMEZ (o
    // yalnız BAŞKA sekmeleri haberdar eder). Bu yüzden uygulama içi bir
    // olay kullanılır.
    window.addEventListener("tyrotrade:alerts", read)
    window.addEventListener("storage", read)
    return () => {
      window.removeEventListener("tyrotrade:alerts", read)
      window.removeEventListener("storage", read)
    }
  }, [identity])

  return count
}
