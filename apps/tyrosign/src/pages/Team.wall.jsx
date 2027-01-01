// Ekip duvarı: küre mührü taşır. Yolun ucundan tut, kartlara dokundur; dokunduğu kart yanar, bırakınca mühür basılır.
import { forwardRef, memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react"
import { clamp, day, hideTip, isCalm, Orb, showTip, tipBox, useSize, useTheme } from "@tyro/ui"
import { Mark, pal } from "../brand/index.js"
import { Surface } from "../cards/index.jsx"
import { brand } from "../state/index.js"
import { bareWall, canSeal, group, hang, level, step, why } from "./Team.layout.js"
import { Safe } from "./Team.safe.jsx"
import { paint, sprites } from "./Team.paint.js"

const TIP = "Tut, kartlara dokundur"
const Card = memo(function Card({ p, who, x, y, cw, ch, strap, picked, sel, tab, note, tone }) {
  return (
    <button type="button" className="sge-card" data-id={p.id} data-light={`kisi-${p.id}`} data-s={p.status} data-gap={!p.seal ? "bos" : p.missing.length ? "kesik" : undefined} data-on={picked || undefined} data-sel={sel || undefined} tabIndex={tab ? 0 : -1}
      data-tip={`${p.name} · ${note}`} aria-label={`${p.name}, ${note}`} aria-pressed={sel} style={{ width: cw, height: ch, "--strap": `${strap}px`, "--tone": tone, transform: `translate(${x}px, ${y}px)` }}>
      <span className="sge-hang"><i className="sge-strap" /><span className="sge-face"><Safe key={`${who.art}${who.palette}${who.seed}`} tone="var(--tone)"><Surface identity={who} surface="badge" /></Safe></span><i className="sge-cut" /></span>
    </button>
  )
})

export const Wall = forwardRef(function Wall({ people, by, spread, pickedId, sel, setSel, onPick, onSeal, phone, narrow, head }, api) {
  const [ref, { w: full }] = useSize(), [probe, { h }] = useSize(), [theme] = useTheme(), cv = useRef(null), orbEl = useRef(null), box = useRef(null), [tab, setTab] = useState(null)
  const w = narrow ? full - 424 : full, pad = phone ? 10 : 30, dark = theme === "dark"
  // Kısa ekranda baş daralır: kalan yer kartlarındır
  const top = phone ? head : Math.round(clamp(h * 0.225, 150, head))
  const lay = useMemo(() => (w > 60 && people.length ? hang(group(people, by), { w, h: phone ? 0 : h - top - 74, top, pad, min: phone ? 50 : 40, max: phone ? 104 : 124, ease: phone ? 50 : 54, text: by !== "sirket" }) : w > 60 ? bareWall(top, h, phone) : null), [people, by, w, h, phone, top, pad])
  const road = useMemo(() => ({ x0: phone ? 24 : Math.max(330, w * 0.3), x1: w - (phone ? 40 : 76), y0: phone ? 214 : top - 40, y1: phone ? 128 : Math.round(top * 0.244) }), [w, phone, top])
  // Çizim durumu React dışında: sürüklerken sayfa yeniden çizilmez
  const S = useRef({ lv: new Map(), goal: new Map(), orb: { x: 0, y: 0 }, to: null, carry: 0, end: isCalm() ? 1 : 0, scrub: null, hit: new Set(), raf: 0, hold: null })
  const st = S.current, now = useRef({})
  const rest = { x: road.x1, y: road.y0 - (spread[spread.length - 1]?.share ?? 0) * (road.y0 - road.y1) }
  now.current = { lay, road, spread, people, rest, w: full, h: Math.max(h, lay ? top + lay.height + (phone ? 150 : 74) : h) }
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people])
  const card = (id) => box.current?.querySelector(`[data-id="${id}"]`)
  const seal14 = useMemo(() => { const no = brand().no; return new Map(people.map((p) => [p.id, p.seal?.brandNo >= no ? p.seal.at : "9"])) }, [people])

  const aim = () => {
    const at = st.scrub ?? (st.end < 1 ? Math.floor(st.end * (spread.length - 1)) : null), d = at == null ? null : spread[at]?.d
    for (const p of people) { const v = st.hit.has(p.id) ? 1 : d && seal14.get(p.id) > d ? Math.min(0.06, level(p)) : level(p); if (st.goal.get(p.id) !== v) { st.goal.set(p.id, v); card(p.id)?.style.setProperty("--l", v) } }
  }
  const draw = () => {
    const n = now.current
    if (!cv.current || !n.lay || !st.sp) return
    paint(cv.current, st.sp, { w: n.w, h: n.h, lay: n.lay, lv: st.lv, orb: st.orb, carry: st.carry, road: { ...n.road, pts: n.spread.map((x) => x.share), end: st.end }, scrub: st.scrub })
    if (orbEl.current) orbEl.current.style.transform = `translate(${st.orb.x}px, ${st.orb.y}px)`
  }
  /** Küre ekranın kenarına dayanınca duvar kayar. keep: bu yerel y ekranda kalsın (küre kendi uçarken) */
  const pull = (keep) => {
    const v = ref.current?.closest(".ty-view"); if (!v || v.scrollHeight - v.clientHeight < 2) return false
    const r = v.getBoundingClientRect(), y = keep == null ? st.hold?.py : ref.current.getBoundingClientRect().top + keep; if (y == null) return false
    const d = y > r.bottom - 96 ? y - r.bottom + 96 : y < r.top + 56 ? y - r.top - 56 : 0, was = v.scrollTop
    if (d) v.scrollTop += clamp(d, -90, 90) * 0.2
    return v.scrollTop !== was
  }
  /** Yerine oturana kadar çizen döngü */
  const kick = () => {
    if (st.raf) return
    let last = performance.now()
    const loop = (t) => {
      const dt = Math.min(90, t - last), k = isCalm() ? 1 : 1 - Math.exp(-dt / 110), n = now.current; last = t
      let busy = false
      if (st.end < 1) { st.end = Math.min(1, st.end + dt / 1000); aim(); busy = true }
      for (const [id, g] of st.goal) { const a = st.lv.get(id) ?? 0, b = a + (g - a) * k; st.lv.set(id, Math.abs(g - b) < 0.004 ? g : b); if (Math.abs(g - b) >= 0.004) busy = true }
      const on = st.hold ? 1 : 0; st.carry += (on - st.carry) * k; if (Math.abs(on - st.carry) > 0.01) busy = true; else st.carry = on
      if (st.path) { st.path(t); if (!phone) pull(st.orb.y); busy = true }
      else if (st.hold?.moved && pull()) { reach(st.hold); busy = true }
      else if (!st.hold) {
        const pts = n.spread, i = st.end * (pts.length - 1), a = pts[Math.floor(i)]?.share ?? 0, b = pts[Math.ceil(i)]?.share ?? a, y = st.end < 1 ? n.road.y0 - (a + (b - a) * (i % 1)) * (n.road.y0 - n.road.y1) : n.rest.y, x = n.road.x0 + st.end * (n.road.x1 - n.road.x0)
        if (st.end < 1) st.orb = { x, y }
        else { st.orb.x += (x - st.orb.x) * k; st.orb.y += (y - st.orb.y) * k; if (Math.hypot(x - st.orb.x, y - st.orb.y) > 0.3) busy = true; else st.orb = { x, y } }
      }
      draw()
      st.raf = busy ? requestAnimationFrame(loop) : 0
    }
    st.raf = requestAnimationFrame(loop)
  }
  useLayoutEffect(() => { if (lay && cv.current) st.sp = sprites(cv.current, lay.cw, lay.ch, dark) }, [lay, dark]) // eslint-disable-line
  useEffect(() => { st.goal = new Map(); aim(); kick() }, [lay, dark, spread, road, h]) // eslint-disable-line
  useEffect(() => () => { cancelAnimationFrame(st.raf); st.raf = 0; hideTip() }, []) // eslint-disable-line

  // ── Mühür: elle ya da kendi kendine ──
  const press = (id) => {
    if (st.hit.has(id) || st.seen?.has(id)) return
    const p = byId.get(id), el = card(id), ok = p && canSeal(p)
    ;(st.seen ??= new Set()).add(id)
    if (el) { el.dataset.fx = ok ? "bas" : p?.missing.length ? "eksik" : "gec"; setTimeout(() => { delete el.dataset.fx }, 900) }
    if (ok) { st.hit.add(id); aim() }
  }
  const under = (x, y) => { const { lay: l } = now.current; for (const [id, q] of l.at) if (x > q.x - 4 && x < q.x + l.cw + 4 && y > q.y - 6 && y < q.y + l.ch + 4) return id; return null }
  const finish = (keep) => { const ids = [...st.hit]; st.hit = new Set(); st.seen = null; st.hold = null; st.path = null; orbEl.current?.setAttribute("data-tip", TIP); if (keep && ids.length) onSeal(ids); else { aim() } kick() }
  const local = (e) => { const r = ref.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const down = (e) => { if (e.button) return; e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); st.hold = { ...local(e), moved: false }; st.end = 1; st.scrub = null; e.currentTarget.removeAttribute("data-tip"); hideTip(); kick() }
  const reach = (h) => { const r = ref.current.getBoundingClientRect(); st.orb = { x: h.px - r.left, y: h.py - r.top }; const id = under(st.orb.x, st.orb.y); if (id) press(id) }
  const move = (e) => { if (!st.hold || st.path) return; const q = local(e); if (Math.hypot(q.x - st.hold.x, q.y - st.hold.y) > 4) st.hold.moved = true; if (!st.hold.moved) return; st.hold.px = e.clientX; st.hold.py = e.clientY; reach(st.hold); kick() }
  const up = () => { if (!st.hold || st.path) return; if (!st.hold.moved) { finish(false); sweep(people.filter(canSeal).map((p) => p.id)) } else finish(true) }
  /** Küre sıradaki kartlara kendi uçar, dokundukça yanarlar */
  const sweep = (ids) => {
    const l = now.current.lay, stops = ids.map((id) => ({ id, ...l?.at.get(id) })).filter((q) => q.x != null).sort((a, b) => a.y - b.y || a.x - b.x)
    if (!stops.length || st.path) return
    st.end = 1
    if (isCalm()) { onSeal(ids); return }
    const all = [{ ...st.orb, id: null }, ...stops.map((q) => ({ id: q.id, x: q.x + l.cw / 2, y: q.y + l.ch * 0.4 }))], total = Math.min(2100, 480 + stops.length * 90)
    let t0 = 0, i = 0; st.hold = { moved: true }
    st.path = (t) => { t0 ||= t; const u = Math.min(1, (t - t0) / total), z = u * (all.length - 1), k = Math.min(all.length - 2, Math.floor(z)), f = z - k, e = f * f * (3 - 2 * f), a = all[k], b = all[k + 1]; st.orb = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - Math.sin(f * Math.PI) * 14 }; while (i < z - 0.02) { i++; if (all[i]?.id) press(all[i].id) } if (u >= 1) finish(true) }
    kick()
  }
  useImperativeHandle(api, () => ({ sweep }))
  // Açılan kişinin kartı kayan duvarda görünür yere gelir
  useEffect(() => { if (!pickedId || !lay) return undefined; const id = setTimeout(() => card(pickedId)?.scrollIntoView({ block: "nearest", behavior: isCalm() ? "auto" : "smooth" }), 640); return () => clearTimeout(id) }, [pickedId, lay]) // eslint-disable-line
  useEffect(() => { const f = (e) => { if (e.key === "Escape" && (st.path || st.hold)) { e.preventDefault(); e.stopPropagation(); finish(false) } }; window.addEventListener("keydown", f, true); return () => window.removeEventListener("keydown", f, true) }) // eslint-disable-line

  // ── Yolda gezin: duvar o günkü hâline döner ──
  const scrub = (e) => { if (st.hold || st.end < 1) return; const x = local(e).x, i = Math.max(0, Math.min(spread.length - 1, Math.round(((x - road.x0) / (road.x1 - road.x0)) * (spread.length - 1)))); if (i === st.scrub) return; st.scrub = i; aim(); kick(); const r = ref.current.getBoundingClientRect(); showTip(r.left + road.x0 + (i / (spread.length - 1)) * (road.x1 - road.x0), r.top + road.y0 - spread[i].share * (road.y0 - road.y1), tipBox(day(spread[i].d), [["Yeni sürümü alan", spread[i].n]])) }
  const leave = () => { if (st.scrub == null) return; st.scrub = null; hideTip(); aim(); kick() }

  // ── Kartlar: dokun aç, basılı tut ya da çerçevele seç ──
  const press0 = useRef(null), lasso = useRef(null)
  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const wallDown = (e) => {
    const id = e.target.closest(".sge-card")?.dataset.id
    if (id) { press0.current = { id, long: false }; if (e.pointerType === "touch") press0.current.timer = setTimeout(() => { press0.current.long = true; toggle(id); navigator.vibrate?.(8) }, 420); return }
    if (e.pointerType === "touch" || e.button || e.target.closest("button")) return
    const a = local(e); lasso.current = { a, b: a }; e.currentTarget.setPointerCapture(e.pointerId)
  }
  const wallMove = (e) => {
    if (press0.current?.timer && Math.hypot(e.movementX, e.movementY) > 3) { clearTimeout(press0.current.timer); press0.current.timer = null }
    const l = lasso.current; if (!l) return
    l.b = local(e); const x = Math.min(l.a.x, l.b.x), y = Math.min(l.a.y, l.b.y), ww = Math.abs(l.a.x - l.b.x), hh = Math.abs(l.a.y - l.b.y), el = l.el ??= box.current.querySelector(".sge-lasso")
    Object.assign(el.style, { display: "block", transform: `translate(${x}px,${y}px)`, width: `${ww}px`, height: `${hh}px` })
    l.ids = [...lay.at].filter(([, q]) => q.x + lay.cw > x && q.x < x + ww && q.y + lay.ch > y && q.y < y + hh).map(([id]) => id)
  }
  const wallUp = () => { clearTimeout(press0.current?.timer); const l = lasso.current; lasso.current = null; if (!l) return; if (l.el) l.el.style.display = "none"; setSel(new Set(l.ids ?? [])) }
  const click = (e) => { const id = e.target.closest(".sge-card")?.dataset.id; if (!id) return; if (press0.current?.long) { press0.current = null; return } setTab(id); if (e.shiftKey || e.metaKey || e.ctrlKey || (phone && sel.size)) toggle(id); else onPick(id) }
  const keys = (e) => {
    const id = e.target.closest(".sge-card")?.dataset.id; if (!id || !lay) return
    if (e.key === " " || e.key === "x") { e.preventDefault(); toggle(id); return }
    const n = step(lay.at, id, e.key); if (n) { e.preventDefault(); setTab(n); card(n)?.focus() }
  }
  const first = people[0]?.id, tabId = byId.has(tab) ? tab : first
  return (
    <div ref={ref} className="sge-wall" style={{ minHeight: now.current.h || undefined }} onPointerDown={wallDown} onPointerMove={wallMove} onPointerUp={wallUp} onPointerCancel={wallUp} onClick={click} onKeyDown={keys}>
      <i ref={probe} className="sge-probe" />
      <canvas ref={cv} style={{ width: "100%", height: now.current.h }} />
      <div className="sge-road" data-light="yayilim" style={{ left: road.x0 - 10, width: Math.max(0, road.x1 - road.x0 - 16), top: road.y1 - 14, height: road.y0 - road.y1 + 34 }} onPointerMove={scrub} onPointerLeave={leave} />
      <span className="sge-start ty-tab" style={{ left: road.x0, top: road.y0 + 12 }}>{day(spread[0]?.d)}</span>
      <div ref={box} data-light="duvar" role="group" aria-label="Ekip duvarı" style={lay && { "--up": Math.max(1.5, 78 / lay.cw) }}>
        {lay?.pegs.map((g) => <span key={g.id} className="sge-peg" data-mark={g.company || undefined} data-tip={`${g.label} · ${g.n}`} style={{ transform: `translate(${g.company ? g.x - 21 : g.x}px, ${g.y}px)` }}>{g.company ? <Mark company={g.company} size={11} color={pal(brand().companies[g.company].palette, dark).accent} /> : g.label}</span>)}
        {lay && people.map((p) => { const q = lay.at.get(p.id); return <Card key={p.id} p={p} who={p} x={q.x} y={q.y} cw={lay.cw} ch={lay.ch} strap={lay.strap} picked={p.id === pickedId} sel={sel.has(p.id)} tab={p.id === tabId} note={why(p)} tone={pal(p.palette, dark).accent} /> })}
        <i className="sge-lasso" />
      </div>
      <button ref={orbEl} type="button" className="sge-orb" data-light="kure" aria-label="Mührü taşı" data-tip={TIP} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => st.hold && finish(false)} onClick={(e) => { e.stopPropagation(); if (e.detail === 0) sweep(people.filter(canSeal).map((p) => p.id)) }}><Orb size={42} /></button>
    </div>
  )
})
