import { useId, useMemo } from "react"
import { usePalette } from "@/hooks/usePalette"
import { useTheme } from "@/hooks/useTheme"
import { useLogoOrb } from "@/lib/logoOrb"
import { wordStops } from "@/lib/wordColor"
import { cn } from "@/lib/utils"
import { STROKE, WORD_GAP, productPath } from "@/tyro-brand/productWord"
import { ORB_DARK, RING, RING_PAD } from "@/tyro-brand/orbTone"
import { PRODUCT_COLOR_DARK, PRODUCT_COLORS, PRODUCT_COLORS_DARK } from "@/tyro-brand/productColors"
import { OrbGlyph } from "./TyroOrbGlyph"
import { TYR, WORDMARK } from "./tyroWordmark"

// Kaynağın bölüm ekleri → demodaki ürün adı ("i" kaynağın kendi harfi: demoda ek yok).
const SECTION = { i: "", RM: "project", Tibot: "ticket", Ticket: "ticket" }

/**
 * Yeni "tyro" yazı logosu: "tyr" harfleri + "o" yerinde küre (demo/overlay; kaynaktaki eski
 * `BrandText`in yerine geçer, imzası aynı). Kutu eski logonun kutusuyla aynı oranda, yani çağrı
 * yerlerindeki boy sınıfları (`h-5`, `h-7`…) aynı harf boyunu verir; "y"nin kuyruğu kutunun altına
 * taşar, satır yüksekliğini büyütmez. suffix: bölüm eki ("RM", "Ticket"); adı `SECTION`dan, kürenin
 * sağına ürünün kendi renginde yazılır.
 * Harf rengi Profil › Görünüm'deki seçim (`wordColor`), her zaman DÜZ renk (degrade palette orta
 * durak); seçim yoksa metin rengi (açıkta mürekkep, koyuda beyaz). Kürenin görünümü ayrı bir seçim (`useLogoOrb`: renkli ya da obsidyen).
 * `anchor={false}`: sayfadaki süs kopyası (vitrin); uygulama geçişi kürenin yuvasını ararken bunu logo sanmasın.
 */
export function BrandText({ className, suffix = "i", anchor = true }) {
  const { wordColor } = usePalette()
  const { theme } = useTheme()
  const orbStyle = useLogoOrb()
  const uid = `tyro-word-${useId().replace(/:/g, "")}`
  const stops = useMemo(() => wordStops(wordColor, theme === "dark"), [wordColor, theme])
  const { box, right, orb } = WORDMARK
  // Bölüm adı logonun harf iskeletinde, ince çizgiyle ve ürünün renginde (alt uygulamalarla aynı).
  const name = SECTION[suffix] ?? String(suffix ?? "").toLowerCase()
  const tone = PRODUCT_COLORS[name] ?? "var(--brand-logo-2, #7c5cff)"
  const extra = name ? productPath(name, orb.cx + orb.r + WORD_GAP + STROKE / 2) : null
  const width = (extra ? extra.right + STROKE / 2 + 4 : right + RING_PAD) - box.x
  // Yazı HER ZAMAN düz renk: degrade palet seçilse de orta durağı alınır (logo yazısı geçişli olmaz).
  const fill = !stops ? undefined : stops[Math.floor(stops.length / 2)]
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${width} ${box.h}`}
      role="img"
      aria-label={name ? `tyro ${name}` : "tyro"}
      className={cn("h-7 w-auto shrink-0 overflow-visible", className)}
      style={{ aspectRatio: `${width} / ${box.h}`, ...(theme === "dark" ? ORB_DARK : null) }}
      data-tyro-word={anchor ? name || "tyro" : undefined}
    >
      <path d={TYR} className={fill ? undefined : "fill-foreground"} fill={fill} />
      <OrbGlyph cx={orb.cx} cy={orb.cy} r={orb.r} id={uid} variant={orbStyle} />
      {/* Koyu zeminde kürenin kenarı: yoksa "o" harfi kayboluyor (alt uygulamaların logosundaki halkayla aynı) */}
      {theme === "dark" && (
        <circle cx={orb.cx} cy={orb.cy} r={orb.r + RING.grow} fill="none" stroke="#fff" strokeOpacity={RING.opacity} strokeWidth={RING.width} />
      )}
      {extra ? (
        <g
          fill="none"
          stroke={theme === "dark" ? (PRODUCT_COLORS_DARK[name] ?? PRODUCT_COLOR_DARK) : tone}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {extra.segs.map((seg, i) => (
            <path key={i} d={seg.d} transform={`translate(${seg.x} 0)`} />
          ))}
        </g>
      ) : null}
    </svg>
  )
}
