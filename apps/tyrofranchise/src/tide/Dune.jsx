import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react"
import { clamp, day, hideTip, isCalm, money, month as monthText, monthYear, Orb, showTip, tipBox, usePhone, useSize, useTheme } from "@tyro/ui"
import { collections, dateOf, monthDate, monthKey, NOW, offsetOf, PAY_STATES, payments, payRow, useSel } from "@/state/index.js"
import { dayAt, grains, pile, scaleFor, xOf } from "./dune.js"

/**
 * Tahsilat kumulu. picked: açık fişin satırı · slim: mercek açık, kumul yanına sığar · rows: süzülmüş satırlar · all: süzgeç yok mu · month: seçili ay anahtarı
 * ref: { see(satırlar, gün | null) } defterde görünen satırlar kumulda yanar, küre sırtta o güne yürür
 * onDay(gün): küre çekildi · onPick(satır no) · onMonth(anahtar | null)
 */
export const Dune = forwardRef(function Dune({ rows, all, month, picked, slim, onDay, onPick, onMonth }, api) {
  const [box, { w: full, h }] = useSize(), w = full && slim ? full - 408 : full, base = useRef(null), top = useRef(null), orb = useRef(null), phone = usePhone(), [theme] = useTheme(), dark = theme === "dark", calm = isCalm()
  const months = useSel(collections), every = useSel(payments), st = useRef({ raf: 0, t: 1, seen: [], day: 0, hover: -1, grip: false, x: null }).current
  const g = useMemo(() => ({ w, x0: phone ? 14 : 30, x1: w - (phone ? 26 : 46), base: h - (phone ? 46 : 54), room: h - (phone ? 150 : 190) }), [w, h, phone])
  const scale = useMemo(() => (w ? scaleFor(months, g) : 1), [months, g, w]), on = useMemo(() => (all ? null : new Set(rows)), [rows, all])
  const sand = useMemo(() => (w ? pile(every, on, g, scale) : null), [every, on, g, scale, w])
  const index = useMemo(() => (sand ? new Map(Array.from(sand.no, (p, i) => [p, i])) : new Map()), [sand])
  const pens = useMemo(() => { if (!w || !base.current) return null; const css = getComputedStyle(base.current), v = (n) => css.getPropertyValue(n).trim(), c = { hi: v("--ty-light-hi"), light: v("--ty-light"), bad: v("--ty-bad"), ink: v("--ty-ink"), ink3: v("--ty-ink-3"), line: v("--ty-line-2"), paper: v("--ty-paper") }; return { c, s: grains(c, dark, Math.min(2, devicePixelRatio || 1)) } }, [theme, w > 0]) // eslint-disable-line
  const now = useRef({}); now.current = { w: full, h, picked, g, sand, index, pens, phone }

  const begin = (cv, s) => { const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(s.w * dpr), H = Math.round(s.h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H } const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, s.w, s.h); return c }
  const drawBase = (s) => {
    const c = begin(base.current, s), { sand: q, pens: p } = s, e = 1 - (1 - st.t) ** 3, f = st.from
    // Yer: ince bir raf, kumulun sağa düşen gölgesi
    const sh = c.createLinearGradient(0, s.g.base, 0, s.g.base + 22); sh.addColorStop(0, dark ? "rgba(0,0,0,.45)" : "rgba(30,20,40,.075)"); sh.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = sh; c.fillRect(0, s.g.base + 1, s.w, 22)
    c.fillStyle = p.c.line; c.fillRect(0, s.g.base + 1, s.w, 1)
    for (const pass of [0, 1]) for (let i = 0; i < q.n; i++) {
      if (q.on[i] !== pass) continue
      let x = q.x[i], y = q.y[i], r = q.r[i]
      if (e < 1) { const j = f?.get(q.no[i]); if (j) { x = j[0] + (x - j[0]) * e; y = j[1] + (y - j[1]) * e; r = j[2] + (r - j[2]) * e } else { const late = clamp((st.t * 1.9 - (x / s.w) * 0.9) / 1, 0, 1), k = late * late; if (!late) continue; y = q.tone[i] === 2 ? y * k + s.g.base * (1 - k) : -12 + (y + 12) * k } }
      c.drawImage(pass ? (q.tone[i] === 2 ? p.s.bad : q.tone[i] === 1 ? p.s.light : p.s.ink[q.deep[i]]) : p.s.pale, x - r, y - r, r * 2, r * 2)
    }
  }
  const drawTop = (s) => {
    const c = begin(top.current, s), { sand: q, pens: p } = s, put = (i, k, spr) => { const r = Math.max(2.1, q.r[i]) * k; c.drawImage(spr, q.x[i] - r, q.y[i] - r, r * 2, r * 2) }
    if (st.t < 1) return
    c.save(); c.shadowColor = p.c.hi; c.shadowBlur = 12 * Math.min(2, devicePixelRatio || 1)
    for (const no of st.seen) { const i = s.index.get(no); if (i != null) put(i, 1.28, p.s.light) }
    const mine = s.picked == null ? null : s.index.get(s.picked); if (mine != null) put(mine, 2.2, p.s.light)
    c.restore()
    if (st.hover >= 0 && st.hover < q.n) { const i = st.hover; c.strokeStyle = p.c.ink; c.lineWidth = 1.3; c.beginPath(); c.arc(q.x[i], q.y[i], Math.max(3, q.r[i]) + 2.6, 0, 7); c.stroke() }
  }
  const placeOrb = (s, dt) => {
    const goal = clamp(xOf(st.day, s.g), s.g.x0, s.g.x1); if (st.x == null || calm || st.grip) st.x = goal; else st.x += (goal - st.x) * Math.min(1, dt / 90)
    const y = s.sand.crest[clamp(Math.round(st.x), 0, s.sand.crest.length - 1)], size = s.phone ? 15 : 16
    st.y = st.y == null || calm ? y : st.y + (y - st.y) * Math.min(1, dt / 70)
    orb.current.style.transform = `translate(${st.x}px, ${st.y - size}px) translate(-50%, -50%)`; orb.current.setAttribute("aria-valuenow", st.day); orb.current.setAttribute("aria-valuetext", day(dateOf(st.day)))
    return Math.abs(goal - st.x) > 0.3 || Math.abs(y - st.y) > 0.3
  }
  const paint = (t) => {
    const s = now.current, dt = Math.min(240, t - (st.last || t)) || 16; st.last = t; st.raf = 0
    if (!s.w || !s.sand || !s.pens) return
    let busy = false
    if (st.t < 1) { st.t = Math.min(1, st.t + dt / (st.from ? 620 : 1300)); st.dirty = true; busy = true }
    if (st.dirty) { drawBase(s); st.dirty = busy }
    drawTop(s); if (placeOrb(s, dt)) busy = true
    if (busy) wake(); else st.last = 0
  }
  const wake = () => { if (!st.raf) st.raf = requestAnimationFrame(paint) }
  useEffect(() => { // süzgeç değişince taneler yeni yerine akar
    if (!sand) return
    const old = st.sand; st.from = old && old !== sand ? new Map(Array.from(old.no, (p, i) => [p, [old.x[i], old.y[i], old.r[i]]])) : null
    st.t = calm || (old && st.full !== full) ? 1 : 0; st.full = full; st.sand = sand; st.hover = -1; st.dirty = true; wake()
  }, [sand]) // eslint-disable-line
  useEffect(() => { wake() }, [picked]) // eslint-disable-line
  useEffect(() => { st.dirty = true; wake() }, [pens]) // eslint-disable-line
  useEffect(() => () => { cancelAnimationFrame(st.raf); st.raf = 0; hideTip() }, []) // eslint-disable-line
  useImperativeHandle(api, () => ({ see: (list, d) => { st.seen = list; if (d != null && !st.grip) st.day = d; wake() } }), []) // eslint-disable-line

  const local = (e) => { const r = box.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const near = (e) => { if (!sand || st.t < 1) return -1; const [x, y] = local(e); let b = -1, d = 9; for (let i = 0; i < sand.n; i++) { if (Math.abs(sand.x[i] - x) > 12) continue; const k = Math.hypot(sand.x[i] - x, sand.y[i] - y) - sand.r[i] + (sand.on[i] ? 0 : 4); if (k < d) { d = k; b = i } } return b }
  const hover = (e) => { if (st.grip || e.pointerType === "touch") return; const i = near(e); if (i === st.hover) return; st.hover = i; box.current.style.cursor = i >= 0 ? "pointer" : ""; wake(); if (i < 0) return hideTip(); const p = payRow(sand.no[i]), r = box.current.getBoundingClientRect(); showTip(r.left + sand.x[i], r.top + sand.y[i] - 8, tipBox(p.biz, [[`${day(p.date)}, ${p.pkgName}`, money(p.gross)], [p.dealerName, PAY_STATES[p.state].label]])) }
  const drag = (e) => { const d = clamp(dayAt(local(e)[0], g), offsetOf(monthDate(0)), 0); st.day = d; wake(); onDay(d) }
  const monthAt = (d) => { let i = NOW; while (i > 0 && offsetOf(monthDate(i)) > d) i--; return i }
  const label = (m) => (m.m === NOW ? "" : m.m % (phone ? 6 : 3) ? "" : !monthDate(m.m).getMonth() || !m.m ? String(monthDate(m.m).getFullYear()) : monthText(monthDate(m.m))) // ilk ay ve ocaklar yılı söyler
  return (
    <div ref={box} className="gg-dune" data-light="tahsilat-egri" onPointerMove={hover} onPointerLeave={() => { st.hover = -1; hideTip(); wake() }} onClick={(e) => { const i = near(e); if (i >= 0) { hideTip(); onPick(sand.no[i]) } }}>
      <canvas ref={base} aria-hidden="true" /><canvas ref={top} aria-hidden="true" />
      {w > 0 && months.map((m) => { const a = xOf(offsetOf(monthDate(m.m)) - 0.5, g), b = m.m === NOW ? g.x1 + 6 : xOf(offsetOf(monthDate(m.m + 1)) - 0.5, g), k = monthKey(m.m); return (
        <button key={k} type="button" className="gg-moon" aria-pressed={month === k} aria-label={`${monthYear(monthDate(m.m))}, ${money(m.net)}`} style={{ left: a, width: Math.max(8, b - a) }} onClick={(e) => { e.stopPropagation(); hideTip(); onMonth(month === k ? null : k) }}
          onPointerMove={(e) => { e.stopPropagation(); if (e.pointerType === "touch" || st.grip) return; const r = e.currentTarget.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top - 4, tipBox(monthYear(monthDate(m.m)), [["Tahsilat", money(m.gross)], ["İade", `−${money(m.refunded)}`, "var(--ty-bad)"]])) }} onPointerLeave={hideTip}>{label(m)}</button>) })}
      <span ref={orb} className="gg-rider" role="slider" tabIndex={0} aria-label="Defterin baktığı gün" aria-valuemin={offsetOf(monthDate(0))} aria-valuemax={0} aria-valuenow={st.day} aria-valuetext={day(dateOf(st.day))} onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); st.grip = true; hideTip() }} onPointerMove={(e) => { if (!st.grip) return; e.stopPropagation(); drag(e); showTip(e.clientX, box.current.getBoundingClientRect().top + st.y - 30, tipBox(monthYear(dateOf(st.day)), [[day(dateOf(st.day)), money(months[monthAt(st.day)]?.gross ?? 0)]])) }} onPointerUp={() => { st.grip = false; hideTip() }} onPointerCancel={() => { st.grip = false }}
        onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1, PageDown: -30, PageUp: 30, Home: -9999, End: 9999 }[e.key]; if (d) { e.preventDefault(); st.day = clamp(st.day + d, offsetOf(monthDate(0)), 0); wake(); onDay(st.day) } }}><Orb size={phone ? 28 : 32} shadow /></span>
    </div>
  )
})
