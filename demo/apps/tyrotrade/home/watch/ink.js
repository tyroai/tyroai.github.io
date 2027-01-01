// Renk ve boya yardımcıları: mürekkep (geçmiş), ışık (gelecek), kor (bekleyişin parası).
const rgb = (c) => { const n = parseInt(c.slice(1).padEnd(6, "0"), 16); return [n >> 16, (n >> 8) & 255, n & 255] }
export function alpha(c, a) { const m = c.match(/[\d.]+/g); return c[0] === "#" ? `rgba(${rgb(c).join()},${a})` : `rgba(${m.slice(0, 3).join()},${a * (m[3] ?? 1)})` }
export const blendHex = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((x, i) => Math.round(x + (q[i] - x) * t)).join()})` }
export const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x) }
export const mix = (a, b, t) => a + (b - a) * t
export const stops = (gr, list) => { for (const [t, c] of list) gr.addColorStop(Math.min(1, Math.max(0, t)), c); return gr }

/** Tuvalin renkleri; tema değişince yeniden okunur */
export function palette(el, dark) {
  const css = getComputedStyle(el), v = (n) => css.getPropertyValue(`--ty-${n}`).trim(), full = (c) => (/^#\w{3}$/.test(c) ? `#${[...c.slice(1)].map((x) => x + x).join("")}` : c)
  const c = { dark, font: v("font") }
  for (const [k, n] of [["paper", "paper"], ["ink", "ink"], ["ink2", "ink-2"], ["ink3", "ink-3"], ["ink4", "ink-4"], ["line", "line"], ["line2", "line-2"], ["hi", "light-hi"], ["light", "light"], ["core", "light-ink"], ["warn", "warn"], ["bad", "bad"]]) c[k] = full(v(n))
  // Dümen suyu: açıkta mürekkep, gecede gümüş
  c.wake = dark ? "#b9c6d6" : c.ink
  // Kor: amberden kızıla. Sıcaklık yalnız parayı söyler.
  c.heat = dark ? ["#ffc45e", "#ff8038", "#ff4630"] : ["#f2a922", "#ec6a14", "#cf2f1c"]
  return c
}
