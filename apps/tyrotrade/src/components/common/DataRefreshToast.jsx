import { lazy, Suspense, useState } from "react"
import { motion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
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
 * The data-refresh toast. One component for every refresh in the app.
 *
 * Deliberately the only DARK surface in the UI, in light mode as well as dark.
 * Every other toast is a light card in brand colours, and stacking one more of
 * those is how a notification becomes wallpaper — the previous version was
 * hard to spot precisely because it matched everything around it. A raised
 * near-black slab reads instantly against a light page and still belongs on a
 * dark one.
 *
 * Palette-aware without being brand-coloured: the accent is `--badge`, the
 * same token the header counts use, which every palette defines as its light
 * tone. So it shifts with the theme but never becomes the chrome it has to
 * stand out from.
 *
 * Motion carries the state — a looping spinner while work is in flight, a
 * shimmer travelling the progress bar — because "is this still going?" is the
 * question a refresh toast exists to answer.
 */

/**
 * Orb TEMBEL yüklenir ve boşluğu eski çember doldurur.
 *
 * Bu toast uygulama genelinde kullanılıyor, yani bileşeni doğrudan import
 * etmek orbu GİRİŞ paketine sokuyordu: ölçüldü, ilk yük 458 → 471 KB gz,
 * bütçenin %96'sı. Oysa orb yalnızca veri güncellenirken, saniyeler boyunca
 * görünüyor. Yer tutucu olarak eski SVG çemberi kalıyor — indirme birkaç yüz
 * milisaniye sürse bile kullanıcı boş bir kutuya bakmıyor, dönen bir şey
 * görüyor ve orb geldiğinde yerini alıyor.
 */
const ThinkingOrb = lazy(() =>
  import("thinking-orbs").then((m) => ({ default: m.ThinkingOrb })),
)

/**
 * BAŞARI ROZETİ UYGULAMANIN KENDİ MASKOTU (2026-09-17, istek üzerine:
 * *"orb maskotta başarılı ifadesini kullanalım"* → *"16 nolu thumbs up
 * ifadesini kullan"*). Durum `thumbs-up` — maskotun durum tablosundaki 16.
 * satır, açıklaması birebir *"Aksiyon başarıyla tamamlandı"*, yüzü `happy`,
 * gövde animasyonu `celebrate`. Uydurulmuş bir ifade değil.
 *
 * ⚠️ Bir tur `success` ("Tamamlandı") kullanıldı ve aynı gün değiştirildi:
 * ikisi de `happy` + `celebrate` taşıyor, ayrım BAŞ PARMAK jesti — yani
 * ekranda gerçekten görünen fark o el. Bu toast bir ONAY bildirimi, jest
 * onu tek bakışta söylüyor.
 *
 * ⚠️ **AYNI TEMBEL SINIRDAN GEÇER** (`mascot/MascotOrb`): çizici 21 KB ve bu
 * toast uygulama genelinde kullanılıyor — doğrudan import etmek onu GİRİŞ
 * paketine sokardı. `ThinkingOrb` bir kez tam olarak bu yüzden
 * tembelleştirilmişti (ölçüldü: 458 → 471 KB gz). Parça `BrandOrb` ile
 * ORTAK, yani maskot küresini seçmiş kullanıcıda zaten inmiş oluyor.
 *
 * ⚠️ **HATA ROZETİ MASKOT DEĞİL, ÜNLEM KALIR.** Hata toast'ı F&O'nun kendi
 * cümlesini ve "Tekrar dene" düğmesini taşıyor; oraya üzgün bir karakter
 * koymak uyarı sinyalini yumuşatırdı. Maskot yalnız BAŞARIDA çizilir.
 *
 * ⚠️ **PALET `data-palette`TEN OKUNUR, `usePalette()` İLE DEĞİL.** Toast
 * sonner'ın kendi ağacında çiziliyor ve sağlayıcının altında olduğu garanti
 * değil; bir hook orada patlarsa bildirim hiç görünmez. Öznitelik zaten
 * paletin TEK yazıldığı yer (`PaletteProvider`).
 */
const MascotOrb = lazy(() => import("@/components/brand/mascot/MascotOrb"))

/**
 * Belirsiz süreli gösterge: noktalı düşünme orbu.
 *
 * Belirsiz olması BİLİNÇLİ. Altındaki çubuk kaç kümenin bittiğini sayabiliyor
 * ama ne kadar süreceğini söyleyemez ve yavaş adımlar küçük olanlar değil.
 * Orb da tam olarak bunu söyler: iş sürüyor, bitişi hakkında bir iddia yok.
 *
 * `role="progressbar"` var, `aria-valuenow` YOK — ARIA'da "meşgul, miktar
 * bilinmiyor"un karşılığı bu. Belirli ilerleme çubuğu ayrıca aria-hidden,
 * çünkü sayıları zaten başlığın yanındaki "3/12" metninde okunuyor.
 *
 * `theme="dark"` SABİT: bu toast uygulamanın temasından bağımsız olarak koyu
 * bir cam yüzey (yukarıdaki `bg-[oklch(0.19…)]`). Orbun `auto` modu sayfanın
 * `.dark` sınıfına bakar ve açık temada koyu mürekkep çizerdi — koyu zeminde
 * görünmezdi.
 *
 * Boyut 64: paket iki AYRI tasarım gönderiyor (20 satır içi, 64 gösterge
 * ölçeği) ve bunlar birbirinin büyütülmüşü değil. 20'de hareket okunmuyordu,
 * o yüzden rozet 72px'e çıkarıldı ve 64 kullanılıyor.
 */
function Spinner({ label }) {
  return (
    <span role="progressbar" aria-label={label} className="grid place-items-center">
      <Suspense fallback={<ArcSpinner />}>
        <ThinkingOrb state="solving" size={64} speed={1.15} theme="dark" aria-hidden="true" />
      </Suspense>
    </span>
  )
}

// Rozet 72px: içine 64px'lik orb giriyor. 40px'te orbun hareketleri
// (bantların çeyrek dönüp yerine oturması) ayırt edilemiyordu — paketin 20
// ölçüsü satır içi bir işaret, gösterge değil. Başarı/hata ikonları da aynı
// kutuda büyütüldü ki durum değişince toast zıplamasın.
function Glyph({ state, label }) {
  return (
    // Geometri ORTAK (`toastSurface.js`) — "Yeni sürüm hazır" kartı da aynı
    // rozeti çiziyor ve iki bildirim aynı köşede üst üste çıkabiliyor.
    // Paylaşılmayan tek şey RENK: o duruma ait.
    <div className={TOAST_GLYPH_WRAP}>
      {/* Accent glow — sells the elevation without adding a border. */}
      <span
        aria-hidden="true"
        className={cn(
          TOAST_GLYPH_GLOW,
          state === "error" ? "bg-destructive/25" : "bg-[var(--badge)]/20",
        )}
      />
      <span
        className={cn(
          TOAST_GLYPH_BOX,
          state === "error" ? "text-destructive" : "text-[var(--badge)]",
        )}
      >
        {state === "loading" ? (
          <Spinner label={label} />
        ) : state === "success" ? (
          // ⚠️ Maskotun kutusu `size / 0.777` (görünen küre ÇAP olarak
          // geçiliyor — `TyroMascot`un kuralı), yani 52 → 67px ve 72px'lik
          // rozetin içinde payıyla duruyor. `followPointer` KAPALI: toast
          // saniyelerle ölçülen bir yüzey, her fare hareketinde hesap
          // yaptırmanın karşılığı yok. `decorative`: başlık zaten "E-posta
          // gönderildi" diyor, maskotun Türkçe `<title>`ı aynı şeyi ikinci
          // kez okuturdu.
          <Suspense fallback={<ArcSpinner />}>
            <MascotOrb
              decorative
              paletteId={
                typeof document === "undefined"
                  ? undefined
                  : document.documentElement.dataset.palette
              }
              state="thumbs-up"
              size={52}
              followPointer={false}
              decorative
            />
          </Suspense>
        ) : (
          <motion.span
            key={state}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            className="grid place-items-center"
          >
            <HugeiconsIcon icon={Alert02Icon} className="size-8" strokeWidth={2} />
          </motion.span>
        )}
      </span>
    </div>
  )
}

/**
 * Hatayı TEK DOKUNUŞLA panoya alır (2026-10-16, istek üzerine). Kopyalanan
 * şey ekrandaki cümle değil yöneticiye gidecek RAPOR: ne oldu · ne yapmalı ·
 * kullanıcı · ortam · entity/tablo · zaman · ham mesaj — ekran görüntüsünde
 * entity adı okunmuyor ve yapıştırılamıyor.
 *
 * ⚠️ Panoya yazma izni yoksa (eski Safari, güvensiz köken) gizli bir
 * `textarea` + `execCommand` denenir; o da düşerse düğme "kopyalandı"
 * DEMEZ — yalan bir onay, kullanıcıya boş bir pano yapıştırtırdı.
 */
async function writeClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* aşağıdaki yedeğe düş */
  }
  try {
    const ta = document.createElement("textarea")
    ta.value = text
    ta.setAttribute("readonly", "")
    ta.style.position = "fixed"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand("copy")
    ta.remove()
    return ok
  } catch {
    return false
  }
}

function CopyErrorButton({ text, label, copiedLabel }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      aria-label={copied ? copiedLabel : label}
      onClick={async () => {
        if (await writeClipboard(text)) {
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        }
      }}
      className={cn(TOAST_BUTTON_GHOST, "gap-1.5 px-3")}
    >
      <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} className="size-3.5" strokeWidth={2} />
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  )
}

export function DataRefreshToast({
  state = "loading",
  title,
  detail = "",
  current = 0,
  total = 0,
  fraction,
  action,
  explain,
  copy,
}) {
  // Dolgu verilmişse o (biten iş + süren adımın payı), yoksa adım/toplam.
  const ratio = fraction != null ? fraction : total > 0 ? current / total : 0
  const pct = Math.min(100, Math.max(0, Math.round(ratio * 100)))
  const showBar = state === "loading" && total > 0
  // Hata ANLAŞILDIYSA (yetki türü belli) manşet iki cümledir — ne oldu, ne
  // yapmalı — ve ham F&O/Dataverse metni "Teknik ayrıntı"nın altına iner.
  // Anlaşılmadıysa eskisi gibi ham metin görünür: bilmediğimiz bir hataya
  // uydurma bir açıklama yazmaktansa olduğu gibi göstermek doğru.
  const explained = state === "error" && explain?.headline

  return (
    <div className={TOAST_SURFACE}>
      <Glyph state={state} label={title} />

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-[0.9375rem] font-semibold tracking-tight text-white">{title}</p>
          {showBar && (
            <span className="shrink-0 text-[0.78125rem] font-semibold tabular-nums text-white/45">
              {current}
              <span className="text-white/25">/{total}</span>
            </span>
          )}
        </div>

        {explained && (
          <div className="mt-1 space-y-1">
            <p className="text-[0.8125rem] font-medium leading-snug text-white/90 [overflow-wrap:anywhere]">
              {explain.headline}
            </p>
            {explain.action && (
              <p className="text-[0.78125rem] leading-snug text-white/65 [overflow-wrap:anywhere]">
                {explain.action}
              </p>
            )}
          </div>
        )}

        {/* Ham metin, açıklama varken KAPALI bir ayrıntıdır: yönetici için
            tek teşhis kaynağı, kullanıcı için gürültü. Silinmez — açılır ve
            kopyalanan rapor onu aynen taşır. */}
        {explained && detail && (
          <details className="mt-1.5">
            <summary className="cursor-pointer list-none text-[0.71875rem] font-medium text-white/45 transition-colors hover:text-white/75 [&::-webkit-details-marker]:hidden">
              <span className="inline-block transition-transform [details[open]>summary_&]:rotate-90">›</span>{" "}
              {explain.detailsLabel}
            </summary>
            <p className="mt-1 text-[0.71875rem] leading-relaxed text-destructive/90 [overflow-wrap:anywhere] select-text">
              {detail}
            </p>
          </details>
        )}

        {detail && !explained && (
          <p
            className={cn(
              "mt-1 text-[0.78125rem]",
              state === "error"
                // Hata metni KIRPILMAZ. Tek satıra sıkıştırmak, mesajın
                // kendisini yok ediyordu: "400 — You do not have permission
                // to execute ETGTRYProject…" cümlenin tam da ayırt edici
                // yerinde kesiliyor ve kullanıcıya hangi entity'nin
                // reddedildiğini söylemiyordu. Bu satırın tek işi o cümleyi
                // iletmek; kırpılırsa toast'ın hata hâli boşuna çiziliyor.
                //
                // `anywhere`: F&O mesajları boşluksuz uzun tanımlayıcılar
                // taşıyor ve normal sözcük kırma onları 470px'lik kutunun
                // dışına taşırıyor.
                //
                // `select-text`: hata BT'ye iletilecek bir metin, seçilip
                // kopyalanabilmeli.
                ? "text-destructive/90 [overflow-wrap:anywhere] select-text"
                // ⚠️ **BAŞARI METNİ DE KIRPILMAZ** (2026-09-17, sahada:
                // *"metinleri güzelce gösterelim, çıkmıyor tam hepsi"*).
                // `truncate` tek satıra sıkıştırıyordu ve kesilen yer tam
                // da bilginin durduğu yerdi: "…omer.gumus@tyrotech.example;
                // a copy is in your Se…". Bu satırın tek işi ne olduğunu
                // söylemek; kırpılırsa toast boşuna çiziliyor — hata
                // dalında bir kez öğrenilen kuralın aynısı.
                // `anywhere`: uzun bir e-posta adresi boşluksuz ve normal
                // sözcük kırma onu 470px'lik kutunun dışına taşırıyor.
                : "text-white/60 [overflow-wrap:anywhere]",
            )}
          >
            {detail}
          </p>
        )}

        {/* Hata eylemi ("Tekrar dene"): hatayı bildirip kullanıcıyı çaresiz
            bırakmamak için. Yalnızca hata durumunda çizilir — başarı
            toast'ının eyleme ihtiyacı yok. */}
        {state === "error" && (action || copy) && (
          <div className="mt-2.5 flex items-center gap-2">
            {action && (
              <button type="button" onClick={action.onClick} className={TOAST_BUTTON_GHOST}>
                {action.label}
              </button>
            )}
            {copy && <CopyErrorButton {...copy} />}
          </div>
        )}

        {showBar && (
          <div
            aria-hidden="true"
            className="relative mt-3 h-[0.3125rem] overflow-hidden rounded-full bg-white/10"
          >
            <motion.div
              className="relative h-full rounded-full bg-[var(--badge)]"
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Shimmer travelling the filled length: says "working" during
                  the long steps, where the bar itself sits still. */}
              <motion.span
                aria-hidden="true"
                className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent"
                animate={{ x: ["-100%", "300%"] }}
                transition={{ duration: 1.4, ease: "easeInOut", repeat: Infinity }}
              />
            </motion.div>
          </div>
        )}
      </div>
    </div>
  )
}
