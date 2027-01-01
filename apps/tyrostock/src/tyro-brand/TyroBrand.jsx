import { useId } from "react"
import { OrbGlyph } from "./TyroOrbGlyph"
import { TYR, WORDMARK } from "./tyroWordmark"
import { PRODUCT_COLOR, PRODUCT_COLORS } from "./productColors"
import { STROKE, WORD_GAP, productPath } from "./productWord"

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

/** Yalnız küre (kare). */
export function TyroOrbMark({ size = 28, className = "" }) {
  const id = `tb-${useId().replace(/:/g, "")}`
  const pad = 4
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
  const tone = onDark ? `color-mix(in srgb, ${base} 45%, #ffffff)` : base
  const word = product ? productPath(product, orb.cx + orb.r + WORD_GAP + STROKE / 2) : null
  const right = word ? word.right + STROKE / 2 + 4 : WORDMARK.right
  const width = right - box.x
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${width} ${box.h}`}
      height={height}
      width={(height * width) / box.h}
      // Satır içi: g, j ve p'nin kuyruğu harf kutusunun altına iner, Tailwind'siz uygulamalarda da kesilmesin
      style={{ display: "block", flexShrink: 0, overflow: "visible" }}
      className={className}
      role="img"
      aria-label={product ? `tyro ${product}` : "tyro"}
      data-tyro-word={product ?? "tyro"}
    >
      <path d={TYR} fill={ink} />
      {/* Koyu zeminde kürenin kenarı: temayı bilen taraf `--tyro-ring: inline` verir */}
      <circle cx={orb.cx} cy={orb.cy} r={orb.r + 1.5} fill="none" stroke="#fff" strokeOpacity="0.62" strokeWidth="6" style={{ display: "var(--tyro-ring, none)" }} />
      <OrbGlyph cx={orb.cx} cy={orb.cy} r={orb.r} id={id} variant="obsidyen" />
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
