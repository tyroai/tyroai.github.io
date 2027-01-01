import { useMemo } from "react"
import { usePalette } from "@/hooks/usePalette"
import { useTheme } from "@/hooks/useTheme"
import { CATALOG } from "./layout"
import { baseLook, glassTint, lookPalette, paletteKind, paletteTokens } from "./paletteTokens"
import { inkOfColors, useBrandInk } from "./useBrandInk"
import { renkliStops } from "./lib/renkliGradient"
import { getPalette } from "@/data/palettes"
import "./lookTone.css"

export function lookTone(id, look) {
  const base = baseLook(look)
  if (base === "dark") return "dark"
  if (base === "light" || base === "hybrid") return "light"
  if (base === "palette" && !CATALOG[id]?.ownPalette) return "dark"
  return null
}

export function lookMode(look, tone, theme) {
  const base = baseLook(look)
  if (base === "dark" || tone === "dark") return "dark"
  if (base === "light" || tone === "light") return "light"
  return theme === "dark" ? "dark" : "light"
}

function renkliVars(id) {
  const swatch = getPalette(id)?.swatch
  if (!swatch) return null
  return Object.fromEntries(renkliStops(swatch).map((color, i) => [`--renkli-${i}`, color]))
}

let ownLook = null
const loadOwnLook = () =>
  (ownLook ??= import("./ownLook.css").catch(() => {
    ownLook = null
  }))

export function useLookProps(id, look, className) {
  const global = useBrandInk()
  const { palette } = usePalette()
  const { theme } = useTheme()
  const base = baseLook(look)
  const own = lookPalette(look)
  const ownInk = useMemo(() => {
    const light = own ? paletteTokens(own) : null
    return light ? inkOfColors(light["--brand-from"], light["--brand-via"]) : null
  }, [own])
  const { light } = ownInk ?? global
  const tone = lookTone(id, base)
  const mode = lookMode(base, tone, theme)
  const source = own ?? (tone === "light" ? palette : null)
  const tokens = useMemo(
    () => (source ? paletteTokens(source, mode, { ink: base !== "palette" }) : null),
    [source, mode, base],
  )
  const solid = base === "palette" && paletteKind(own ?? palette) === "solid"
  const renkli = base === "palette" && tone === "dark" && !solid ? renkliVars(own ?? palette) : null
  const style = {
    ...tokens,
    ...renkli,
    ...(base === "glass" && own ? { "--look-tint": glassTint(light) } : {}),
  }
  if (own || solid) loadOwnLook()
  const props = {
    "data-widget-look": base,
    "data-widget-palette": own ?? undefined,
    "data-palette-kind": solid ? "solid" : undefined,
    "data-palette": own ?? (tone === "dark" ? palette : undefined),
    className: [className, tone === "dark" ? "dark" : tone === "light" ? "look-light" : ""]
      .filter(Boolean)
      .join(" "),
    style: Object.keys(style).length ? style : undefined,
  }
  return [props, ownInk]
}
