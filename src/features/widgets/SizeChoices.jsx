import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { SIZES } from "./sizes"
import "./lookMenu.css"

// 2×2 ızgarada dolu hücreler: Küçük bir hücre, Orta üst sıra, Büyük dördü (iPad widget boyları).
const FILLED = { s: [0], m: [0, 1], l: [0, 1, 2, 3] }
const CELLS = [
  [1, 1],
  [9, 1],
  [1, 9],
  [9, 9],
]

/** Kartın boyunu çizen küçük simge (araç şeridi ve menü). */
export function SizeGlyph({ size, className }) {
  // Kadran'ın boyları: üç sütun (¾ dolu) ya da tam satır.
  if (size === "k3" || size === "k4")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
        <rect x="1" y="1" width="14" height="14" rx="1.6" fill="currentColor" opacity="0.22" />
        <rect
          x="1"
          y="1"
          width={size === "k4" ? 14 : 10}
          height="14"
          rx="1.6"
          fill="currentColor"
        />
      </svg>
    )
  const on = FILLED[size] ?? FILLED.s
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      {CELLS.map(([x, y], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width="6"
          height="6"
          rx="1.6"
          fill="currentColor"
          opacity={on.includes(i) ? 1 : 0.22}
        />
      ))}
      {size !== "s" && (
        <rect x="1" y="1" width="14" height={size === "l" ? 14 : 6} rx="1.6" fill="currentColor" />
      )}
    </svg>
  )
}

// Seçim menüyü kapatmaz: kart arkada hemen yeni boyuna geçer, başka boy da denenebilir.
const keepOpen = (e) => e.preventDefault()

/**
 * Kart tutamağındaki (•••) boy seçimi — macOS'un widget menüsü gibi: Küçük · Orta · Büyük yan yana
 * önizleme karoları (görünüm seçimiyle aynı dil, `lookMenu.css`). Yalnız boy seçimi olan panoda
 * (Kadran) ve çok sütunlu ızgarada.
 */
export function SizeChoices({ size, onSize, options = SIZES }) {
  const { t } = useLocale()
  return (
    <>
      <DropdownMenuLabel>{t("widgets.size.title")}</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={size}
        onValueChange={(value) => value !== size && onSize(value)}
        className="lk-looks"
      >
        {options.map((value) => (
          <DropdownMenuRadioItem key={value} value={value} onSelect={keepOpen} className="lk-look">
            <span aria-hidden="true" className={cn("lk-look-prev lk-size-prev")}>
              <SizeGlyph size={value} />
            </span>
            <span className="lk-look-name">{t(`widgets.size.${value}`)}</span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  )
}
