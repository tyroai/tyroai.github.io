import { lazy, Suspense } from "react"
import { cn } from "@/lib/utils"
import { ArcSpinner } from "./ArcSpinner"
import {
  TOAST_BUTTON_GHOST,
  TOAST_GLYPH_BOX,
  TOAST_GLYPH_GLOW,
  TOAST_GLYPH_WRAP,
  TOAST_SURFACE,
} from "./toastSurface"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  "Yeni sürüm hazır" kartı (2026-09-18, istek üzerine)
 * ═══════════════════════════════════════════════════════════════════════
 *
 * *"Güzel bir yeni sürüm hazır kartı yapalım orb maskot ile. Son kullanıcı
 * anlayacak şekilde kartta kısaca açıklayalım neden yenilemesi gerektiğini."*
 *
 * ⚠️ **İKİNCİ BİR BİLDİRİM DİLİ İCAT EDİLMEDİ.** Aynı koyu slab
 * (`TOAST_SURFACE`), aynı 72px'lik rozet geometrisi, aynı ikincil düğme —
 * hepsi `toastSurface.js`ten. Veri yenileme bildirimiyle bu kart aynı köşede
 * üst üste çıkabiliyor; ayrı yüzeyler iki ayrı üründen gelmiş gibi görünürdü.
 *
 * ⚠️ **MASKOTUN DURUMU `waiting` — UYDURULMADI.** Durum tablosunun 12.
 * satırı: *"Onay bekliyor · Hafifçe yana eğilir ve bekler"*, yüz `curious`.
 * Servis çalışanı da tam olarak o anda tarayıcının `waiting` durumunda ve
 * kullanıcının onayını bekliyor — jest ekrandaki gerçeği anlatıyor.
 * `success`/`thumbs-up` kullanılmadı: henüz tamamlanmış bir şey yok, karar
 * kullanıcıda.
 *
 * ⚠️ **AYNI TEMBEL SINIRDAN GEÇER** (`mascot/MascotOrb`). Çizici 21 KB ve bu
 * kart uygulamanın kökünde mount ediliyor — doğrudan import etmek onu GİRİŞ
 * paketine sokardı. Parça `BrandOrb` ve `DataRefreshToast` ile ORTAK.
 * Denetim: `dist/index.html`in peşin listesindeki hiçbir dosyada "Yörüngede"
 * geçmemeli.
 *
 * ⚠️ **PALET `data-palette`TEN OKUNUR, `usePalette()` İLE DEĞİL.** Kart
 * sonner'ın kendi ağacında çiziliyor ve sağlayıcının altında olduğu garanti
 * değil; bir hook orada patlarsa bildirim HİÇ görünmez.
 *
 * ⚠️ **METİN KIRPILMAZ.** Kartın tek işi "neden yenilemelisin" sorusunu
 * cevaplamak; `truncate` o cümleyi tam ortasından keserdi — başarı ve hata
 * bildirimlerinde iki kez öğrenilen kuralın aynısı.
 *
 * ⚠️ **İKİ DÜĞME ŞART, ÇÜNKÜ KART KENDİLİĞİNDEN KAPANMIYOR.** "Sonra"
 * olmasaydı tek çıkış yolu bildirimi görmezden gelmek olurdu ve kalıcı bir
 * kart, bir süre sonra duvar kâğıdına dönüşür. Kapatmak bir KARARDIR:
 * kullanıcı eski sürümde çalışmaya devam eder, bir sonraki açılışta zaten
 * yeni sürüm gelir.
 */
const MascotOrb = lazy(() => import("@/components/brand/mascot/MascotOrb"))

/**
 * ⚠️ **İKİ KART, TEK BİLEŞEN** (2026-09-23): oturum süresi dolduğunda çıkan
 * kart da bunu çiziyor (`SessionWatch`), yalnız maskotun durumu ve metin
 * farklı. İkinci bir kart yazmak, aynı köşede iki farklı boyda kart demekti.
 */
export function UpdateToast({
  title,
  body,
  note,
  actionLabel,
  laterLabel,
  onUpdate,
  onDismiss,
  mascotState = "waiting",
}) {
  return (
    <div className={TOAST_SURFACE}>
      <div className={TOAST_GLYPH_WRAP}>
        <span aria-hidden="true" className={cn(TOAST_GLYPH_GLOW, "bg-[var(--badge)]/20")} />
        <span className={cn(TOAST_GLYPH_BOX, "text-[var(--badge)]")}>
          {/* `decorative`: başlık zaten "Yeni sürüm hazır" diyor; maskotun
              kendi Türkçe <title>'ı aynı şeyi ikinci kez okuturdu ve bu kart
              dört dilde birden çiziliyor. `followPointer` KAPALI — bildirim
              saniyelerle ölçülen bir yüzey. */}
          <Suspense fallback={<ArcSpinner />}>
            <MascotOrb
              paletteId={
                typeof document === "undefined"
                  ? undefined
                  : document.documentElement.dataset.palette
              }
              state={mascotState}
              size={52}
              followPointer={false}
              decorative
            />
          </Suspense>
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[0.9375rem] font-semibold tracking-tight text-white">{title}</p>
        <p className="mt-1 text-[0.78125rem] leading-snug text-white/70">{body}</p>
        {/* Bedeli AYRI bir satırda ve bir kademe sönük: "ne kazanırım"
            ile "ne kaybederim" aynı cümlede olsaydı ikisi de okunmazdı. */}
        <p className="mt-1 text-[0.71875rem] leading-snug text-white/45">{note}</p>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onUpdate}
            className={cn(
              "inline-flex items-center justify-center rounded-full px-3.5",
              "bg-white text-[0.75rem] font-semibold text-[oklch(0.19_0.02_250)]",
              "transition hover:bg-white/90",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
              "[min-height:max(1.75rem,28px)]",
            )}
          >
            {actionLabel}
          </button>
          <button type="button" onClick={onDismiss} className={TOAST_BUTTON_GHOST}>
            {laterLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
