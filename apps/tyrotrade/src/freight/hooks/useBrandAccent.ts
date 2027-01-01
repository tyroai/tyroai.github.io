import { useEffect, useMemo, useState } from "react"

export interface BrandAccent {
  solid: string
  gradient: string
  ring: string
  ringStrong: string
  tint: string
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

export function useBrandAccent(): BrandAccent {
  return CSS_VAR_ACCENT
}

export function resolveBrandVar(varName: string, fallback = "#0077b6"): string {
  return resolveCssColorIn(`var(${varName})`, null, fallback)
}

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

function toSrgbString(value: string): string | null {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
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

export function useResolvedBrandAccent(): ResolvedAccent {
  const [accent, setAccent] = useState<ResolvedAccent>(() => resolveBrandAccent())

  useEffect(() => {
    const root = document.documentElement
    const observer = new MutationObserver(() => setAccent(resolveBrandAccent()))
    observer.observe(root, { attributes: true, attributeFilter: ["data-palette", "class"] })
    setAccent(resolveBrandAccent())
    return () => observer.disconnect()
  }, [])

  return useMemo(() => accent, [accent])
}
