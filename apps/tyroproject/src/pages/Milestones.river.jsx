// Zaman nehri: tek tuval + üstünde elle tutulan taşlar. Sürüklerken yalnız tuval ve konumlar değişir, React yalnız gün değişince çizilir.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Icon, Orb, clamp, hideTip, lightTarget, month, showTip, tipBox, useCalm, useSize, useTheme } from "@tyro/ui"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { FIRST, LAST, MONTHS, NOW, PROJECT, TODAY_D, derive, moveStone, toWorkday, when } from "../state/index.js"
import { flow, heft, layout, promiseAt } from "./Milestones.flow.js"
import { motion } from "./Milestones.motion.js"
import { dawn, paintBond, paintLane, paintRing, paintSpray, paintStone, paintTrail, paintWater, palette, prepare } from "./Milestones.paint.js"

/** Telefonda adın konacağı yer: taşların ve öteki adların en az üstüne gelen köşe. u sağa, x aşağı */
function perch(el, t, seen, s, chips) {
  el.box ??= [el.offsetWidth, el.offsetHeight]
  const [w, h] = el.box, g = t.r + 7, spots = [[g, -h / 2, 0], [-g - w, -h / 2, 4], [g - 2, -h - 4, 5], [-g - w + 2, -h - 4, 8], [-w / 2, -g - h, 6], [g - 2, 4, 12], [-g - w + 2, 4, 14], [-w / 2, g, 24]]
  let best = null
  for (const [x, y, tax] of spots) {
    const l = t.u + x, a = t.x + y, hit = (bl, bt, bw, bh) => Math.max(0, Math.min(l + w, bl + bw) - Math.max(l, bl)) * Math.max(0, Math.min(a + h, bt + bh) - Math.max(a, bt))
    let cost = tax + (l < 42 || l + w > s.C - 6 ? 4000 : 0)
    for (const o of seen.values()) if (o.id !== t.id) cost += hit(o.u - o.r - 2, o.x - o.r - 2, 2 * o.r + 4, 2 * o.r + 4) * 1.6
    for (const c of chips) cost += hit(...c) * 4
    if (!best || cost < best.cost) best = { x, y, w, h, cost }
  }
  return best
}
const pc = (v) => `%${Math.round(v * 100)}`
const near = (d, dir) => { if (dir > 0) return toWorkday(d); let x = d; while (toWorkday(x) !== x) x--; return x }
const DESK = { a: 0, b: 0, t: 132, b2: 116 }, HAND = { a: 112, b: 96, t: 44, b2: 14 }

/**
 * span: [a, b] hafta · flip: aşağı akar (telefon) · only: gösterilecek taşlar (Set) ya da null · bonds: bağlar görünsün · pick: açık taş
 * labels: adı yazılacak taş sayısı · quiet: dokunulmaz (Sunum) · onPick(id), onMove(id, d, itilen), onHold(D | null) sürüklerken "ya olursa", onSpan([a, b])
 */
export function River({ D, span, flip = false, only = null, bonds = true, pick = null, labels = 5, quiet = false, still = false, bare = false, pad = flip ? HAND : DESK, onPick, onMove, onHold, onSpan, onPast, right = 0 }) {
  const [box, { w, h }] = useSize(), cv = useRef(null), layer = useRef(null), orb = useRef(null)
  const [theme] = useTheme(), calm = useCalm()
  const m = useRef(null), V = useRef(null), P = useRef(null), raf = useRef(0), now = useRef({}), grab = useRef(null), still_ = useRef({})
  const [hover, setHover] = useState(null), [hold, setHold] = useState(null), [past, setPast] = useState(null)
  m.current ??= motion()
  const F = useMemo(() => flow(D), [D]), T = past ?? TODAY_D
  const all = useMemo(() => D.stones().map((t) => ({ ...t, size: heft(D, t), last: D.project(t.pr).stones.at(-1).id === t.id })), [D])
  const moved = useMemo(() => new Map((hold?.imp ?? []).map((x) => [x.id, x.to])), [hold])
  const L = flip ? h : w, C = flip ? w : h, unit = flip ? 12.5 : clamp((h - 260) / 44, 10, 15.5)
  // Sayfa tutar, çizim okur: her karede güncel değerler
  now.current = { D, F, all, T, moved, still, hover, hold, only, bonds, pick, L, C, flip, unit, past, pad }

  const frame = useCallback(() => {
    const s = now.current, a = m.current
    if (!s.L || !s.C || !a.a || !cv.current) return
    P.current ??= palette(box.current)
    const p = P.current, v = (V.current = layout(a.F.now, { L: s.L, C: s.C, span: [a.a.x, a.b.x], pad: s.pad })), g = prepare(cv.current, s.flip ? s.C : s.L, s.flip ? s.L : s.C, s.flip, s.still ? 2 : undefined)
    const focus = s.hold?.id ?? s.hover ?? s.pick, tied = focus && s.D.stone(focus), kin = tied && new Set([focus, ...tied.before.map((b) => b.id), ...tied.after.map((b) => b.id), ...(s.hold?.imp ?? []).map((x) => x.id)])
    const sun = dawn(v, v.x(s.T === TODAY_D ? NOW : s.T / 7), a.reveal)
    const glow = tied ? new Set([...kin].map((id) => s.D.stone(id).pr)) : null, seen = new Map()
    for (const t of s.all) {
      const d = a.pos.get(t.id).x, x = v.x(d / 7), on = (s.only && !s.only.has(t.id) && t.id !== focus ? 0.13 : glow && !glow.has(t.pr) ? 0.4 : 1) * sun.seen(x), done = d < s.T
      const lift = s.hold?.id === t.id ? 1 : s.hover === t.id || s.pick === t.id ? 0.4 : 0, q = a.rings.get(t.id), shake = q !== undefined ? Math.sin(q * 46) * 2.4 * (1 - q) ** 2 : 0
      seen.set(t.id, { ...t, x: x + shake, u: v.at(t.pr, d / 7), d, r: s.unit * t.size * (t.last ? 1.16 : 1) * (done ? 0.62 : 1), done, on, lift })
    }
    const show = [...seen.values()].filter((t) => t.x > (s.flip ? s.pad.a - 8 : -40) && t.x < s.L + 40)
    // Kıpırdamayan her şey (su, zerreler, izler) bir kez çizilir; kare başına yalnız oynayan taşların akıntısı yenilenir
    const live = new Set([...a.moving, ...(s.hold ? [s.hold.id] : [])].map((id) => seen.get(id).pr)), rocks = show.filter((t) => t.on > 0.2), sim = s.hold?.after ?? s.D, day = s.T === TODAY_D ? NOW : s.T / 7
    const bed = (q, on, water) => {
      if (water) paintWater(q, a.F.now, v, p, { rocks, glow, now: day, reveal: a.reveal, skip: live }); else for (const pr of live) paintLane(q, a.F.now.by.get(pr), v, p, { rocks, glow, X0: v.x(day) })
      q.save()
      if (s.past == null) for (const t of rocks) if (!t.done && on(t)) { const runs = sim.sim().get(t.id); if (runs) paintSpray(q, p, t, runs, v, t.on) }
      for (const t of show) if (on(t)) { const old = t.trail.filter((x) => x.at == null || x.at <= s.T).slice(0, s.hold && s.moved.has(t.id) ? undefined : -1); if (old.length) paintTrail(q, p, t.id, t.pr, [...old.map((x) => ({ x: v.x(x.d / 7), u: v.at(t.pr, x.d / 7) })), t], t.r, t.on * (t.done && !t.lift ? 0.55 : 1)) }
      q.restore()
    }
    const key = [s.L, s.C, a.a.x, a.b.x, a.F.q, a.reveal, day, sim === s.D ? 0 : s.hold.d, p.dark, s.only?.size, [...live].join(), glow && [...glow].join(), s.hover, s.pick, s.past != null].join("|"), k = still_.current
    if (k.key !== key || k.F !== a.F.now || k.D !== s.D) {
      k.c ??= document.createElement("canvas"); const q = prepare(k.c, s.flip ? s.C : s.L, s.flip ? s.L : s.C, s.flip, s.still ? 2 : undefined)
      bed(q, (t) => !live.has(t.pr), true); Object.assign(k, { key, F: a.F.now, D: s.D })
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(k.c, 0, 0); g.restore()
    if (live.size) bed(g, (t) => live.has(t.pr), false)
    g.save()
    if (s.bonds && a.reveal > 0.9) for (const b of s.D.bonds()) {
      const from = seen.get(b.from), to = seen.get(b.to), hot = kin?.has(b.from) && kin.has(b.to)
      if (to.done || (s.only && !hot && !(s.only.has(b.from) && s.only.has(b.to)))) continue
      paintBond(g, p, from, to, to.d - from.d - b.lag, glow ? (hot ? 1 : 0.16) : from.done ? 0.3 : 0.8, hot)
    }
    for (const [id, q] of a.rings) paintRing(g, p, seen.get(id), q)
    for (const t of show) if (!t.lift) paintStone(g, p, t)
    for (const t of show) if (t.lift) paintStone(g, p, t)
    g.restore()
    place(v, seen, s)
  }, []) // eslint-disable-line

  // Üstteki düğmeler, adlar ve aylar tuvalle aynı karede yerine geçer
  const place = (v, seen, s) => {
    const xy = (x, u) => (s.flip ? `translate(${u.toFixed(1)}px,${x.toFixed(1)}px)` : `translate(${x.toFixed(1)}px,${u.toFixed(1)}px)`)
    const chips = []
    for (const el of layer.current.children) {
      const { stone, month: mw, tag } = el.dataset
      if (stone) { const t = seen.get(stone), r = Math.max(t.r + 3, s.flip ? 17 : 13), out = t.x < (s.flip ? s.pad.a - 8 : -20) || t.x > s.L + 20; el.style.transform = xy(t.x, t.u); el.style.setProperty("--r", `${r}px`); el.style.visibility = out ? "hidden" : ""; el.style.opacity = t.on < 0.2 ? 0 : 1; el.style.pointerEvents = t.on < 0.2 ? "none" : "" }
      else if (tag) { const t = seen.get(tag), row = Number(el.dataset.row), ceil = Math.min(...[-3, 0, 3].map((k) => v.top(v.x.invert(t.x) + k))); if (s.flip) { if (!el.side || (!m.current.moving.size && !s.hold)) el.side = perch(el, t, seen, s, chips); const q = el.side; el.style.transform = `translate(${(t.u + q.x).toFixed(1)}px,${(t.x + q.y).toFixed(1)}px)`; chips.push([t.u + q.x, t.x + q.y, q.w, q.h]) } else el.style.transform = xy(t.x, ceil - 34 - row * 40); el.style.setProperty("--leg", `${t.u - t.r - ceil + 34 + row * 40}px`); el.style.opacity = t.x < 8 || t.x > s.L - 30 || s.past != null ? 0 : m.current.reveal > 0.9 ? 1 : 0 }
      else if (mw) { const x = v.x(Number(mw)); el.style.transform = s.flip ? `translate(8px,${x}px)` : `translate(${x}px,${s.C - s.pad.b2 + 34}px)`; el.style.visibility = x < (s.flip ? s.pad.a - 4 : 24) || x > s.L - 24 ? "hidden" : "" }
      else if (el === orb.current) el.style.transform = xy(v.x(s.T === TODAY_D ? NOW : s.T / 7), v.mid(NOW))
      else if (el.dataset.bubble) { const t = seen.get(el.dataset.bubble); el.style.transform = s.flip ? `translate(${clamp(t.u, 96, s.C - 96)}px,${t.x - t.r - 16}px)` : `translate(${clamp(t.x, 100, s.L - 100)}px,${t.u - t.r - 18}px)` }
    }
  }
  const run = useCallback(() => {
    if (raf.current) return
    let last = performance.now()
    const loop = (t) => { const on = m.current.step(Math.max(1, t - last)); last = t; frame(); raf.current = on ? requestAnimationFrame(loop) : 0 }
    raf.current = requestAnimationFrame(loop)
  }, [frame])
  useEffect(() => () => { cancelAnimationFrame(raf.current); raf.current = 0 }, [])

  useLayoutEffect(() => { P.current = null }, [theme])
  useLayoutEffect(() => {
    const a = m.current
    a.shape(F)
    a.window(span[0], span[1], still)
    for (const t of all) {
      const d = past != null ? promiseAt(t, past) : moved.get(t.id) ?? t.d
      if (grab.current?.id === t.id && grab.current.live) continue
      if (a.aim(t.id, d, t.first) && t.id !== hold?.id && a.reveal === 1) a.ring(t.id)
    }
    if (still) { a.reveal = 1; for (const [id, d] of a.goal) a.hold(id, d); frame() } else run()
  }, [F, all, span, w, h, theme, hover, hold, past, only, bonds, pick, still]) // eslint-disable-line

  // ── Taşı tut
  const limit = (t) => { const prev = all.filter((x) => x.pr === t.pr && x.k < t.k && !x.done).at(-1); return [Math.max(TODAY_D + 1, prev ? prev.d + 1 : 0), LAST * 7 - 3] }
  const calc = useRef(0)
  const show = (t, d) => {
    const imp = d === t.d ? [] : D.impact(t.id, d)
    setHold((p) => (p?.id === t.id && p.d === d ? p : { id: t.id, d, imp, after: p?.after ?? null })); hideTip()
    clearTimeout(calc.current)
    calc.current = setTimeout(() => { const after = d === t.d ? null : derive(moveStone(D.s, t.id, d).state); setHold((p) => (p?.id === t.id && p.d === d ? { ...p, after } : p)); onHold?.(after) }, 90)
  }
  const drop = (keep) => {
    clearTimeout(calc.current)
    const x = hold ?? null; grab.current = null
    if (keep && x?.imp.length) onMove(x.id, x.d, x.imp.length - 1)
    setHold(null); onHold?.(null)
  }
  useEffect(() => () => clearTimeout(calc.current), [])
  useEffect(() => {
    if (!hold && past == null) return undefined
    const f = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); drop(false); setPast(null) } }
    window.addEventListener("keydown", f, true)
    return () => window.removeEventListener("keydown", f, true)
  })
  const main = (e) => { const b = box.current.getBoundingClientRect(); return flip ? e.clientY - b.top : e.clientX - b.left }
  const down = (e, t) => { if (e.button || quiet) return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); grab.current = { id: t.id, t, x0: main(e), off: main(e) - V.current.x(t.d / 7), live: false, touch: e.pointerType === "touch", at: performance.now() } }
  const move = (e) => {
    const q = grab.current
    if (!q || q.pan) return
    if (!q.live) { if (q.t.done || Math.abs(main(e) - q.x0) < 5) return; q.live = true; setHover(null) }
    const [lo, hi] = limit(q.t), d = clamp(V.current.x.invert(main(e) - q.off) * 7, lo, hi)
    m.current.hold(q.id, d); show(q.t, clamp(toWorkday(d), lo, hi)); run()
  }
  const up = (t) => { const q = grab.current; if (!q || q.id !== t.id) return; if (q.live) { const { d } = hold ?? t; m.current.goal.set(t.id, d); drop(true) } else { grab.current = null; onPick?.(t.id) } }
  const keys = (e, t) => {
    if (t.done) return
    const dir = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: flip ? 1 : 0, ArrowUp: flip ? -1 : 0 }[e.key]
    if (dir) { e.preventDefault(); const [lo, hi] = limit(t), from = hold?.id === t.id ? hold.d : t.d; show(t, clamp(near(from + dir * (e.shiftKey ? 7 : 1), dir), lo, hi)) }
    if (e.key === "Enter" && hold?.id === t.id) { e.preventDefault(); drop(true) }
  }
  // Dokunurken: taş sürükleniyorsa sayfa kaymasın
  useEffect(() => { const el = layer.current, f = (e) => { if (grab.current && !grab.current.t?.done) e.preventDefault() }; el.addEventListener("touchmove", f, { passive: false }); return () => el.removeEventListener("touchmove", f) }, [])

  // ── Suyu çek: zaman kayar · küreyi çek: o güne kadarki sözler
  const slide = (a) => { const len = span[1] - span[0], x = clamp(a, FIRST - 1, LAST + 2 - len); onSpan?.([x, x + len]) }
  const pan = { onPointerDown: (e) => { if (flip || quiet || !onSpan || e.button || e.target !== e.currentTarget) return; e.currentTarget.setPointerCapture(e.pointerId); grab.current = { pan: true, x0: main(e), a: span[0], per: V.current.per } }, onPointerMove: (e) => { const q = grab.current; if (q?.pan) slide(q.a - (main(e) - q.x0) / q.per) }, onPointerUp: () => { if (grab.current?.pan) grab.current = null }, onPointerCancel: () => { grab.current = null } }
  useEffect(() => {
    const el = box.current
    if (flip || quiet) return undefined
    const f = (e) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0; if (d) { e.preventDefault(); slide(m.current.a.to + d / V.current.per) } }
    el.addEventListener("wheel", f, { passive: false })
    return () => el.removeEventListener("wheel", f)
  })
  const rewind = {
    onPointerDown: (e) => { e.stopPropagation(); e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); grab.current = { orb: true, t: { done: false } } },
    onPointerMove: (e) => { if (grab.current?.orb) { const d = Math.round(clamp(V.current.x.invert(main(e)) * 7, FIRST * 7, TODAY_D)); setPast(d === TODAY_D ? null : d) } },
    onPointerUp: () => { grab.current = null; setPast(null) }, onPointerCancel: () => { grab.current = null; setPast(null) }, onBlur: () => setPast(null),
    onKeyDown: (e) => { const d = { ArrowLeft: -7, ArrowUp: -7, ArrowRight: 7, ArrowDown: 7 }[e.key]; if (d) { e.preventDefault(); const n = clamp((past ?? TODAY_D) + d, FIRST * 7, TODAY_D); setPast(n >= TODAY_D ? null : n) } },
  }
  useEffect(() => { onPast?.(past) }, [past]) // eslint-disable-line

  // ── Işık ve açık taş: pencere dışındaysa önce oraya kay
  const reveal = useCallback((id, room = 0) => {
    const d = now.current.all.find((t) => t.id === id)?.d, v = V.current
    if (d == null || !v) return
    if (now.current.flip) { box.current.querySelector(`[data-stone="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "center" }); return }
    const x = (d / 7 - m.current.a.to) / (m.current.b.to - m.current.a.to) * now.current.L
    if (x < 40 || x > now.current.L - room - 60) slide(d / 7 - (m.current.b.to - m.current.a.to) * ((now.current.L - room) / now.current.L) * 0.55)
  }, [span]) // eslint-disable-line
  useEffect(() => {
    if (quiet) return undefined
    const spot = (t) => () => { const el = layer.current?.querySelector(`[data-stone="${CSS.escape(t.id)}"]`); if (!el) return null; const b = el.getBoundingClientRect(); if (el.style.visibility === "hidden" || (flip && (b.top < 60 || b.bottom > innerHeight - 160))) { reveal(t.id); return null } return b }, off = all.map((t) => lightTarget(`tas-${t.id}`, spot(t)))
    // Turun gösterdiği taş: sıradakilerden, kendine bağlı taşı olan ilki
    const lead = all.filter((t) => !t.done).sort((a, b) => a.d - b.d).find((t) => D.bonds().some((b) => b.from === t.id))
    if (lead) off.push(lightTarget("irmak", spot(lead)))
    return () => off.forEach((f) => f())
  }, [all, reveal, quiet, flip])
  useEffect(() => { if (pick && w) reveal(pick, right) }, [pick, w > 0, right]) // eslint-disable-line

  // ── Adı yazılan taşlar: en çok kayan, sıradaki, en çok geciken
  const tags = useMemo(() => {
    const [a, b] = span, len = b - a, out = [], gap = flip ? 0 : (150 / Math.max(300, w)) * len
    const list = all.filter((t) => !t.done && (!only || only.has(t.id)) && t.d / 7 > a + (flip ? 0 : len * 0.02) && t.d / 7 < b - len * 0.05).map((t) => ({ t, v: t.slips * 1.4 + t.late + (t.last ? 0.25 : 0) + (t.d - TODAY_D < 14 ? 0.8 : 0) })).sort((x, y) => y.v - x.v)
    // Yan yana adlar merdiven olur: soldaki yukarı çıkar, sağdakinin ayağı onun yazısından geçmez; üç basamağı aşan yazılmaz
    const stairs = (xs) => { const o = [...xs].sort((x, y) => y.t.d - x.t.d).map((x) => ({ ...x, row: 0 })); o.forEach((x, k) => { const r = o[k - 1]; if (r && (r.t.d - x.t.d) / 7 < gap) x.row = r.row + 1 }); return o }
    let best = out
    for (const { t } of list) {
      if (best.length >= labels) break
      if (best.some((o) => Math.abs(o.t.d - t.d) < (flip ? 9 : 2))) continue
      const next = stairs([...best, { t }])
      if (next.every((o) => o.row < 3)) best = next
    }
    return best
  }, [all, span, only, labels, flip, w])

  const over = (t) => { if (grab.current) return; setHover(t.id); const b = box.current.getBoundingClientRect(), v = V.current, x = v.x(t.d / 7), u = v.at(t.pr, t.d / 7) - 14; if (!flip) showTip(b.left + x, b.top + u, tipBox(t.name, [["Proje", PROJECT.get(t.pr).name], ["Söz", when(t.d)], ...(t.slips ? [["İlk söz", when(t.first)]] : []), ...(t.done ? [] : [["Olası", `${when(t.p50)} – ${when(t.p80)}`], ["Kayma", pc(t.late)]])])) }
  const out = () => { setHover(null); hideTip() }
  const held = hold && all.find((t) => t.id === hold.id), next = held && hold.after?.stone(held.id), extra = hold?.after ? hold.after.bulges().length - D.bulges().length : 0
  return (
    <div ref={box} className="pz-river" data-flip={flip || undefined} data-quiet={quiet || undefined} data-hold={hold ? "" : undefined} {...pan}>
      <canvas ref={cv} aria-hidden="true" />
      <div ref={layer} className="pz-over">
        {MONTHS.map((x) => <span key={x.w} className="pz-month" data-month={x.w} data-year={x.date.getMonth() === 0 || undefined}>{x.date.getMonth() === 0 ? x.date.getFullYear() : month(x.date)}</span>)}
        {!quiet && all.map((t) => (
          <button key={t.id} type="button" className="pz-stone" data-stone={t.id} data-done={t.done || undefined} aria-pressed={pick === t.id} aria-label={`${t.name}, ${PROJECT.get(t.pr).name}, ${when(t.d)}${t.done ? ", bitti" : `, kayma olasılığı ${pc(t.late)}`}`}
            onPointerDown={(e) => down(e, t)} onPointerMove={move} onPointerUp={() => up(t)} onPointerCancel={() => drop(false)} onPointerEnter={(e) => e.pointerType !== "touch" && over(t)} onPointerLeave={out} onFocus={(e) => e.currentTarget.matches(":focus-visible") && (reveal(t.id), setHover(t.id))} onBlur={() => { out(); if (hold && !grab.current) drop(false) }} onKeyDown={(e) => keys(e, t)} onClick={(e) => e.detail === 0 && !hold && onPick?.(t.id)} />
        ))}
        {tags.map(({ t, row }) => <span key={t.id} className="pz-tag" data-tag={t.id} data-row={row} data-tone={t.tone} data-off={hold ? "" : undefined}><b>{t.name}</b>{when(t.d)}</span>)}
        {!bare && <button ref={orb} type="button" className="pz-orb" tabIndex={quiet ? -1 : 0} aria-label="Zamanı geri sar" data-tip={quiet ? undefined : "Geri sar"} {...(quiet ? {} : rewind)}><Orb size={flip ? 34 : 42} shadow />{past != null && <span className="pz-then">{when(past)}</span>}</button>}
        {hold && (
          <div className="pz-bubble" data-bubble={hold.id} role="status">
            <b>{when(hold.d)}</b>
            {hold.d !== held.d && <span data-tone={hold.d > held.d ? "warn" : "good"}>{hold.d > held.d ? "+" : "−"}{Math.abs(hold.d - held.d)} gün</span>}
            {hold.d !== held.d && <i><em data-tone={held.tone}>{pc(held.late)}</em><Icon of={ArrowRight01Icon} size={12} /><em data-tone={next?.tone ?? "off"}>{next ? pc(next.late) : "…"}</em>{hold.imp.length > 1 && <u>{hold.imp.length - 1} taş</u>}{extra > 0 && <u data-tone="bad">+{extra} kabarma</u>}</i>}
          </div>
        )}
      </div>
    </div>
  )
}
