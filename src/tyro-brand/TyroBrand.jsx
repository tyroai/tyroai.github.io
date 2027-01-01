import { useId } from "react"
import { OrbGlyph } from "./TyroOrbGlyph"
import { TYR, WORDMARK } from "./tyroWordmark"
import { PRODUCT_COLOR, PRODUCT_COLOR_DARK, PRODUCT_COLORS, PRODUCT_COLORS_DARK } from "./productColors"
import { STROKE, WORD_GAP, productPath } from "./productWord"
import { ORB_DARK, RING, RING_PAD } from "./orbTone"

/**
 * Demo alt uygulamalarının ortak markası: ana uygulamanın "tyr + küre" yazı logosu (aynı çizim,
 * obsidyen küre) ve yanında ürün adı ("forecast", "stock"…) aynı harf iskeletinde, ince çizgiyle ve
 * uygulamanın tema renginde.
 * Uygulamaların kendi logo bileşenleri bunu çizer (her uygulamanın overlay'inde `TyroLogo`).
 */
const { box, orb } = WORDMARK
// Kenar çubuğundaki uygulama adı her uygulamada aynı boyda (ana uygulamanın kenar çubuğu da bu boyu kullanır).
// Çağıranın verdiği yükseklik yalnız `fixed={false}` kullanımlarda geçerli.
export const BRAND_HEIGHT = 18
export { PRODUCT_COLOR, PRODUCT_COLORS }

/**
 * Koyu temada küre zeminden ayrılsın diye kenarına ince bir halka, ürün adına açılmış ton. Her tyro uygulaması
 * temayı ya `.dark` sınıfıyla ya da `data-ty-theme="dark"` ile söyler; kural markayla birlikte gezer.
 */
const CSS = `:is(.dark,[data-ty-theme="dark"]) :is([data-tyro-word],[data-tyro-orb]){--tyro-ring:inline;--tyro-tone:var(--tyro-tone-dark);${Object.entries(ORB_DARK).map(([k, v]) => `${k}:${v}`).join(";")}}`
if (typeof document !== "undefined") {
  const el = document.getElementById("tyro-marka") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "tyro-marka" }))
  el.textContent = CSS
}
const Ring = () => <circle cx={orb.cx} cy={orb.cy} r={orb.r + RING.grow} fill="none" stroke="#fff" strokeOpacity={RING.opacity} strokeWidth={RING.width} style={{ display: "var(--tyro-ring, none)" }} />

/** Yalnız küre (kare). */
export function TyroOrbMark({ size = 28, className = "" }) {
  const id = `tb-${useId().replace(/:/g, "")}`
  const pad = 7
  return (
    <svg
      viewBox={`${orb.cx - orb.r - pad} ${orb.cy - orb.r - pad} ${2 * (orb.r + pad)} ${2 * (orb.r + pad)}`}
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
      data-tyro-orb=""
    >
      <OrbGlyph cx={orb.cx} cy={orb.cy} r={orb.r} id={id} variant="obsidyen" />
      <Ring />
    </svg>
  )
}

/** "tyro" yazı logosu; `product` verilirse aynı çizimde ürün adı. `height` harf kutusunun yüksekliği. */
export function TyroBrandWord({ height: asked = 20, product, onDark = false, color, className = "", fixed = true }) {
  // `fixed`: uygulama adı logosu her yerde aynı boy; geçiş ekranı ve uygulama menüsü kendi boyunu verir.
  const height = product && fixed ? BRAND_HEIGHT : asked
  const id = `tb-${useId().replace(/:/g, "")}`
  const ink = onDark ? "#ffffff" : "currentColor"
  const base = color ?? PRODUCT_COLORS[product] ?? PRODUCT_COLOR
  // Rengi çağıran vermediyse ton temayla birlikte değişir (bkz. yukarıdaki kural)
  const own = !color && !onDark
  const tone = onDark ? `color-mix(in srgb, ${base} 45%, #ffffff)` : own ? `var(--tyro-tone, ${base})` : base
  const word = product ? productPath(product, orb.cx + orb.r + WORD_GAP + STROKE / 2) : null
  const right = word ? word.right + STROKE / 2 + 4 : WORDMARK.right + RING_PAD
  const width = right - box.x
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${width} ${box.h}`}
      height={height}
      width={(height * width) / box.h}
      // Satır içi: g, j ve p'nin kuyruğu harf kutusunun altına iner, Tailwind'siz uygulamalarda da kesilmesin
      style={{ display: "block", flexShrink: 0, overflow: "visible", ...(own ? { "--tyro-tone-dark": PRODUCT_COLORS_DARK[product] ?? PRODUCT_COLOR_DARK } : null) }}
      className={className}
      role="img"
      aria-label={product ? `tyro ${product}` : "tyro"}
      data-tyro-word={product ?? "tyro"}
    >
      <path d={TYR} fill={ink} />
      <OrbGlyph cx={orb.cx} cy={orb.cy} r={orb.r} id={id} variant="obsidyen" />
      <Ring />
      {word ? (
        <g
          fill="none"
          stroke={tone}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {word.segs.map((s, i) => (
            <path key={i} d={s.d} transform={`translate(${s.x} 0)`} />
          ))}
        </g>
      ) : null}
    </svg>
  )
}
