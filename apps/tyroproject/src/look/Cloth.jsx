// Dokuma şeridi: projenin kilimi soldan sağa dokunur. Dokunan kısım biten iş, kalan teller bekleyen iş. Taşlar kumaşta ince su olur.
import { useLayoutEffect, useRef } from "react"
import { useSize, useTheme } from "@tyro/ui"
import { cloth, dye } from "@/motif/weave.js"

/** id: proje · v: biten pay 0..1 · h: piksel boy · cell: iplik iriliği · cuts: [0..1] aşama sınırları */
export function Cloth({ id, v, h = 44, cell = 2.4, cuts = [], className = "" }) {
  const [ref, { w }] = useSize(), cv = useRef(null), [theme] = useTheme()
  useLayoutEffect(() => {
    const c = cv.current; if (!c || w < 8) return
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr), g = c.getContext("2d"), done = Math.round(W * Math.min(1, v)), dark = theme === "dark", k = cell * dpr
    c.width = W; c.height = H
    // Çözgü telleri
    const hue = dye(id, theme)[0], rgb = hue.map((q, i) => Math.round(q * 0.42 + (dark ? [84, 84, 100] : [206, 207, 218])[i] * 0.58)), n = Math.max(6, Math.round(h / 3.4))
    g.strokeStyle = `rgb(${rgb.join(" ")})`; g.lineWidth = dpr
    for (let i = 0; i < n; i++) { const y = ((i + 0.5) / n) * H; g.beginPath(); g.moveTo(Math.max(0, done - 2), y); g.lineTo(W, y); g.stroke() }
    if (done > 2) { const im = cloth(id, theme, H, done, k, cuts.filter((q) => q < v).map((q, i) => ({ y: Math.round((q * W) / k), slips: 0, k: i })), v < 1, W); g.save(); g.transform(0, 1, 1, 0, 0, 0); g.drawImage(im, 0, 0, H, done); g.restore() }
  }, [id, v, w, h, cell, theme, cuts.join()]) // eslint-disable-line
  return <div ref={ref} className={`pj-dokuma ${className}`} style={{ height: h }}><canvas ref={cv} aria-hidden="true" /></div>
}
