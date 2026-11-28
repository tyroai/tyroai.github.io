import { Suspense, lazy } from "react"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import { useSidebar } from "@/components/ui/sidebar"
import { NavSecondary } from "./NavSecondary"
import { CardSkeleton } from "@/components/changelog/card/shared"
import { useWhatsNewCardStyle, useWhatsNewMinimized } from "@/hooks/useWhatsNewCardStyle"
import {
  canMinimizeWhatsNewCard,
  WHATS_NEW_CARD_HEIGHT_PX,
  WHATS_NEW_MINI_HEIGHT_PX,
  writeWhatsNewMinimized,
} from "@/lib/whatsNewCardStyle"

/**
 * Sidebar'ın alt şeridi: YENİLİKLER KARTI (2026-09-10, istek üzerine).
 *
 * Kullanıcının sözü: "sidebar'daki what's new'in kartla gösterilmesini
 * istiyorum, buton ve ikonla değil; kişi oradan asıl sayfaya gidebilecek
 * ya da son yenilikleri karttan görecek — premium bir tasarım."
 *
 * ⚠️ **DÖRT YÜZEY.** Dar ray → SATIR (3rem'de kart sığmaz, orada ikon +
 * köşe noktası), telefon → **MİNİ KART**, masaüstünde KÜÇÜLTÜLMÜŞSE yine
 * mini kart (ama BÜYÜT düğmesiyle), gerisi → kartın kendisi.
 *
 * ⚠️ **TELEFON DA AYNI YOLU KULLANIR, YALNIZ VARSAYILANI TERS** (2026-09-13,
 * istek üzerine: *"mobilde bu yaptığımız yeni mini kartı uyarla, mobilde
 * varsayılan minimize açılsın, kullanıcı isterse büyütebilir"*). Aynı gün
 * sabah telefon bayrağa HİÇ bakmıyordu; artık kendi anahtarını okuyor ve o
 * anahtarın varsayılanı KÜÇÜLTÜLMÜŞ. İki yüzeyin kararı bağımsız — gerekçe
 * `whatsNewCardStyle.js`te.
 *
 * ⚠️ **TELEFONDA BÜYÜT DÜĞMESİ YALNIZ GERİ DÖNÜLEBİLİYORSA ÇİZİLİR.**
 * Küçült düğmesi yalnız `WHATS_NEW_MINIMIZABLE_STYLES`teki görünümlerde
 * çizilir; listede OLMAYAN bir görünümde büyüten kişi bir daha KÜÇÜLTEMEZDİ
 * ve telefonda varsayılan küçültülmüş olduğu için bu tek yönlü bir kapı
 * olurdu. ⚠️ **BUGÜN O DURUM YOK**: Lansman ve AI Hub 2026-09-15'te
 * silindi, kalan ÜÇ görünümün ÜÇÜ DE listede. Kural yine de duruyor —
 * küçültülemeyen bir görünüm eklenirse kapı kendiliğinden doğru davranır.
 * ⚠️ Masaüstünde büyütme KOŞULSUZ: orada varsayılan TAM kart, yani mini
 * hâle ancak kişi kendi eliyle geçmiştir ve çıkış kapısı her zaman açık
 * kalmalı (görünüm değiştirip küçültülmüş kalan kişi dahil).
 *
 * ⚠️ **TELEFON BİR TUR SATIRA İNDİRİLDİ VE GERİ ALINDI** (2026-09-12).
 * İstek "çok yer kaplıyor, mobile uygun olsun"du; satır bunu çözüyordu ama
 * fazlasını da götürdü — sahada: *"ben MİNİ versiyonunu yap dedim, tamamen
 * yok et demedim."* Bugünkü hâl ikisinin ortası: kart duruyor, yatay bir
 * şeride iniyor (ölçüldü: 265 → ~68px). Kompozisyon `MiniCard.jsx`te ve
 * bilinçli olarak görünüm seçiminden BAĞIMSIZ.
 *
 * ⚠️ **KART TEMBEL.** Sidebar giriş paketinde; üç görünüm + katalog kancası
 * buraya statik gelseydi hepsi ilk yüke binerdi. İskelet kartın yerini
 * tutar, dolduğunda sidebar zıplamaz.
 *
 * ⚠️ **BİR ZAMANLAR BOŞLUK ÖLÇÜLÜYORDU** (`ResizeObserver` + `room` →
 * `compact`): kartlar gövde metni taşıdığı sürece 260-370px'ti ve sidebar
 * listesi uzun olan kullanıcıda kesiliyordu. 2026-09-11'de kartlar
 * RESİM + BAŞLIK'a indi (istek üzerine), ~210px'e düştü ve ölçüm
 * gereksizleşti — kaldırıldı. (Kalan kartlar 268-273px; alçak pencerede
 * sidebar kayar ve bu bilinçli — bkz. CLAUDE.md.) Kartlar yeniden uzarsa o mekanizma git
 * geçmişinde duruyor; kural şuydu: yer PENCERENİN değil LİSTENİN boyuna
 * bağlı, o yüzden `[@media(max-height:…)]` yanlış sorudur.
 *
 * ⚠️ **ÜÇ GRUP KURALI KIRILMADI**: burası footer'ın ikincil şeridi, grup
 * sayılmıyor — Yenilikler düğmesinin 2026-09-10'dan beri durduğu yer.
 */
const WhatsNewCard = lazy(() => import("@/components/changelog/card/WhatsNewCard"))

export function SidebarWhatsNew({ activeId, onSelect, unread }) {
  const { state, isMobile } = useSidebar()
  /* ÜÇ YÜZEY, ÜÇ BOY: dar ray → satır, telefon → MİNİ kart, gerisi → kart.
     Telefon bir tur satıra indirilmişti ve sahada geri alındı ("mini
     versiyonunu yap dedim, tamamen yok et demedim"). */
  const collapsed = state === "collapsed" && !isMobile
  const styleId = useWhatsNewCardStyle()
  const surface = isMobile ? "mobile" : "desktop"
  const minimized = useWhatsNewMinimized(surface)
  const canMinimize = canMinimizeWhatsNewCard(styleId)

  if (collapsed) {
    return (
      <NavSecondary
        items={[{ id: "whats-new", labelKey: "whatsNew.title", icon: SparklesIcon, ready: true, badge: unread }]}
        activeId={activeId}
        onSelect={onSelect}
      />
    )
  }

  if (minimized) {
    return (
      <div className="px-2 pb-1">
        <Suspense fallback={<CardSkeleton heightPx={WHATS_NEW_MINI_HEIGHT_PX} />}>
          <WhatsNewCard
            active={activeId === "whats-new"}
            styleId={styleId}
            mini
            onRestore={
              !isMobile || canMinimize ? () => writeWhatsNewMinimized(surface, false) : undefined
            }
          />
        </Suspense>
      </div>
    )
  }

  return (
    <div className="px-2 pb-1">
      {/* İskelet SEÇİLİ görünümün boyunda (Ses ailesi 268, Palantir 273):
          tek bir sabit, kart inince sidebar'ı zıplatırdı. */}
      <Suspense fallback={<CardSkeleton heightPx={WHATS_NEW_CARD_HEIGHT_PX[styleId] ?? 208} />}>
        <WhatsNewCard
          active={activeId === "whats-new"}
          styleId={styleId}
          onMinimize={() => writeWhatsNewMinimized(surface, true)}
        />
      </Suspense>
    </div>
  )
}
