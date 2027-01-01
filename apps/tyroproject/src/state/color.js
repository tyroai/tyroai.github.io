// İplik renkleri: alan rengi + aynı alandaki projeleri ayıran ton. SVG/CSS için yarn(), tuval için ink().
import { PROJECT } from "./build.js"

const MIX = { 0: null, 1: ["white", 72], "-1": ["black", 76], 2: ["white", 52], "-2": ["black", 58] }
const css = (p) => { const m = MIX[p.shade]; return m ? `color-mix(in oklab, var(${p.color}) ${m[1]}%, ${m[0]})` : `var(${p.color})` }
/** CSS rengi (temayı kendi izler): <path style={{ stroke: yarn("bayi-portali") }} /> */
export const yarn = (pr) => css(PROJECT.get(pr))

const cache = new Map()
let probe, dot
/** Herhangi bir CSS rengini [r, g, b] yapar (tuval için) */
export function rgbOf(color) {
  if (!probe) { probe = document.createElement("i"); probe.style.display = "none"; document.body.append(probe); dot = document.createElement("canvas").getContext("2d", { willReadFrequently: true }) }
  probe.style.color = color
  dot.clearRect(0, 0, 1, 1); dot.fillStyle = getComputedStyle(probe).color; dot.fillRect(0, 0, 1, 1)
  return [...dot.getImageData(0, 0, 1, 1).data].slice(0, 3)
}
/** Tuval renkleri: { base, hi (ışık alan üst), lo (gölgede kalan alt), rgb }. theme: useTheme()[0], değişince yeniden oku */
export function ink(pr, theme) {
  const k = `${pr}|${theme}`
  if (!cache.has(k)) {
    const c = yarn(pr), s = (x) => `rgb(${x.join(" ")})`, rgb = rgbOf(c)
    cache.set(k, { rgb, base: s(rgb), hi: s(rgbOf(`color-mix(in oklab, ${c} 66%, white)`)), lo: s(rgbOf(`color-mix(in oklab, ${c} 72%, black)`)) })
  }
  return cache.get(k)
}
