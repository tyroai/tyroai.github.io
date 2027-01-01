// Arma: projenin konusu işlenmiş küçük bir parça kumaş. Projenin yüzü.
import { useLayoutEffect, useRef } from "react"
import { useTheme } from "@tyro/ui"
import { badge } from "./stitch.js"

/** size: kenar (piksel) · cell: iplik kalınlığı; verilmezse boya göre */
export function Swatch({ id, size = 34, cell }) {
  const ref = useRef(null), [theme] = useTheme()
  useLayoutEffect(() => {
    // Her ekranda iki kat çizilir: bu kadar ince iplik tek katta kararıyor
    const c = ref.current, s = Math.round(size * 2)
    c.width = c.height = s
    c.getContext("2d").drawImage(badge(id, theme, s, cell ? cell * 2 : Math.max(2, Math.round(s / 30))), 0, 0)
  }, [id, size, cell, theme])
  return <canvas ref={ref} className="pp-swatch" style={{ width: size, height: size }} aria-hidden="true" />
}
