// Nakış şeridi: projenin konusu soldan sağa işlenir. İşlenen kısım biten iş, kumaşta çizili duran kalıp bekleyen iş. Kilometre taşları dikey dikiş olur.
import { useLayoutEffect, useRef } from "react"
import { useSize, useTheme } from "@tyro/ui"
import { strip } from "@/motif/stitch.js"

/** id: proje · v: biten pay 0..1 · h: piksel boy · cell: iplik kalınlığı · cuts: [0..1] aşama sınırları · needle: işin ucunda iğne dursun */
export function Cloth({ id, v, h = 44, cell = 1.5, cuts = [], needle = h > 60, className = "" }) {
  const [ref, { w }] = useSize(), cv = useRef(null), [theme] = useTheme()
  useLayoutEffect(() => {
    const c = cv.current; if (!c || w < 8) return
    const dpr = Math.min(2, Math.max(1.5, devicePixelRatio || 1)), W = Math.round(w * dpr), H = Math.round(h * dpr)
    c.width = W; c.height = H
    c.getContext("2d").drawImage(strip(id, theme, W, H, W * Math.min(1, v), cell * dpr, cuts.filter((q) => q > 0.02 && q < 0.985).map((q) => q * W)), 0, 0)
  }, [id, v, w, h, cell, theme, cuts.join()]) // eslint-disable-line
  return (
    <div ref={ref} className={`pj-dokuma ${className}`} style={{ height: h }}><canvas ref={cv} aria-hidden="true" />
      {needle && v > 0.02 && v < 0.97 && <svg className="pj-igne" style={{ left: `${v * 100}%` }} width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path className="iplik" d="M0 24C6 30 12 8 20 14S28 20 33 9.6" /><path className="golge" d="M3.4 39.4L35 7.8" /><path className="celik" d="M2 38L35.4 4.6A2.1 2.1 0 0 1 38.4 7.6L5 41L1 42Z" /><path className="goz" d="M33 9.6L35.6 7" /></svg>}
    </div>
  )
}
