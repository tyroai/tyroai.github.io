import { getPalette, knownPaletteId } from "@/data/palettes"

const ROOT = /^:root\[data-palette="([a-z-]+)"\]$/
const DARK = /^\.dark\[data-palette="([a-z-]+)"\]$/
const INK = new Set(["--brand-text", "--brand-ink"])
let cache = null

const custom = (style) => {
  const out = {}
  for (const name of style)
    if (name.startsWith("--")) out[name] = style.getPropertyValue(name).trim()
  return out
}

function scan() {
  const src = { root: {}, dark: {}, light: {}, darkOf: {} }
  const visit = (rules) => {
    for (const rule of rules) {
      if (rule.cssRules && !rule.selectorText) {
        visit(rule.cssRules)
        continue
      }
      if (!rule.selectorText || !rule.style) continue
      for (const sel of rule.selectorText.split(",")) {
        const s = sel.trim()
        const root = s.match(ROOT)
        const dark = s.match(DARK)
        if (root) Object.assign((src.light[root[1]] ??= {}), custom(rule.style))
        else if (dark) Object.assign((src.darkOf[dark[1]] ??= {}), custom(rule.style))
        else if (s === ":root") Object.assign(src.root, custom(rule.style))
        else if (s === ".dark") Object.assign(src.dark, custom(rule.style))
      }
    }
  }
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules)
    } catch {
    }
  }
  return derivedOnly(src)
}

export function derivedOnly(src) {
  const names = new Set()
  for (const group of [src.light, src.darkOf])
    for (const vars of Object.values(group)) for (const name of Object.keys(vars)) names.add(name)
  const refs = (value) => [...value.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1])
  const generic = [...Object.entries(src.root), ...Object.entries(src.dark)]
  for (let grew = true; grew;) {
    grew = false
    for (const [name, value] of generic) {
      if (names.has(name) || !refs(value).some((r) => names.has(r))) continue
      names.add(name)
      grew = true
    }
  }
  const keep = (vars) => Object.fromEntries(Object.entries(vars).filter(([n]) => names.has(n)))
  return { ...src, root: keep(src.root), dark: keep(src.dark) }
}

export function layerTokens(src, id, mode, { ink = true } = {}) {
  const out =
    mode === "dark"
      ? { ...src.root, ...src.dark, ...src.light[id], ...src.darkOf[id] }
      : { ...src.root, ...src.light[id] }
  if (!ink) for (const name of INK) delete out[name]
  return out
}

export function paletteTokens(id, mode = "light", options) {
  if (typeof document === "undefined" || !id) return null
  cache ??= scan()
  return cache.light[id] ? layerTokens(cache, id, mode, options) : null
}

export const baseLook = (look) => (typeof look === "string" ? look.split(":")[0] : look)

export function lookPalette(look) {
  const at = typeof look === "string" ? look.indexOf(":") : -1
  return at > 0 ? knownPaletteId(look.slice(at + 1)) : null
}

export const withBase = (look, base) => (lookPalette(look) ? `${base}:${lookPalette(look)}` : base)
export const withPalette = (look, id) => (id ? `${baseLook(look)}:${id}` : baseLook(look))

export const glassTint = (light) => Math.round(Math.min(0.3, 0.12 + light * 0.5) * 100) / 100

export function hexLuminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? "")
  if (!m) return 0
  const ch = (i) => {
    const s = parseInt(m[1].slice(i, i + 2), 16) / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * ch(0) + 0.7152 * ch(2) + 0.0722 * ch(4)
}

export const paletteKind = (id) => (getPalette(id).group === "solid" ? "solid" : "gradient")
