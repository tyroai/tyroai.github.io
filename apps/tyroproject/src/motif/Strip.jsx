// Yatırılmış makara: kişinin 12 haftası soldan sağa. Üstünde sürükleyince izin bandı sarılır; bant taşınır, uçlarından uzar.
import { useLayoutEffect, useRef } from "react"
import { Orb, clamp, hideTip, month, showTip, tipBox, useSize, useTheme } from "@tyro/ui"
import { MONTHS, NEAR, NOW, PROJECT, TODAY_D, toWorkday, when, yarn } from "../state/index.js"
import { paintSpool, weeksOf } from "./spool.js"
import { weekPos } from "./Spool.jsx"

const H = 148, R = 34, LAST_D = NEAR * 7 - 3
/** Geriye doğru en yakın iş günü */
const back = (d) => { let x = d; while (x > 0 && toWorkday(x) !== x) x--; return x }
const posOf = (d, end) => weekPos(end ? d + 1 : d, end)
export function Strip({ id, D, leave, onLeave }) {
  const [ref, { w: W }] = useSize(), cv = useRef(null), [theme] = useTheme(), act = useRef(null), L = 10, wk = (W - L * 2) / NEAR
  useLayoutEffect(() => {
    const c = cv.current
    if (!c || !W) return
    const dpr = Math.min(2, devicePixelRatio || 1), g = c.getContext("2d")
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr)
    g.setTransform(0, dpr, dpr, 0, 0, 0) // eksen değişir: zaman sağa
    paintSpool(g, { weeks: weeksOf(D, id), R, h: wk, cx: H / 2, top: L, theme, dpr, spill: H / 2, leaves: D.leavesOf(id).filter((l) => l.d1 >= 0).map((l) => ({ y0: posOf(l.d0), y1: posOf(l.d1, true) })) })
  }, [D, id, W, theme]) // eslint-disable-line
  // Piksel → gün: haftanın beş iş günü
  const dayAt = (e) => { const b = ref.current.getBoundingClientRect(), t = clamp((e.clientX - b.left - L) / wk, 0, NEAR - 0.001), w = Math.floor(t); return Math.max(TODAY_D, w * 7 + Math.min(4, Math.floor((t - w) * 5))) }
  const fit = (a, b) => { const x = toWorkday(clamp(Math.min(a, b), TODAY_D, LAST_D)), y = back(clamp(Math.max(a, b), x, LAST_D)); return [x, Math.max(x, y)] }
  const down = (mode) => (e) => { e.stopPropagation(); hideTip(); act.current = { mode, d: dayAt(e), base: leave, x: e.clientX }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e) => {
    const q = act.current, d = dayAt(e)
    if (!q) { if (e.pointerType === "touch") return; const w = Math.floor(d / 7), c = D.cell(id, w), b = ref.current.getBoundingClientRect(); showTip(b.left + L + (w + 0.5) * wk, b.top + 22, tipBox(when(w * 7), [...c.segs.map((s) => [PROJECT.get(s.pr).name, `%${Math.round((s.pct / c.base) * 100)}`, yarn(s.pr)]), [c.over > 0.5 ? "Taşan" : "Boş", `%${Math.round(((c.over > 0.5 ? c.over : c.room) / c.base) * 100)}`, c.over > 0.5 ? "var(--ty-bad)" : undefined]])); return }
    if (q.mode === "new") { if (Math.abs(e.clientX - q.x) > 4 || q.on) { q.on = true; onLeave(fit(q.d, d)) } return }
    const by = d - q.d, [a, b] = q.base
    onLeave(q.mode === "from" ? fit(Math.min(a + by, b), b) : q.mode === "to" ? fit(a, Math.max(a, b + by)) : by + a < TODAY_D ? q.base : fit(a + by, b + by))
  }
  const up = () => { act.current = null }
  const key = (e) => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!s) return; e.preventDefault(); const [a, b] = leave; let y = b + s; while (y > a && toWorkday(y) !== y) y += s; let x = a + s; while (x > TODAY_D && toWorkday(x) !== x) x += s; onLeave(e.shiftKey ? fit(a, Math.max(a, y)) : x < TODAY_D || y > LAST_D ? leave : fit(x, Math.max(x, y))) }
  const x0 = leave && L + posOf(leave[0]) * wk, x1 = leave && L + posOf(leave[1], true) * wk
  return (
    <div ref={ref} className="pp-strip" style={{ height: H }} onPointerDown={down("new")} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => !act.current && hideTip()}>
      <canvas ref={cv} style={{ width: "100%", height: H }} aria-hidden="true" />
      {W > 0 && MONTHS.filter((m) => m.w > 0.4 && m.w < NEAR - 0.5).map((m) => <span key={+m.date} className="pp-tick" style={{ left: L + m.w * wk }}>{month(m.date)}</span>)}
      <span className="pp-orb" style={{ left: L + NOW * wk, top: H / 2 - R - 4 }}><Orb size={20} shadow look={{ x: 0.8, y: 0.4 }} /></span>
      {leave && W > 0 && (
        <div className="pp-leave" role="slider" tabIndex={0} aria-label="İzin aralığı" aria-valuenow={leave[0]} aria-valuetext={`${when(leave[0])} – ${when(leave[1])}`} data-tip-k="⇧ →" style={{ left: x0, width: Math.max(6, x1 - x0), top: H / 2 - R - 7, height: R * 2 + 14 }} onPointerDown={down("all")} onPointerMove={(e) => { e.stopPropagation(); if (act.current) move(e) }} onPointerUp={up} onKeyDown={key}>
          <i data-side="from" onPointerDown={down("from")} onPointerMove={(e) => { e.stopPropagation(); if (act.current) move(e) }} onPointerUp={up} /><i data-side="to" onPointerDown={down("to")} onPointerMove={(e) => { e.stopPropagation(); if (act.current) move(e) }} onPointerUp={up} />
        </div>
      )}
    </div>
  )
}
