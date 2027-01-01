// Taranmış saçak: bitiş tahmininin denemeleri erkenden geçe dizilir. Söz çubuğunun sağında kalan pay, geç kalma olasılığıdır.
// Çubuk sürüklenir: "hangi güne söz verebilirim" sorusunun eli.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { clamp, isCalm, useSize, useTheme } from "@tyro/ui"
import { TODAY_D, actions, rgbOf, toWorkday, when } from "../state/index.js"
import { cloth, dye } from "./weave.js"
import { fringe, lateAt } from "./measure.js"

const N = 52, H = 176, TOP = 34, SPAN = 112
export function Comb({ p, onLook }) {
  const [ref, { w: W }] = useSize(), cv = useRef(null), [theme] = useTheme(), [to, setTo] = useState(null), comb = useRef(isCalm() ? 1 : 0), drag = useRef(null)
  const f = p.finish, end = to ?? f.end, sarma = p.state === "sirada", cut = sarma ? 14 : 92
  const win = useMemo(() => { const lo = Math.min(f.all[0], f.end) - 4, hi = Math.max(f.all[Math.floor(f.all.length * 0.985)], f.end) + 5; return [lo, Math.max(hi, lo + 24)] }, [f])
  const left = cut + 34, x = (d) => left + ((d - win[0]) / (win[1] - win[0])) * (W - left - 6), inv = (px) => win[0] + ((px - left) / (W - left - 6)) * (win[1] - win[0])
  const lines = useMemo(() => fringe(p, N), [p])
  const paint = () => {
    const c = cv.current
    if (!c || !W) return
    const dpr = Math.min(2, devicePixelRatio || 1), g = c.getContext("2d"), dark = theme === "dark", dyes = dye(p.id, theme), glow = rgbOf("var(--ty-light)"), css = (q, a) => `rgba(${q.join(",")},${a})`
    if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr) }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H)
    const step = SPAN / N, tint = dyes[0].map((v, i) => v * 0.45 + (dark ? [150, 144, 158] : [168, 156, 146])[i] * 0.55), ex = x(end), e = comb.current
    // Işık: sözden sonrası
    const l = g.createLinearGradient(ex, 0, W, 0); l.addColorStop(0, css(rgbOf("var(--ty-light-hi)"), dark ? 0.2 : 0.3)); l.addColorStop(1, css(rgbOf("var(--ty-light-hi)"), 0)); g.fillStyle = l; g.fillRect(ex, TOP - 8, W - ex, SPAN + 16)
    lines.forEach((t, i) => {
      const y = TOP + ((i + (t.rank - i) * e) + 0.5) * step, stop = x(Math.min(t.d, win[1])), late = t.d > end, a = Math.min(stop, ex)
      g.lineCap = "round"; g.lineWidth = 1.2; g.strokeStyle = css(tint, dark ? 0.8 : 0.9)
      // Eksen burada kısalır: iplikler küçük bir kıvrım yapar
      g.beginPath(); g.moveTo(cut - 2, TOP + (i + 0.5) * step); g.lineTo(cut + 6, TOP + (i + 0.5) * step); g.bezierCurveTo(cut + 16, TOP + (i + 0.5) * step + 5, cut + 18, y - 5, cut + 28, y); g.lineTo(a, y); g.stroke()
      if (late) { g.save(); if (dark) g.globalCompositeOperation = "lighter"; g.strokeStyle = css(glow, 0.26); g.lineWidth = 4; g.beginPath(); g.moveTo(ex, y); g.lineTo(stop, y); g.stroke(); g.strokeStyle = css(glow, 1); g.lineWidth = 1.4; g.stroke(); g.fillStyle = css(glow, 1); g.beginPath(); g.arc(stop, y, 1.8, 0, 7); g.fill(); g.restore() } else { g.fillStyle = css(tint.map((v) => v * 0.8), 1); g.beginPath(); g.arc(stop, y, 1.4, 0, 7); g.fill() }
    })
    if (!sarma) {
      const im = cloth(p.id, theme, Math.round(SPAN * dpr), Math.round(cut * dpr), 2.8 * dpr, [], true, Math.round(cut * 1.7 * dpr))
      g.save(); g.shadowColor = `rgba(12,6,34,${dark ? 0.7 : 0.3})`; g.shadowBlur = 10 * dpr; g.shadowOffsetX = 3 * dpr; g.shadowOffsetY = 6 * dpr; g.transform(0, 1, 1, 0, 0, TOP); g.drawImage(im, 0, 0, SPAN, cut); g.restore()
      const m = g.createLinearGradient(0, 0, 54, 0); m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)"); g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = m; g.fillRect(0, 0, 54, H); g.restore()
    }
  }
  const last = useRef(paint); last.current = paint
  useLayoutEffect(() => { last.current() })
  // Mercek açılınca iplikler taranır
  useEffect(() => {
    if (isCalm() || !W) return undefined
    let id, t0 = 0
    comb.current = 0
    const go = (t) => { t0 ||= t; const q = clamp((t - t0 - 260) / 900, 0, 1); comb.current = q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2; last.current(); if (q < 1) id = requestAnimationFrame(go) }
    id = requestAnimationFrame(go)
    return () => { cancelAnimationFrame(id); comb.current = 1 }
  }, [p.id, W > 0]) // eslint-disable-line
  const look = (d) => { setTo(d); onLook(d == null ? null : { d, late: lateAt(p, d) }) }
  const commit = (d) => { look(null); if (d != null && d !== f.end) actions.moveStone(p.stones.at(-1).id, d, "Söz değişti") }
  const at = (e) => { const b = ref.current.getBoundingClientRect(); return toWorkday(clamp(Math.round(inv(e.clientX - b.left - drag.current)), Math.max(TODAY_D + 1, win[0]), win[1])) }
  const ticks = useMemo(() => { const n = win[1] - win[0], s = n > 90 ? 28 : n > 45 ? 14 : 7; return Array.from({ length: Math.floor(n / s) + 1 }, (_, i) => Math.ceil(win[0] / 7) * 7 + i * s).filter((d) => d > win[0] + 1 && d < win[1] - 2) }, [win])
  return (
    <div ref={ref} className="pp-comb" style={{ height: H }}>
      <canvas ref={cv} style={{ width: "100%", height: H }} aria-hidden="true" />
      {W > 0 && ticks.map((d) => <span key={d} className="pp-tick" style={{ left: x(d) }}>{when(d)}</span>)}
      {W > 0 && [["Yarı yarıya", f.p50], ["Olası bitiş", f.p80], ["Onda dokuz", f.p90]].map(([t, d]) => <i key={t} className="pp-mark" data-main={t === "Olası bitiş" || undefined} style={{ left: x(Math.min(d, win[1])) }} data-tip={`${t} ${when(d)}`} />)}
      {W > 0 && (
        <button type="button" role="slider" className="pp-oath" data-on={to != null || undefined} style={{ left: x(end) }} aria-label="Söz verilen gün" aria-valuemin={win[0]} aria-valuemax={win[1]} aria-valuenow={end} aria-valuetext={`${when(end)}, geç kalma yüzde ${Math.round(lateAt(p, end) * 100)}`} data-tip={to == null ? "Sözü sürükle" : undefined}
          onPointerDown={(e) => { const b = ref.current.getBoundingClientRect(); drag.current = e.clientX - b.left - x(end); look(end); e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={(e) => { if (drag.current != null && e.buttons) look(at(e)) }}
          onPointerUp={() => { drag.current = null; commit(to) }} onPointerCancel={() => { drag.current = null; look(null) }}
          onKeyDown={(e) => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); let d = end + s; while (toWorkday(d) !== d) d += s; look(clamp(d, TODAY_D + 1, win[1])) } if (e.key === "Enter") commit(to); if (e.key === "Escape" && to != null) { e.preventDefault(); e.stopPropagation(); look(null) } }} onBlur={() => to != null && drag.current == null && look(null)}>
          <b>{to == null ? "Söz " : ""}{when(end)}</b>
        </button>
      )}
    </div>
  )
}
