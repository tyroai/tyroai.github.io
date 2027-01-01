// Senaryoların sahnesi: küre lamba, her senaryo bir demet, sağda ışığın düştüğü duvar. Öndeki demetin ucu elle çekilir.
import { useEffect, useMemo, useRef, useState } from "react"
import { Orb, clamp, day, hideTip, isCalm, lightTarget, month, showTip, tipBox, useReveal, useSize, useSpring, useTheme } from "@tyro/ui"
import { ALL, N } from "../state/index.js"
import { paletteOf } from "../ufuk/paint.js"
import { blend, domainOf, paintFan, scaleOf, spread } from "./Scenarios.fan.js"

export function Fan({ fan, names, focus, onFocus, pull, direct, format, full, phone }) {
  const [ref, { w, h }] = useSize(), cv = useRef(null), [theme] = useTheme(), reveal = useReveal(1250, w > 0 ? 1 : 0), [hover, setHover] = useState(null), drag = useRef(null)
  // Sürüklerken anında, yoksa yumuşak: demet eskisinden yenisine döner
  const seen = useRef(fan), from = useRef(fan), [t, setT] = useState(1)
  useEffect(() => {
    if (direct || isCalm()) { setT(1); return undefined }
    from.current = seen.current; let id; const t0 = performance.now(), step = (n) => { const p = Math.min(1, (n - t0) / 520); setT(1 - (1 - p) ** 3); if (p < 1) id = requestAnimationFrame(step) }
    setT(0); id = requestAnimationFrame(step); return () => cancelAnimationFrame(id)
  }, [fan]) // eslint-disable-line
  const now = direct ? fan : blend(from.current, fan, t); seen.current = now
  const left = phone ? 34 : clamp(w * 0.07, 60, 150), wall = w - (phone ? 128 : w > 1500 ? 320 : 262), top = phone ? 152 : 56, base = h - (phone ? 92 : 104), bump = phone ? 34 : w > 1500 ? 110 : 84
  const held = useRef(null), dom = domainOf(fan, (base - top) / Math.max(40, base - (phone ? 156 : 232))); if (drag.current) { held.current ??= dom; dom[0] = Math.min(dom[0], held.current[0]); dom[1] = Math.max(dom[1], held.current[1]) } else held.current = null
  const dm = useSpring(dom, { stiffness: 130, damping: 24 })
  const { x, y } = scaleOf(fan.h, dm, { left, wall, top, base }), rest = scaleOf(fan.h, dom, { left, wall, top, base }).y, orb = { x: left, y: y(0) }

  useEffect(() => {
    const el = cv.current; if (!el || !w || !h) return
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr); if (el.width !== W || el.height !== H) { el.width = W; el.height = H }
    const g = el.getContext("2d"), c = paletteOf(el, theme); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
    paintFan({ g, w, h, x, y, wall, orb, top, base, dark: theme === "dark", c, reveal }, now, focus, format, bump)
    if (hover != null) { const px = x(hover + 0.5); g.strokeStyle = c.line2; g.lineWidth = 1; g.beginPath(); g.moveTo(px, top); g.lineTo(px, base); g.stroke(); for (const b of now.beams) { g.beginPath(); g.arc(px, y((b.mid[hover] + b.mid[hover + 1]) / 2), b.id === focus ? 4.5 : 3.2, 0, 7); g.fillStyle = b.id === focus ? c.light : c.ink3; g.fill(); g.strokeStyle = c.paper; g.lineWidth = 1.5; g.stroke() } }
  })
  const months = useMemo(() => { const out = [], wide = ((wall - left) / fan.h) * 4.345, every = wide > 38 ? 1 : wide > 20 ? 2 : 3; for (let i = 0; i < fan.h; i++) { const d = ALL[N + i]; if (d.getDate() <= 7 && !(d.getMonth() % every) && x(i) > left + 12 && x(i) < wall - 10) out.push([x(i), d]) } return out }, [wall, left, fan.h]) // eslint-disable-line
  const signs = spread([...fan.beams.map((b) => ({ id: b.id, y: rest(b.end), ...names[b.id] })), { id: "plan", y: rest(0), name: "Plan", text: full(fan.plan), kind: "plan" }, ...(fan.goal ? [{ id: "hedef", y: rest(fan.goal[fan.h]), name: "Hedef", text: full(fan.plan + fan.goal[fan.h]), kind: "hedef" }] : [])], phone ? 33 : 36, top + 8, base - 8)
  const weekAt = (e) => { const r = ref.current.getBoundingClientRect(), i = Math.floor(x.invert(e.clientX - r.left)), yy = e.clientY - r.top; return i >= 0 && i < fan.h && yy > top && yy < base ? i : null }, finger = useRef(null)
  const move = (e) => { if (drag.current) return; if (e.pointerType !== "touch") setHover(weekAt(e)); else if (finger.current && !(finger.current.again && Math.abs(e.clientX - finger.current.x) < 8)) setHover(weekAt(e)) }
  // Parmak: dokunulan haftanın kutusu açılır ve durur; ikinci dokunuş, dışarısı ya da kaydırma kapatır
  const down = (e) => { if (e.pointerType !== "touch" || !e.isPrimary || e.target.closest("button")) return; const i = weekAt(e); finger.current = { x: e.clientX, again: hover != null && i != null && Math.abs(i - hover) < 2 }; if (!finger.current.again) setHover(i) }
  const up = (e) => { const d = finger.current; finger.current = null; if (d?.again && Math.abs(e.clientX - d.x) < 8) setHover(null) }
  useEffect(() => {
    if (hover == null) return undefined
    const out = (e) => { if (e.pointerType === "touch" && !ref.current?.contains(e.target)) setHover(null) }, roll = () => { if (!finger.current) setHover(null) }
    document.addEventListener("pointerdown", out, true); document.addEventListener("scroll", roll, true)
    return () => { document.removeEventListener("pointerdown", out, true); document.removeEventListener("scroll", roll, true) }
  }, [hover != null]) // eslint-disable-line
  useEffect(() => {
    if (hover == null || !w) { hideTip(); return }
    const r = ref.current.getBoundingClientRect(), d = ALL[N + hover], row = (v) => `${v > 0 ? "+" : ""}${format(v)}`
    showTip(r.left + x(hover + 0.5), r.top + Math.min(...fan.beams.map((b) => y(b.mid[hover])), y(fan.goal?.[hover] ?? 0), y(0)) - 4, tipBox(`${day(d)} haftası`, [...[...fan.beams].sort((a, b) => b.mid[hover] - a.mid[hover]).map((b) => [names[b.id].name, row(b.mid[hover + 1]), b.id === focus ? "var(--ty-light)" : "var(--ty-ink-3)"]), ...(fan.goal ? [["Hedef", row(fan.goal[hover + 1])]] : [])]))
  }, [hover, fan, focus]) // eslint-disable-line
  useEffect(() => () => hideTip(), [])
  useEffect(() => lightTarget("isik-duvari", () => { const r = ref.current?.getBoundingClientRect(); return r?.width ? { left: r.left + wall - 20, top: r.top + top, width: w - wall + 10, height: base - top } : null }))

  const lit = fan.beams.find((b) => b.id === focus), valueAt = (e) => y.invert(e.clientY - ref.current.getBoundingClientRect().top - drag.current)
  return (
    <div ref={ref} className="sn-fan" onPointerDown={down} onPointerUp={up} onPointerCancel={(e) => { finger.current = null; if (e.pointerType === "touch") setHover(null) }} onPointerMove={move} onPointerLeave={(e) => { if (e.pointerType !== "touch") setHover(null) }}>
      <canvas ref={cv} />
      {months.map(([px, d]) => <span key={+d} className="sn-month" data-year={d.getMonth() === 0 || undefined} style={{ left: px, top: base + 10 }}>{d.getMonth() === 0 ? d.getFullYear() : month(d)}</span>)}
      {w > 0 && <span className="sn-orb" style={{ left: orb.x, top: orb.y }}><Orb size={phone ? 32 : 42} shadow /></span>}
      {w > 0 && signs.map((q) => { const At = q.kind ? "span" : "button"; return (
        <At key={q.id} type={q.kind ? undefined : "button"} className="sn-sign" data-kind={q.kind} data-on={q.id === focus || undefined} aria-pressed={q.kind ? undefined : q.id === focus} style={{ left: wall + bump + (phone ? 2 : 12), translate: `0 ${q.t}px`, opacity: reveal > 0.8 ? 1 : 0 }} onClick={q.kind ? undefined : () => onFocus(q.id)}>
          <b>{q.name}</b><span>{q.text}</span>
        </At>) })}
      {lit && w > 0 && reveal > 0.9 && (
        <button type="button" className="sn-tip" role="slider" aria-label={`${names[focus].name} sonucu`} aria-valuenow={Math.round(fan.plan + lit.end)} aria-valuetext={names[focus].text} data-tip={direct ? undefined : "Çek, kollar uysun"} style={{ left: wall, top: y(now.beams.find((b) => b.id === focus).mid[fan.h]) }}
          onPointerDown={(e) => { e.preventDefault(); hideTip(); setHover(null); e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); const r = ref.current.getBoundingClientRect(); drag.current = e.clientY - r.top - y(lit.end); pull.start() }}
          onPointerMove={(e) => { if (drag.current != null) pull.move(fan.plan + valueAt(e)) }} onPointerUp={() => { if (drag.current == null) return; drag.current = null; pull.end() }} onPointerCancel={() => { drag.current = null; pull.cancel() }}
          onKeyDown={(e) => { const d = { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (d) { e.preventDefault(); pull.nudge(fan.plan + lit.end + d * fan.plan * 0.004, d) } }} />
      )}
    </div>
  )
}
