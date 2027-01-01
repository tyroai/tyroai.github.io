import { useEffect, useRef } from "react"
import { useSize } from "@tyro/ui"
import { drawArt } from "./draw.js"

export * from "./draw.js"
/** Ekranda eser: kabını doldurur (kap ölçü vermeli) ya da `ratio` ile kendi boyunu tutar */
export function Art({ kind, seed, palette, dark, quiet, ratio, className = "", style, label }) {
  const [box, { w, h }] = useSize(), ref = useRef(null)
  const q = JSON.stringify(quiet)
  useEffect(() => {
    if (!w || !h) return
    const c = ref.current, k = Math.min(2, devicePixelRatio || 1)
    c.width = w * k; c.height = h * k
    const x = c.getContext("2d"); x.scale(k, k)
    drawArt(x, { kind, seed, palette, dark, quiet: q ? JSON.parse(q) : null, w, h })
  }, [kind, seed, palette, dark, q, w, h])
  return <span ref={box} className={className} role={label ? "img" : undefined} aria-label={label} style={{ display: "block", overflow: "hidden", width: "100%", ...(ratio ? { aspectRatio: ratio } : { height: "100%" }), ...style }}><canvas ref={ref} style={{ width: "100%", height: "100%", display: "block" }} /></span>
}
