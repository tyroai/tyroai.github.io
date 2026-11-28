import { HugeiconsIcon } from "@hugeicons/react"
import { useLocale } from "@/hooks/useLocale"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  YENİLİKLER KARTI — iki görünümün PAYLAŞTIĞI parçalar
 * ═══════════════════════════════════════════════════════════════════════
 *
 * İki görünüm (Lansman · AI Hub) aynı veriyi, aynı sırayla, aynı
 * karusel kuralıyla (resmin iki kenarı şeffaf düğme) gösterir. Farklı olan
 * yalnız KOMPOZİSYON. Bu dosya farklı OLMAMASI gereken her şeyi tek yerde
 * tutar: boş durum, iskelet. (`PagerDots` 2026-09-11 akşamı kalktı — nokta
 * sayfalayıcı hiçbir kartta kalmadı.)
 *
 * ⚠️ **TARİH `11 EYL`** (`formatCardDate`, istek üzerine) — uygulamanın
 * `dd.MM.yyyy` sözleşmesinden kartlara özgü, gerekçesi yazılı sapma
 * (bkz. `pager.js`).
 *
 * ⚠️ **DOKUNMA HEDEFİ TABANI PİKSEL**: alçak pencerede kök yazı 12,8px'e
 * iniyor (bkz. `index.css` yoğunluk bloğu) ve rem'li tabanlar 25px'e
 * düşerdi; kartların düğmeleri `[min-height:max(2rem,28px)]` / `[min-width:28px]`
 * taşır — 16px kökte eski boy, küçülürken 28'de durur.
 */

/**
 * Boş durum — iki görünümün ortak sakin kartı. Kayıt yoksa görünümün
 * sanat alanını, sayfalayıcısını çizmek boş bir vitrin olurdu.
 */
export function EmptyCard({ icon }) {
  const { t } = useLocale()
  return (
    <div className="rounded-2xl border border-sidebar-border bg-card px-4 py-5 text-center">
      <span
        aria-hidden="true"
        className="mx-auto mb-2 grid size-8 place-items-center rounded-xl bg-brand-soft/60 text-brand ring-1 ring-brand/15"
      >
        <HugeiconsIcon icon={icon} className="size-4" strokeWidth={2} />
      </span>
      <p className="text-[0.78125rem] font-semibold text-foreground">{t("whatsNew.card.empty")}</p>
      <p className="mt-0.5 text-[0.6875rem] leading-snug text-foreground/[0.55]">{t("whatsNew.card.emptyBody")}</p>
    </div>
  )
}

/**
 * İskelet — katalog inerken kartın YERİNİ tutar. Yükseklik görünüme göre
 * verilir (`heightPx`) ki dolduğunda sidebar zıplamasın.
 */
export function CardSkeleton({ heightPx }) {
  // rem: kök yazı alçak pencerede 16 → 12,8px'e iniyor ve kart onunla
  // küçülüyor; piksel iskelet o zaman kartın yerini fazla tutar ve katalog
  // inince sidebar zıplardı. `heightPx` 16px kökte ölçülen değerdir.
  return (
    <div
      aria-hidden="true"
      style={{ height: `${heightPx / 16}rem` }}
      className="animate-pulse rounded-2xl border border-sidebar-border bg-card motion-reduce:animate-none"
    />
  )
}
