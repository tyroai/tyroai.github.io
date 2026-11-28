import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { hasPendingAsk } from "@/lib/chatBus"
import { claimStartupModal, releaseStartupModal } from "@/lib/startupModal"
import {
  entriesSince,
  isReturningBrowser,
  KIND_ORDER,
  latestEntryId,
  readSeenId,
  visibleEntries,
  writeSeenId,
} from "./entryText"
import { WhatsNewSheet } from "./WhatsNewSheet"
import { useNews } from "@/lib/newsStore"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  YENİLİKLER PENCERESİ — girişte bir kez, yalnız kesmeye değer kayıtta
 * ═══════════════════════════════════════════════════════════════════════
 *
 * ⚠️ **PENCEREYİ AÇAN ŞEY `notify`, YENİ KAYIT DEĞİL.** Her deploy pencere
 * açsaydı kullanıcı pencereyi refleksle kapatmaya başlar ve büyük yenilik
 * de o refleksle kaçardı. İşaretsiz kayıtlar sessizce birikir; avatardaki
 * nokta ve `/whats-new` sayfası onları taşır.
 *
 * ⚠️ **İKİ FARKLI "İLK ZİYARET" VAR.** Gerçekten yeni kullanıcının
 * yakalayacağı bir geçmiş yok — işaret sessizce kurulur. Uygulamayı zaten
 * kullanan biri ise özelliğin yayına girdiği gün İŞARETSİZDİR ve sessiz
 * kalmak, kimsenin sayfanın varlığını öğrenmemesi demekti: orada pencere
 * BİR KEZ açılır (`catchup`). Ayrımı `isReturningBrowser` yapıyor.
 *
 * ⚠️ **PARK EDİLMİŞ SORU VARSA AÇILMAZ.** Kullanıcı bir hücreden "TYRO'ya
 * sor" ile geldiyse belirli bir iş yapmaya gelmiştir. Soru TÜKETİLMEZ,
 * yalnız varlığına bakılır (`hasPendingAsk`).
 *
 * ⚠️ **KAPATMAK = OKUNDU.** Tek düğme "Devam"; çarpı yok. Pencereden her
 * çıkış aynı anlama gelir: kapatmanın iki anlamı olsaydı (okudum / sonra
 * bakarım) kullanıcı hangisini yaptığını bilemezdi.
 *
 * ⚠️ **TAVAN VE SAYI BİRBİRİNİ YALANLAMAZ.** En çok 5 kayıt çizilir; aşan
 * varsa sayısı her zaman görünen alt düğmede yazar. Tavan kalkmaz: üç ay
 * sonra dönen birine 40 kartlık pencere kaydırtmak özeti arşive çevirirdi.
 */
const MAX_IN_DIALOG = 5

export function WhatsNewDialog() {
  const navigate = useNavigate()
  const access = useAccess()
  // ⚠️ TEK STATE, iki alan. `entries` ve `mode` ayrı state olduğunda efekt
  // ikisini birden yazıyor, `react-hooks/set-state-in-effect` iki ihlal
  // sayıyor ve ikincisini de susturmak kuralı iki kez susturmak olurdu
  // (o commit CI'da lint kapısından döndü). İkisi zaten aynı kararın parçası.
  const [shown, setShown] = useState(null)

  // Kayıtlar Dataverse'ten gelir; okunana kadar (ya da okunamazsa) liste boştur ve karar
  // verilmez — işaret yazılmaz, pencere açılmaz.
  const news = useNews()
  const visible = useMemo(
    () => visibleEntries(news.entries, { isAdmin: access.isAdmin, canOpen: (r) => canOpenRoute(access, r), surface: "dialog" }),
    [access, news.entries],
  )

  useEffect(() => {
    const latest = latestEntryId(visible)
    if (!latest) return
    const seen = readSeenId()
    if (!seen) {
      if (isReturningBrowser() && visible.some((e) => e.notify)) {
        // ⚠️ Park edilmiş soru BURADA da keser ve işaret KURULMAZ:
        // kurulsaydı o kullanıcı yayın penceresini bir daha hiç göremezdi.
        if (hasPendingAsk()) return
        // ⚠️ SLOT TALEBİ İŞARETLEMENİN HEMEN ÖNÜNDE. Kaybedersek HİÇBİR ŞEY
        // yazmadan döneriz: `writeSeenId` aşağıda ve sırayı kaybetmiş bir
        // pencerenin işaret yazması, kullanıcının hiç görmediği yenilikleri
        // geri dönüşsüz okundu yapardı.
        if (!claimStartupModal("whats-new")) return
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setShown({ mode: "catchup", items: visible })
      }
      writeSeenId(latest)
      return
    }
    if (seen === latest) return
    const fresh = entriesSince(seen, visible)
    // ⚠️ İŞARET LİSTEDE YOKSA ONAR. Kayıt silinmiş ya da kimliği
    // değiştirilmişse işaret öksüz kalıyor ve o tarayıcıda nokta bir daha
    // hiç yanmıyordu — tek bir yazım hatasının özelliği sessizce öldürmesi.
    if (!fresh.length) {
      if (!visible.some((e) => e.id === seen)) writeSeenId(latest)
      return
    }
    if (!fresh.some((e) => e.notify)) return
    if (hasPendingAsk()) return
    // ⚠️ Aynı kural: slotu alamazsak `writeSeenId`e HİÇ gelmeyiz.
    if (!claimStartupModal("whats-new")) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShown({ mode: "new", items: fresh })
    // Sekme başına bir kez: pencere açılır açılmaz okundu sayılır. Sekmeyi
    // yenileyince aynı pencerenin bir daha çıkması "kapattım ama gitmiyor"
    // hissi verirdi.
    writeSeenId(latest)
  }, [visible])

  if (!shown?.items?.length) return null
  // Pencere "son ziyaretinden beri ne oldu" özeti: önce KAZANILAN şey (Yeni → İyileştirme → Düzeltme).
  // Kararlı sıralama: tür içinde yeniden eskiye sıra korunur.
  const items = [...shown.items].sort(
    (a, b) => (KIND_ORDER[a.kind] ?? 99) - (KIND_ORDER[b.kind] ?? 99),
  )
  const close = () => {
    setShown(null)
    // Slotu bırak: uyarı özeti bu pencere açıkken yazılmış olabilir ve uyarı daha öncelikli
    // (bkz. startupModal.js ORDER).
    releaseStartupModal()
  }
  // "Git bak": bir yeniliği ANLATMAK ile GÖSTERMEK arasındaki fark; pencere kapanır, o ekrana düşülür.
  const go = (to) => {
    close()
    navigate(to)
  }
  return <WhatsNewSheet mode={shown.mode} items={items} max={MAX_IN_DIALOG} onClose={close} onGo={go} />
}
