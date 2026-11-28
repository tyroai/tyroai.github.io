import { HugeiconsIcon } from "@hugeicons/react"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import ChartUpIcon from "@hugeicons/core-free-icons/ChartUpIcon"
import Wrench01Icon from "@hugeicons/core-free-icons/Wrench01Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { kindText } from "./entryText"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  KAYIT TÜRÜ — ikon + renk + KELİME
 * ═══════════════════════════════════════════════════════════════════════
 *
 * ⚠️ **KELİME HER ZAMAN YAZILIR.** Renk ve ikon tanımayı hızlandırır ama
 * tek başına anlam taşımaz: renk körü bir okuyucu için de, ikonu ilk kez
 * gören biri için de ayırt edilebilir kalmalı.
 *
 * ⚠️ **YENİ HUE YOK.** Üç ton da uygulamada zaten var:
 *   Yeni         `--brand`     (marka mürekkebi — bir yetenek eklendi)
 *   İyileştirme  `--pl-pos`    (yeşil — var olan bir şey iyileşti)
 *   Düzeltme     `--warning`   (amber — bir kusur giderildi)
 *
 * Düzeltme KIRMIZI değil: kırmızı bu uygulamada "bütçe aşımı / zarar"
 * demek ve bir hatanın DÜZELMİŞ olması kötü haber değil.
 *
 * ⚠️ İkonlar aynı ailenin çizgi ikonları ve üçü de tek kavram anlatıyor:
 * kıvılcım (yeni), yükselen grafik (iyileşme), anahtar (tamir). Dolgulu ya
 * da emoji ikon YOK — sayfanın geri kalanı çizgi ikon kullanıyor.
 *
 * `tone` yalnız rozetin kendi mürekkebi ve zeminini verir; `dot` ise
 * listedeki renkli ikon kutusu için aynı tonu ödünç alır, böylece kart ile
 * rozet aynı rengi söyler.
 */
// ⚠️ İHRAÇ EDİLMEZ. Bir bileşen dosyasından sabit ihraç etmek fast
// refresh'i bozuyor (react-refresh/only-export-components) — tüketiciler
// `KindBadge`/`KindTile` bileşenlerini kullanır, tabloyu değil.
const KIND_STYLE = {
  feature: {
    icon: SparklesIcon,
    tone: "text-brand-ink",
    badge: "bg-brand-soft/70 text-brand",
    tile: "bg-brand-soft/60 text-brand ring-brand/15",
  },
  improvement: {
    icon: ChartUpIcon,
    tone: "text-pl-pos",
    badge: "bg-pl-pos/10 text-pl-pos",
    tile: "bg-pl-pos/10 text-pl-pos ring-pl-pos/15",
  },
  fix: {
    icon: Wrench01Icon,
    tone: "text-warning",
    badge: "bg-warning/15 text-warning",
    tile: "bg-warning/12 text-warning ring-warning/20",
  },
}

export function KindBadge({ kind }) {
  const { t, locale } = useLocale()
  const spec = KIND_STYLE[kind] ?? KIND_STYLE.improvement
  return (
    <span
      lang={locale}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full py-0.5 pl-1.5 pr-2 text-[0.65625rem] font-semibold",
        spec.badge,
      )}
    >
      <HugeiconsIcon icon={spec.icon} className="size-3" strokeWidth={2.2} />
      {t(`whatsNew.kind.${kind}`)}
    </span>
  )
}

/** Sayfa satırının sessiz türü: tonlu ikon + soluk kelime (çip değil — satır başına bir çip gürültü). */
export function KindLabel({ kind }) {
  const { t, locale } = useLocale()
  const spec = KIND_STYLE[kind] ?? KIND_STYLE.improvement
  return (
    <span
      lang={locale}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
    >
      <HugeiconsIcon
        icon={spec.icon}
        aria-hidden="true"
        className={cn("size-3.5", spec.tone)}
        strokeWidth={2}
      />
      {kindText(t, kind, true)}
    </span>
  )
}

/** Kartın solundaki renkli ikon kutusu — rozetle aynı tonu taşır. */
export function KindTile({ kind, className }) {
  const spec = KIND_STYLE[kind] ?? KIND_STYLE.improvement
  return (
    <span
      aria-hidden="true"
      className={cn("grid shrink-0 place-items-center rounded-lg ring-1", spec.tile, className)}
    >
      <HugeiconsIcon icon={spec.icon} className="size-3.5" strokeWidth={2} />
    </span>
  )
}
