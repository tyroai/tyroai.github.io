// Vitrinlerin tek tuvali: hedefi sayfadan alır, yayla kovalar; duruncaya kadar çizer, sonra susar.
import { useEffect, useMemo, useRef } from "react"
import { useCalm, useTheme } from "@tyro/ui"
import { paintMirror, paintVitrine, spin, TONES } from "./fibers.js"
import { rgb } from "./relief.js"

/** items: [{ id, live, breath, x, y, w0, w, h, room, trial, on, mark:[adet, adet]|null, keep }] */
export function Vitrine({ items, w, h, kx, deep, dim, pointer, grounds, mirror }) {
  const canvas = useRef(null), live = useRef(new Map()), raf = useRef(0), born = useRef(0), [theme] = useTheme(), calm = useCalm(), unit = Math.max(1, Math.min(9, Math.round(1.05 / kx))), thick = Math.max(1, Math.min(2.6, kx * 0.6)), tmp = useMemo(() => document.createElement("canvas"), [])
  const now = useRef(null); now.current = { items, w, h, dim, grounds, deep, mirror, thick }
  const tone = useRef(null)
  const draw = useRef(null)
  draw.current = (stamp) => {
    raf.current = 0; const c = canvas.current, q = now.current; if (!c || !q.w) return
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(q.w * dpr), H = Math.round(q.h * dpr), g = c.getContext("2d"); if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
    if (!tone.current) { const s = getComputedStyle(c), v = (n) => rgb(s.getPropertyValue(n)); tone.current = { core: v("--ty-light"), hi: v("--by-warm"), hot: v("--by-hot") } }
    born.current ||= stamp; const t = calm ? 1 : Math.min(1, (stamp - born.current) / 950), rise = 1 - (1 - t) ** 3, p = pointer.current; let busy = t < 1
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, q.w, q.h)
    for (const it of q.items) {
      const key = `${it.live}:${it.breath}:${unit}`; let b = live.current.get(it.id)
      if (!b || b.key !== key) { b = { key, t: spin(it.live, it.breath, unit, it.seed), h: it.h, w: it.w, lit: it.trial ? 1 : 0, on: it.on ? 1 : 0, room: it.room, bend: 0, x: it.x }; live.current.set(it.id, b) }
      const ease = (k, to, s) => { const d = to - b[k]; if (Math.abs(d) < 0.01 || calm) b[k] = to; else { b[k] += d * s; busy = true } }
      ease("h", it.h, 0.34); ease("w", it.w, 0.3); ease("lit", it.trial ? 1 : 0, 0.2); ease("on", it.on ? 1 : 0, 0.22); ease("room", it.room, 0.22); ease("bend", p?.id === it.id ? 1 : 0, 0.24)
      for (let i = 0; i < b.t.all; i++) { const to = i / b.t.n < it.keep ? 0 : 1, d = to - b.t.fall[i]; if (d) { if (Math.abs(d) < 0.006 || calm) b.t.fall[i] = to; else { b.t.fall[i] += d * (0.13 + b.t.v[i] * 0.12); busy = true } } }
      if (p?.id === it.id) b.at = [p.x, p.y]
      paintVitrine(g, { ...b, x: it.x, y: it.y, w0: it.w0, dx: q.deep[0], dy: q.deep[1], rise, dpr, thick: q.thick, dim: q.dim, mark: it.mark && it.live ? [it.mark[0] / it.live, (it.mark[0] + it.mark[1]) / it.live] : null, bend: b.bend > 0.01 && b.at ? [b.at[0], b.bend, b.at[1]] : null }, TONES[theme] ?? TONES.light, tone.current, theme === "dark")
    }
    for (const y of q.grounds) paintMirror(g, tmp, y, q.w, q.mirror, dpr, (TONES[theme] ?? TONES.light).mirror)
    if (busy) kick()
  }
  const kick = () => { raf.current ||= requestAnimationFrame((s) => draw.current(s)) }
  useEffect(() => { pointer.kick = kick }, []) // eslint-disable-line
  useEffect(() => { tone.current = null; kick() }, [theme]) // eslint-disable-line
  useEffect(kick)
  useEffect(() => () => { cancelAnimationFrame(raf.current); raf.current = 0 }, [])
  return <canvas ref={canvas} className="by-vitrine" aria-hidden="true" />
}
