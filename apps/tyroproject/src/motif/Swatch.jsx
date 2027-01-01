// Kumaş numunesi: projenin kilimi, makasla tırtıklı kesilmiş küçük bir parça. Projenin yüzü.
import { useLayoutEffect, useRef } from "react"
import { useTheme } from "@tyro/ui"
import { cloth } from "./weave.js"

export function Swatch({ id, size = 34, cell = 2 }) {
  const ref = useRef(null), [theme] = useTheme()
  useLayoutEffect(() => {
    // Her ekranda iki kat çizilir: bu kadar ince dokuma tek katta kararıyor
    const c = ref.current, dpr = 2, s = Math.round(size * dpr), g = c.getContext("2d"), t = Math.max(3, Math.round(size / 10)) * dpr, n = Math.round((s - t) / t), u = (s - t) / n
    c.width = c.height = s
    // Zikzak makas
    g.beginPath(); g.moveTo(t / 2, t / 2)
    const side = (x, y, dx, dy, nx, ny) => { for (let i = 0; i < n; i++) { g.lineTo(x + (i + 0.5) * u * dx + nx * t * 0.5, y + (i + 0.5) * u * dy + ny * t * 0.5); g.lineTo(x + (i + 1) * u * dx, y + (i + 1) * u * dy) } }
    side(t / 2, t / 2, 1, 0, 0, -1); side(s - t / 2, t / 2, 0, 1, 1, 0); side(s - t / 2, s - t / 2, -1, 0, 0, 1); side(t / 2, s - t / 2, 0, -1, -1, 0)
    g.closePath(); g.clip()
    const im = cloth(id, theme, s, Math.round(s * 1.5), cell * dpr, [], false)
    g.drawImage(im, 0, -s * 0.25)
  }, [id, size, cell, theme])
  return <canvas ref={ref} className="pp-swatch" style={{ width: size, height: size }} aria-hidden="true" />
}
