// Raftaki bir makara: tuvali, yüzü, üstüne gelince haftası. İpliğinden tutulup başka makaraya çekilir.
import { memo, useImperativeHandle, useLayoutEffect, useRef } from "react"
import { Face, clamp, hideTip, isCalm, showTip, tipBox } from "@tyro/ui"
import { PROJECT, when, yarn } from "../state/index.js"
import { MAX, layerAt, paintSpool, weeksOf } from "./spool.js"

export const HEAD = 16
export const Spool = memo(function Spool({ m, D, box, h, theme, dim, glow, room, on, enter, onOpen, onPull, onStep, handle }) {
  const cv = useRef(null), { R, x, y, col } = box, wide = Math.ceil(Math.max(R * MAX * 2 + 34, 44)), tall = HEAD + h * 12 + 26, dpr = Math.min(2, window.devicePixelRatio || 1), hold = useRef(null), rv = useRef(1)
  const paint = (plan = D, light = glow) => {
    const g = cv.current.getContext("2d"), ws = weeksOf(plan, m.id)
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.current.width, cv.current.height); g.setTransform(dpr, 0, 0, dpr, 0, 0)
    paintSpool(g, { weeks: ws, R, h, cx: wide / 2, top: HEAD, theme, dpr, glow: light, spill: wide / 2, rv: rv.current, feed: ws[0].layers[0]?.pr, leaves: plan.leavesOf(m.id).filter((l) => l.d1 >= 0).map((l) => ({ y0: weekPos(l.d0), y1: weekPos(l.d1 + 1, true) })) })
  }
  const last = useRef(paint); last.current = paint
  useImperativeHandle(handle, () => ({ paint: (plan, light) => last.current(plan, light), rect: () => cv.current.getBoundingClientRect(), over: (v) => cv.current.parentNode.toggleAttribute("data-over", v) }), [])
  useLayoutEffect(() => { const c = cv.current, a = Math.round(wide * dpr), b = Math.round(tall * dpr); if (c.width !== a || c.height !== b) { c.width = a; c.height = b } last.current() }, [D, R, h, theme, dpr, glow?.[0], glow?.[1]]) // eslint-disable-line
  // İlk açılış: iplik bugünden ileri sarılır
  useLayoutEffect(() => {
    if (enter == null || isCalm()) return undefined
    let id, t0 = 0
    rv.current = 0; last.current()
    const f = (t) => { t0 ||= t; const q = clamp((t - t0 - enter) / 820, 0, 1); rv.current = 1 - (1 - q) ** 3; if (t - t0 > enter) last.current(); if (q < 1) id = requestAnimationFrame(f) }
    id = requestAnimationFrame(f)
    return () => { cancelAnimationFrame(id); rv.current = 1; last.current() }
  }, []) // eslint-disable-line
  const spot = (e) => { const b = cv.current.getBoundingClientRect(), t = clamp((e.clientY - b.top - HEAD) / h, 0, 11.99), w = Math.floor(t), c = D.cell(m.id, w), k = weeksOf(D, m.id)[w]; return { w, c, lay: k.layers.length ? layerAt(k, w, t - w) : null, top: b.top + HEAD + w * h } }
  const move = (e) => {
    const q = hold.current
    if (q) { if (!q.on && Math.hypot(e.clientX - q.x, e.clientY - q.y) > 6 && q.lay) { q.on = true; hideTip(); onPull("start", e, m.id, q) } else if (q.on) onPull("move", e); return }
    if (e.pointerType === "touch") return
    const s = spot(e), b = cv.current.getBoundingClientRect(), rows = s.c.segs.map((g) => [PROJECT.get(g.pr).name, `%${Math.round((g.pct / s.c.base) * 100)}`, yarn(g.pr)])
    if (s.c.away) rows.push(["İzin", `%${Math.round((s.c.away / s.c.base) * 100)}`, "var(--ty-ink-4)"])
    rows.push(s.c.over > 0.5 ? ["Taşan", `%${Math.round((s.c.over / s.c.base) * 100)}`, "var(--ty-bad)"] : ["Boş", `%${Math.round((s.c.room / s.c.base) * 100)}`])
    showTip(b.left + b.width / 2, s.top, tipBox(`${m.first}, ${when(s.w * 7)}`, rows))
  }
  const end = (ok) => (e) => { const q = hold.current; hold.current = null; if (q?.on) { e.currentTarget.dataset.dragged = ""; onPull(ok ? "drop" : "cancel", e) } }
  return (
    <div className="pp-spool" data-dim={dim || undefined} data-on={on || undefined} style={{ transform: `translate(${x}px, ${y}px)`, width: col }}>
      <canvas ref={cv} style={{ width: wide, height: tall, left: (col - wide) / 2 }} aria-hidden="true" />
      <button type="button" className="pp-person" data-id={m.id} data-light={`kisi-${m.id}`} aria-label={`${m.name}, ${m.role}, doluluk yüzde ${Math.round(D.person(m.id).occupancy * 100)}`} style={{ paddingTop: HEAD + h * 12 + 11 }}
        onPointerDown={(e) => { delete e.currentTarget.dataset.dragged; if (e.button || e.pointerType === "touch") return; e.currentTarget.setPointerCapture(e.pointerId); hold.current = { x: e.clientX, y: e.clientY, ...spot(e) } }} onPointerMove={move} onPointerUp={end(true)} onPointerCancel={end(false)} onPointerLeave={() => { if (!hold.current?.on) { hold.current = null; hideTip() } }}
        onKeyDown={(e) => { const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (d) { e.preventDefault(); onStep(m.id, ...d) } }}
        onClick={(e) => { if ("dragged" in e.currentTarget.dataset) { delete e.currentTarget.dataset.dragged; return } hideTip(); onOpen(m.id) }}>
        <Face name={m.name} photo={m.photo} size={col < 30 ? 20 : 26} tip={false} /><span>{m.first}</span>{room != null && <b>%{Math.round(room)}</b>}
      </button>
    </div>
  )
})
/** Günün hafta içindeki yeri: beş iş günü haftanın tamamıdır */
export const weekPos = (d, end) => { const w = Math.floor((end ? d - 1 : d) / 7), k = d - w * 7; return w + Math.min(5, k) / 5 }
