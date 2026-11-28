import { useId } from "react"
import { EDGE_NOTCH_DESIGN_ATTR } from "@/lib/edgeNotchDesign"
import { NOTCH_BLEED_REM } from "@/lib/edgeNotchGeometry"
import { cn } from "@/lib/utils"
import "./edgeNotch.css"

/**
 * Rayın silüeti (tyro'nun çentiğiyle aynı): 90×420'lik tek yol, `preserveAspectRatio="none"`
 * ile rayın kutusuna + `NOTCH_BLEED_REM` üst/alt taşmaya gerilir. Duvardan dikey teğetle çıkar,
 * iki kübikle sola akıp gövdeye girer; alt yarısı aynanın aynısı.
 */
const SILHOUETTE =
  "M90 0 C90 42 81 49 48 58 C15 67 0 80 0 116 L0 304 C0 340 15 353 48 362 C81 371 90 378 90 420 Z"
const SILHOUETTE_W = 90
const SILHOUETTE_H = 420
/** Silüetin düz gövde şeridi (sol kenar dik): bulanıklık yalnız burada, kırpmasız. */
const BODY_TOP = 116 / SILHOUETTE_H
const BODY_HEIGHT = (304 - 116) / SILHOUETTE_H

/** Aynı yol 0..1 birimine indirgenmiş — cam katmanını kutuyla birlikte gerilen kırpma için. */
const SILHOUETTE_UNIT = SILHOUETTE.replace(
  /-?\d+(\.\d+)?/g,
  (() => {
    let i = 0
    return (n) => {
      const v = Number(n) / (i++ % 2 === 0 ? SILHOUETTE_W : SILHOUETTE_H)
      return String(Math.round(v * 10000) / 10000)
    }
  })(),
)

/**
 * Çentiğin KABUĞU — silüet katmanları + token kapsamı; içerik çocuklar. Ray da Tercihler'deki
 * önizleme de bunu çizer: seçilen şey görülecek şey.
 *
 *   palette     → silüet dolu SVG yol (`--notch-bg`), gölge yolda
 *   glassLight  → gölge (silüetin bulanık kopyası) · cam (`backdrop-filter`, silüete kırpık) ·
 *                 parıltı · 1px kenar çizgisi
 *   glassBrand  → aynı + paletin gradyan tint'i
 *
 * ⚠️ Gölge ayrı katman: kırpılmış elemanda `drop-shadow` kırpmadan önce uygulanır, dışarı çıkmaz.
 * `clipPath` kimliği `useId` — sayfada önizlemeler + ray birden var.
 *
 * ⚠️ **`backdrop-filter`li eleman `clip-path` ile KIRPILMAZ** (sayfa ölçeği tam sayı olmayınca
 * tarayıcı kırpmayı yok sayıp bulanık dikdörtgeni çiziyor). Bulanıklık, silüetin her yerinde içinde
 * kalan düz gövde şeridinde (kırpmasız); cam dolgusu silüet yolunun `fill`i. Marka tint'i ve parıltı
 * (bulanıklıksız) kırpmayı kullanmaya devam eder.
 */
export function NotchShell({ design = "palette", cardVariant, className, children, ...props }) {
  const uid = useId()
  const clipId = `notch-clip-${uid.replace(/:/g, "")}`
  const glass = design !== "palette"
  const layer = { top: `-${NOTCH_BLEED_REM}rem`, height: `calc(100% + ${NOTCH_BLEED_REM * 2}rem)` }
  // Katman yüksekliğinin kesri olarak gövde şeridi (katman = kutu + iki yandan taşma).
  const bodyStrip = {
    top: `calc(-${NOTCH_BLEED_REM}rem + ${BODY_TOP.toFixed(4)} * (100% + ${NOTCH_BLEED_REM * 2}rem))`,
    height: `calc(${BODY_HEIGHT.toFixed(4)} * (100% + ${NOTCH_BLEED_REM * 2}rem))`,
  }
  return (
    <div
      className={cn("notch-skin relative isolate", className)}
      data-design={EDGE_NOTCH_DESIGN_ATTR[design] ?? "palette"}
      data-card={glass ? undefined : cardVariant}
      {...props}
    >
      {glass ? (
        <>
          <svg aria-hidden="true" className="absolute size-0">
            <defs>
              <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                <path d={SILHOUETTE_UNIT} />
              </clipPath>
            </defs>
          </svg>
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${SILHOUETTE_W} ${SILHOUETTE_H}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 -z-10 w-full translate-x-[-0.4375rem] translate-y-[0.625rem] overflow-visible blur-[11px]"
            style={layer}
          >
            <path d={SILHOUETTE} className="fill-[var(--notch-glass-shadow)]" />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -z-10 backdrop-blur-[22px] backdrop-saturate-[1.55]"
            style={bodyStrip}
          />
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${SILHOUETTE_W} ${SILHOUETTE_H}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 -z-10 w-full overflow-visible"
            style={layer}
          >
            <path d={SILHOUETTE} className="fill-[var(--notch-glass-fill)]" />
          </svg>
          {design === "glassBrand" && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 -z-10 bg-[linear-gradient(168deg,var(--notch-tint-1)_0%,var(--notch-tint-2)_52%,var(--notch-tint-3)_100%)]"
              style={{ ...layer, clipPath: `url(#${clipId})` }}
            />
          )}
          <div
            aria-hidden="true"
            className="notch-sheen pointer-events-none absolute inset-x-0 -z-10 mix-blend-screen"
            style={{ ...layer, clipPath: `url(#${clipId})` }}
          />
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${SILHOUETTE_W} ${SILHOUETTE_H}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 -z-10 w-full overflow-visible"
            style={layer}
          >
            <path
              d={SILHOUETTE}
              fill="none"
              stroke="var(--notch-glass-rim-soft)"
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
              className="blur-[1.5px]"
            />
            <path
              d={SILHOUETTE}
              fill="none"
              stroke="var(--notch-glass-rim)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </>
      ) : (
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${SILHOUETTE_W} ${SILHOUETTE_H}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -z-10 w-full [filter:drop-shadow(-9px_10px_16px_rgb(20_25_31/0.14))]"
          style={layer}
        >
          <path d={SILHOUETTE} className="fill-[var(--notch-bg)]" />
        </svg>
      )}
      {children}
    </div>
  )
}
