// Duvardaki bir kilim: kendi tuvali, kendi yayı. Tutup zamanda kaydırılır; ipliklere dokununca aralanır.
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { clamp, hideTip, isCalm, showTip, tipBox } from "@tyro/ui"
import { MEMBER, NOW, actions, derive, now, plan, rgbOf, shiftProject, when } from "../state/index.js"
import { PAD, paintKilim } from "./paint.js"
import { fringe, weekAt } from "./measure.js"

export const CELL = 2.8
const weeks = (n) => `${n > 0 ? "+" : "−"}${Math.abs(n)} hafta`
// Tıklayınca duvar merceğe yer açar ve imlecin altına başka kilim gelir: imleç kıpırdamadan o kilim öne çıkmaz
let rest = null
const still = (e) => rest && Math.hypot(e.screenX - rest[0], e.screenY - rest[1]) < 4

export const Kilim = memo(function Kilim({ it, pos, wk, size, theme, flip, dim, front, tag, note, onOpen, onHover, onStep, enter }) {
  const { m, w, x } = it, { p } = m, cv = useRef(null), tagEl = useRef(null), st = useRef({ sway: 0, v: 0, on: 0, off: 0, rv: 1, x: 0, y: 0 }), drag = useRef(null), raf = useRef(0)
  const dpr = Math.min(2, window.devicePixelRatio || 1), geo = useMemo(() => ({
    id: p.id, theme, w, state: p.state, sun: pos(NOW), top: pos(m.a), edge: pos(m.edge), end: pos(m.end), cell: CELL, dpr, light: rgbOf(theme === "dark" ? "var(--ty-light-hi)" : "var(--ty-light)"),
    marks: m.marks.map((q, i) => ({ y: pos(q.w), slips: q.slips, last: i === m.marks.length - 1 })), gap: m.open && [pos(m.open.w0), pos(m.open.w1), m.open.share], threads: fringe(p, Math.max(5, Math.floor(w / 2.9))).map((t) => ({ y: pos(t.w), late: t.late })),
  }), [m, w, pos, theme, dpr]) // eslint-disable-line
  const paint = () => {
    const c = cv.current, g = c.getContext("2d"), s = st.current
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height)
    if (flip) g.setTransform(0, dpr, dpr, 0, 0, 0); else g.setTransform(dpr, 0, 0, dpr, 0, 0)
    paintKilim(g, { ...geo, off: s.off, sway: s.sway, rv: s.rv, touch: { x: s.x, y: s.y, on: s.on }, cords: flip ? pos(m.a) - 6 : 0, tag: !flip && tag && tagEl.current ? { w: tagEl.current.offsetWidth, h: tagEl.current.offsetHeight } : null })
  }
  const last = useRef(paint)
  last.current = paint
  // Yay: iplikler imlecin hızıyla savrulur, bırakınca durulur
  const spring = () => {
    const s = st.current, held = s.hover ? 1 : 0
    s.v += -0.09 * s.sway - 0.12 * s.v; s.sway += s.v; s.on += (held - s.on) * 0.22
    if (!drag.current?.moved && s.back) { s.off *= 0.74; if (Math.abs(s.off) < 0.4) { s.off = 0; s.back = false } }
    last.current()
    raf.current = Math.abs(s.sway) + Math.abs(s.v) > 0.03 || Math.abs(held - s.on) > 0.02 || s.back ? requestAnimationFrame(spring) : 0
  }
  const wake = () => { if (!raf.current) raf.current = requestAnimationFrame(spring) }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  useLayoutEffect(() => {
    const c = cv.current, a = Math.round((w + 2 * PAD) * dpr), b = Math.round(size * dpr), [cw, ch] = flip ? [b, a] : [a, b]
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch }
    if (enter == null || isCalm()) { last.current(); return undefined }
    // İlk açılış: önce kumaş dokunur, sonra iplikler düşer
    let id, t0 = 0
    st.current.rv = 0
    const f = (t) => { t0 ||= t; const q = clamp((t - t0 - enter) / 950, 0, 1); st.current.rv = 1 - (1 - q) ** 3; last.current(); if (q < 1) id = requestAnimationFrame(f) }
    id = requestAnimationFrame(f)
    return () => { cancelAnimationFrame(id); st.current.rv = 1; last.current() }
  }, [size, flip, dpr]) // eslint-disable-line
  useLayoutEffect(() => { st.current.off = 0; last.current() }, [geo, tag, note?.text]) // eslint-disable-line

  const local = (e) => { const b = cv.current.getBoundingClientRect(), a = e.clientX - b.left, c = e.clientY - b.top; return flip ? { x: c, y: a } : { x: a, y: c } }
  const down = (e) => { delete e.currentTarget.dataset.dragged; if (e.button || p.state === "bitti") return; if (e.pointerType !== "touch") e.currentTarget.setPointerCapture(e.pointerId); drag.current = { t: flip ? e.clientX : e.clientY, by: 0, id: e.pointerId, base: now().bulges().length } }
  const move = (e) => {
    const s = st.current, q = local(e), d = drag.current
    if (rest && !d) { if (still(e)) return; tipOn(e) }
    if (e.pointerType !== "touch") { s.v += clamp((q.x - (s.px ?? q.x)) * 0.16, -2, 2); s.px = q.x; s.x = q.x; s.y = q.y; s.hover = true; wake() }
    if (!d) return
    const raw = (flip ? e.clientX : e.clientY) - d.t
    if (!d.moved) { if (Math.abs(raw) < 5) return; d.moved = true; e.currentTarget.setPointerCapture(d.id); e.currentTarget.dataset.drag = ""; onHover(p.id); d.el = e.currentTarget; window.addEventListener("keydown", esc, true) }
    const lo = -m.first * wk, by = clamp(Math.round(raw / wk), -m.first, 20)
    s.off = raw < lo ? lo + (raw - lo) * 0.16 : raw; s.hover = false
    if (by !== d.by || !d.after) { d.by = by; d.after = by ? derive(shiftProject(plan.get(), p.id, by)).bulges().length : d.base }
    last.current()
    { const b = cv.current.getBoundingClientRect(); showTip(flip ? e.clientX : b.right + 74, flip ? b.top : e.clientY + 30, tipBox(p.name, [["Kayma", by ? weeks(by) : "Yok"], ["Yeni söz", when(p.end + by * 7)], ["Kabarma", by ? `${d.base} → ${d.after}` : d.base]])) }
  }
  // Bırakınca söz kayar; Esc ya da kesilen dokunuş hiçbir şeyi değiştirmez, kilim yerine döner
  const drop = (keep) => {
    const d = drag.current
    drag.current = null
    window.removeEventListener("keydown", escRef.current, true)
    if (!d?.moved) return
    delete d.el.dataset.drag; d.el.dataset.dragged = ""; hideTip()
    if (!keep || !d.by || !actions.shiftProject(p.id, d.by)) { st.current.back = true; wake() }
  }
  const dropRef = useRef(drop), escRef = useRef((e) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); dropRef.current(false) } }), esc = escRef.current
  dropRef.current = drop
  useEffect(() => () => window.removeEventListener("keydown", escRef.current, true), [])
  const leave = () => { st.current.hover = false; st.current.px = null; wake(); onHover(null); if (!drag.current?.moved) { drag.current = null; hideTip() } }
  const key = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    if (e.shiftKey) { if (p.state !== "bitti") actions.shiftProject(p.id, Math.max(step, -m.first)) } else onStep(p.id, step)
  }
  const tipOn = (e) => { if (drag.current || e.pointerType === "touch" || still(e)) return; rest = null; const b = e.currentTarget.getBoundingClientRect(); onHover(p.id); showTip(b.left + b.width / 2, b.top - (tagEl.current?.offsetHeight ?? 0) + (flip ? 0 : 2), tipBox(p.name, p.state === "bitti" ? [["Bitti", when(p.end)], ["Sorumlu", MEMBER.get(p.lead).name]] : [["Olası bitiş", when(p.finish.p80)], ["Söz", when(p.end)], ["Geç kalma", `%${Math.round(p.finish.late * 100)}`, "var(--ty-light)"], ["İlerleme", `%${Math.round(p.progress * 100)}`]])) }
  const a = pos(m.a), b = pos(p.state === "bitti" ? m.end : Math.max(m.end, weekAt(p.finish.p90))) + 8, long = b - a + 6
  const hit = flip ? { left: a - 3, top: PAD, width: long, height: w } : { left: PAD, top: a - 3, width: w, height: long }
  return (
    <div className="pp-kilim" data-front={front || undefined} data-flip={flip || undefined} style={{ zIndex: front ? 90 : it.z + (dim ? 0 : 50), transform: flip ? `translate(0px, ${x - PAD}px)` : `translate(${x - PAD}px, 0px)`, width: flip ? size : w + 2 * PAD, height: flip ? w + 2 * PAD : size }}>
      <canvas ref={cv} style={{ width: "100%", height: "100%" }} aria-hidden="true" />
      <span ref={tagEl} className="pp-tag" aria-hidden="true" data-tone={note?.tone} data-dim={dim || undefined} data-end={(flip && a > size * 0.55) || undefined} style={flip ? (a > size * 0.55 ? { right: size - Math.min(size - 16, b), top: PAD - 21 } : { left: Math.max(16, a), top: PAD - 21 }) : { left: PAD + w / 2, top: a - 9, maxWidth: clamp(w + 22, 58, 130) }}>{tag}{note && <b>{note.text}</b>}</span>
      <button type="button" className="pp-hit" data-id={p.id} data-light={`proje-${p.id}`} style={hit} aria-label={`${p.name}, ${p.state === "bitti" ? "bitti" : `olası bitiş ${when(p.finish.p80)}, geç kalma yüzde ${Math.round(p.finish.late * 100)}`}`}
        onPointerEnter={tipOn} onPointerDown={down} onPointerMove={move} onPointerUp={() => drop(true)} onPointerCancel={() => drop(false)} onPointerLeave={leave} onKeyDown={key} onFocus={(e) => e.currentTarget.matches(":focus-visible") && onHover(p.id)} onBlur={() => onHover(null)}
        onClick={(e) => { if ("dragged" in e.currentTarget.dataset) { delete e.currentTarget.dataset.dragged; return } rest = [e.screenX, e.screenY]; hideTip(); onOpen(p.id) }} />
    </div>
  )
})
