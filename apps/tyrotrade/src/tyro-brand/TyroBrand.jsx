import { useId } from "react"
import { OrbGlyph } from "./TyroOrbGlyph"
import { TYR, WORDMARK } from "./tyroWordmark"
import { STROKE, productPath } from "./productWord"

/**
 * Demo alt uygulamalarının ortak markası: ana uygulamanın "tyr + küre" yazı logosu (aynı çizim,
 * obsidyen küre) ve yanında ürün adı ("forecast", "stock"…) AYNI harf çiziminde, yalnız rengi farklı.
 * Uygulamaların kendi logo bileşenleri bunu çizer (her uygulamanın overlay'inde `TyroLogo`).
 */
const { box, orb } = WORDMARK
const WORD_GAP = 58 // küre ile ürün adı arası (orta çizgiye kadar)
// Ürün adlı logo her uygulamada aynı boyda: ana uygulamanın giriş ekranındaki "tyro" logosu kadar
// (kenar çubuğundaki "tyro", `h-6` = 24 px). Çağıranın verdiği yükseklik yalnız ürün adı olmayan küçük kullanımlarda geçerli.
export const BRAND_HEIGHT = 24
export const PRODUCT_COLOR = "#7c5cff"
// Her uygulamanın KENDİ logo rengi (kaynak logolarından): ürün adı o renkte, "tyro" ve küre ortak.
export const PRODUCT_COLORS = {
  forecast: "#f07a23",
  stock: "#0d6e4f",
  project: "#6d5aa8",
  sign: "#6c74b5",
  trade: "#00b4d8",
}
export const PRODUCT_COLOR_DARK = "#b9a6ff"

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
  const word = product ? productPath(product, orb.cx + orb.r + WORD_GAP + STROKE / 2) : null
  const right = word ? word.right + STROKE / 2 + 4 : WORDMARK.right
  const width = right - box.x
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${width} ${box.h}`}
      height={height}
      width={(height * width) / box.h}
      className={`block shrink-0 overflow-visible ${className}`}
      role="img"
      aria-label={product ? `tyro ${product}` : "tyro"}
    >
      <path d={TYR} fill={ink} />
      <OrbGlyph cx={orb.cx} cy={orb.cy} r={orb.r} id={id} variant="obsidyen" />
      {word ? (
        <g
          fill="none"
          stroke={color ?? PRODUCT_COLORS[product] ?? (onDark ? PRODUCT_COLOR_DARK : PRODUCT_COLOR)}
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
