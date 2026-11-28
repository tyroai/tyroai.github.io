/**
 * Brand accent for the ported freight pages.
 *
 * Replaces tyrofreight's `useThemeAccent()`, which resolved three hardcoded
 * sidebar themes to literal hex. tyroTrade instead swaps `--brand-*` CSS
 * variables via the `data-palette` attribute across ~14 palettes, so the
 * accent must be expressed as CSS-var EXPRESSIONS, not resolved colors: the
 * browser then repaints on a palette or dark-mode change with zero React work.
 *
 * The returned shape is identical to the source's ThemeAccent, so all ~30
 * `accent.*` call sites in the ported tree needed nothing but an import swap.
 */
import { useEffect, useMemo, useState } from "react"

export interface BrandAccent {
  /** Single-color accent — left stripes, 1px borders, dots. */
  solid: string
  /** 3-stop gradient — avatar / button fills. */
  gradient: string
  /** Semi-transparent ring. */
  ring: string
  /** Stronger ring for hover / keyboard focus. */
  ringStrong: string
  /** Soft tint for selected rows and pills. */
  tint: string
  /** 3 distinct stops for multi-bucket charts (light → mid → deep). */
  stops: [string, string, string]
}

const CSS_VAR_ACCENT: BrandAccent = {
  solid: "var(--brand-text)",
  gradient:
    "linear-gradient(135deg, var(--accent-grad-1) 0%, var(--accent-grad-2) 55%, var(--accent-grad-3) 100%)",
  ring: "color-mix(in oklab, var(--brand-deep) 55%, transparent)",
  ringStrong: "color-mix(in oklab, var(--brand-deep) 85%, transparent)",
  tint: "color-mix(in oklab, var(--brand-via) 10%, transparent)",
  stops: ["var(--accent-grad-1)", "var(--accent-grad-2)", "var(--accent-grad-3)"],
}

/** CSS-driven accent. Prefer this everywhere the value lands in CSS. */
export function useBrandAccent(): BrandAccent {
  return CSS_VAR_ACCENT
}

/**
 * Resolve a CSS token to a concrete `rgb()` / `rgba()` string.
 *
 * Needed by consumers that cannot accept CSS variables: MapLibre's paint
 * validator rejects both `var()` and `oklch()`, and recharts needs literal
 * colours for SVG fills.
 *
 * `getComputedStyle().color` alone is NOT enough, which is what this used to
 * assume. Chromium serialises a colour in the space it was authored in, so an
 * `oklch()` token comes back as the literal string `oklch(...)` — MapLibre
 * then rejects the paint value and the layer silently never draws. That is
 * what hid the remaining leg of every route: `--route-done` is a hex token so
 * it survived, `--route-remain` is oklch so it didn't, and the route appeared
 * to stop dead at the vessel. It also meant the whole route broke on the
 * oklch palettes while looking fine on the hex ones.
 *
 * Painting the resolved colour onto a 1×1 canvas and reading the pixel back
 * forces sRGB bytes whatever the source space, and it is the only conversion
 * that doesn't require parsing colour syntax by hand. The sentinel check
 * catches values the canvas can't parse, which would otherwise silently come
 * back as opaque black.
 */
export function resolveBrandVar(varName: string, fallback = "#0077b6"): string {
  return resolveCssColorIn(`var(${varName})`, null, fallback)
}

/**
 * Herhangi bir CSS rengini (değişken ve `color-mix` dahil) `scope` öğesinin içinde çözüp sRGB
 * olarak döndürür; kapsamlı değişkenler (ör. bir sayfanın `--evo-s-*` tonları) böyle okunur.
 */
export function resolveCssColorIn(value: string, scope: Element | null, fallback = "#0077b6"): string {
  if (typeof window === "undefined") return fallback
  const probe = document.createElement("span")
  probe.style.color = value
  probe.style.display = "none"
  ;(scope ?? document.body).appendChild(probe)
  const resolved = getComputedStyle(probe).color
  probe.remove()
  if (!resolved) return fallback
  return toSrgbString(resolved) ?? fallback
}

/** Any CSS colour → `rgb()` / `rgba()`, via a one-pixel canvas. Returns null
 *  when the value isn't a colour the canvas can parse. */
function toSrgbString(value: string): string | null {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  // An unparseable fillStyle leaves the previous value in place, so seed a
  // known one and treat "unchanged" as a rejection.
  const SENTINEL = "#010203"
  ctx.fillStyle = SENTINEL
  ctx.fillStyle = value
  if (ctx.fillStyle === SENTINEL) return null
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  return a === 255
    ? `rgb(${r}, ${g}, ${b})`
    : `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`
}

export interface ResolvedAccent {
  solid: string
  from: string
  via: string
  deep: string
  soft: string
  stops: [string, string, string]
}

export function resolveBrandAccent(): ResolvedAccent {
  const from = resolveBrandVar("--brand-from", "#48cae4")
  const via = resolveBrandVar("--brand-via", "#00b4d8")
  const deep = resolveBrandVar("--brand-deep", "#03045e")
  return {
    solid: resolveBrandVar("--brand-text", "#0077b6"),
    from,
    via,
    deep,
    soft: resolveBrandVar("--brand-soft", "#caf0f8"),
    stops: [from, via, deep],
  }
}

/**
 * Resolved accent that re-resolves when the user switches palette or theme.
 *
 * PaletteProvider sets `data-palette` and ThemeProvider toggles the `dark`
 * class, both on <html> — a MutationObserver on those two attributes is the
 * only reliable signal, since CSS-variable changes fire no event.
 */
export function useResolvedBrandAccent(): ResolvedAccent {
  const [accent, setAccent] = useState<ResolvedAccent>(() => resolveBrandAccent())

  useEffect(() => {
    const root = document.documentElement
    const observer = new MutationObserver(() => setAccent(resolveBrandAccent()))
    observer.observe(root, { attributes: true, attributeFilter: ["data-palette", "class"] })
    // Re-resolve once on mount: the first paint may have run before the
    // palette attribute was applied.
    setAccent(resolveBrandAccent())
    return () => observer.disconnect()
  }, [])

  return useMemo(() => accent, [accent])
}
