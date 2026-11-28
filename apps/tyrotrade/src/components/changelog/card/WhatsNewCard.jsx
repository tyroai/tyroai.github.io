import { useNavigate } from "react-router-dom"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import { useLocale } from "@/hooks/useLocale"
import { useWhatsNewCardStyle } from "@/hooks/useWhatsNewCardStyle"
import { useWhatsNewFeed } from "@/hooks/useWhatsNewFeed"
import {
  DEFAULT_WHATS_NEW_CARD_STYLE,
  WHATS_NEW_CARD_HEIGHT_PX,
  WHATS_NEW_MINI_HEIGHT_PX,
} from "@/lib/whatsNewCardStyle"
import { CardSkeleton, EmptyCard } from "./shared"
import { useCardPager } from "./pager"
import { SpeakingLightCard } from "./SpeakingLightCard"
import { SpeakingGravityCard } from "./SpeakingGravityCard"
import { PalantirCard } from "./PalantirCard"
import { WhatsNewMiniCard } from "./MiniCard"

/**
 * Sidebar'daki YENİLİKLER KARTI — görünüm seçici + veri.
 *
 * Görünümü Profilim → Tercihler'den kişi seçer (`useWhatsNewCardStyle`);
 * veri üçünde de aynı (`useWhatsNewFeed`): en yeni 3 görünür kayıt,
 * okunmamış sayısı, sayfalayıcı. Görünüm bileşenleri YALNIZ çizer — veri
 * okumaz, gezinmez, depoya yazmaz; hepsi buradan prop olarak gider.
 *
 * ⚠️ **KART = RESİM + BAŞLIK** (2026-09-11, istek üzerine). Hepsi aynı
 * iskeleti çizer: header görseli → tür + tarih → başlık → sayfalayıcı +
 * "Tümünü gör". Gövde metni HİÇBİRİNDE yok — özet pencerede ve sayfada.
 * Boylar farklı (`WHATS_NEW_CARD_HEIGHT_PX`): Ses ailesi 268, Palantir 273 —
 * sidebar'da bir miktar kayarlar ve bu kullanıcının seçimi.
 *
 * ⚠️ **KART OKUNDU İŞARETİ YAZMAZ.** Kartta sayfalamak "okudum" demek
 * değil; okundu işaretini pencere (kapatınca) ve sayfa (açılınca) yazıyor.
 * Kart üçüncü bir yazar olsaydı rozet, kullanıcı kartın noktasına dokunur
 * dokunmaz sönerdi ve "neyi okudum" belirsizleşirdi.
 *
 * `default` ihraç: `SidebarWhatsNew` `lazy()` ile alıyor.
 */
const VARIANTS = {
  speakinglight: SpeakingLightCard,
  speakinggravity: SpeakingGravityCard,
  palantir: PalantirCard,
}

/** İskelet yüksekliği görünüme göre — tek kaynak `WHATS_NEW_CARD_HEIGHT_PX`
 *  (`SidebarWhatsNew` da aynı tabloyu okur; ikisi ayrışsa katalog inince
 *  sidebar zıplardı). */
const SKELETON_PX = WHATS_NEW_CARD_HEIGHT_PX


export default function WhatsNewCard({
  active = false,
  styleId,
  preview = false,
  mini = false,
  onMinimize,
  onRestore,
}) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const chosen = useWhatsNewCardStyle()
  const id = styleId ?? chosen
  const feed = useWhatsNewFeed(3)
  const pager = useCardPager(feed.entries.length)

  if (!feed.loaded) {
    return <CardSkeleton heightPx={mini ? WHATS_NEW_MINI_HEIGHT_PX : (SKELETON_PX[id] ?? 226)} />
  }
  if (feed.entries.length === 0) return <EmptyCard icon={SparklesIcon} />

  /* ⚠️ MİNİ, GÖRÜNÜM SEÇİMİNİ OKUMAZ (`id` kullanılmaz) ve sayfalayıcısı
     yoktur: telefonda gösterdiği şey EN YENİ kayıt, gerisini sayaç söylüyor.
     Gerekçe `MiniCard.jsx`te. Veri yolu aynı kalsın diye buradan çiziliyor —
     ikinci bir `useWhatsNewFeed` çağrısı aynı listeyi iki kez okurdu. */
  if (mini) {
    return (
      <WhatsNewMiniCard
        t={t}
        locale={locale}
        entry={feed.entries[0]}
        unread={feed.unread}
        active={active}
        onGo={(to) => navigate(to)}
        onRestore={onRestore}
        /* ⚠️ MİNİNİN RENGİ SEÇİLEN GÖRÜNÜMDEN GELİR (2026-09-13, istek
           üzerine). Yalnız Ses · Çekim ayrı bir reçete istiyor; kalan ikisi
           (Ses · Açık ve Palantir) tema tokenlarından kurulu, yani açık
           reçete orada zaten doğru cevap. Üçüncü bir reçete açmak karşılığı
           olmayan bir görünüm icat etmek olurdu. */
        variant={id === "speakinggravity" ? "gravity" : ""}
      />
    )
  }

  /* ⚠️ Yedek VARSAYILANDIR, elle yazılmış bir görünüm DEĞİL. Bir dönem
     `?? DropCard` yazıyordu; Lansman listeden düşünce o satır var olmayan
     bir bileşeni işaret eder ve kart HİÇ çizilmezdi. Tek doğruluk kaynağı
     `DEFAULT_WHATS_NEW_CARD_STYLE` — `VALID` süzgeci zaten tanınmayan bir
     tercihi oraya düşürüyor, bu satır da onunla aynı şeyi söylüyor. */
  const Variant = VARIANTS[id] ?? VARIANTS[DEFAULT_WHATS_NEW_CARD_STYLE]
  const entry = feed.entries[pager.index]
  return (
    <Variant
      t={t}
      locale={locale}
      entries={feed.entries}
      entry={entry}
      index={pager.index}
      isUnread={feed.unreadIds.includes(entry.id)}
      unreadIds={feed.unreadIds}
      unread={feed.unread}
      active={active}
      preview={preview}
      onSelect={pager.setIndex}
      onNext={pager.next}
      onOpenAll={() => navigate("/whats-new")}
      onGo={(to) => navigate(to)}
      /* ⚠️ YALNIZ SES AİLESİ OKUR. Lansman ile AI Hub bu prop'u hiç
         tanımıyor ve tanımamalı: küçült düğmesi onların kompozisyonunda
         karşılığı olmayan bir yüzey olurdu (ikisinde duraklat düğmesi de
         yok). Bayrak yine de her görünümde geçerli — gerekçe
         `whatsNewCardStyle.js`te. */
      onMinimize={onMinimize}
    />
  )
}
