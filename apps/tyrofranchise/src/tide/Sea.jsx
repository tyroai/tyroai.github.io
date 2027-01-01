import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react"
import { clamp, day as dayText, hideTip, isCalm, lightTarget, money, num, Orb, pct, showTip, sum, tipBox, usePhone, useSize, useSpring, useTheme } from "@tyro/ui"
import { dateOf, GRACE, riskCluster, SWELL, useSel } from "@/state/index.js"
import { FROM, peakOf, pour, swells, TO, warp, within } from "./field.js"
import { place, sketch } from "./sketch.js"
import { createWater, rgb } from "./water.js"

const GAP = 46 // kesitte en dolu günün yüksekliği (px)
const span = (a, b) => (a === b ? dayText(dateOf(a)) : `${dayText(dateOf(a))} – ${dayText(dateOf(b))}`)

/**
 * Gelgit: kıyının canlı maketi. Kürenin solu kum, sağı gelen dalgalar.
 * items · shore (coast) · threshold (en az risk) · range [ilk, son gün] · ahead (kürenin günü) · picked (Set) · nets (seçili öbekler) · day (seçili gün)
 * onPick(satırlar | null, gün?) · onAhead(gün) · goal: damlaların uçacağı öğenin seçicisi. ref: { lift(satırlar) }
 */
/** Ağ: çizilen halka; düz bir çekişse iki ucu köşe sayan dikdörtgen */
const netOf = (q) => {
  const [a, b] = [q[0], q[q.length - 1]], xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), room = Math.max(1, (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)))
  const area = Math.abs(q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1] }, 0)) / 2
  return area / room > 0.2 ? q : [a, [b[0], a[1]], b, [a[0], b[1]]]
}
export const Sea = forwardRef(function Sea({ items, shore, threshold = 0, range, ahead, picked, nets, day, onPick, onAhead, goal, names = 4 }, api) {
  const [box, { w, h }] = useSize(), glRef = useRef(null), topRef = useRef(null), [theme] = useTheme(), phone = usePhone(), calm = isCalm()
  const [a, b] = useSpring(range, { stiffness: 110, damping: 22 }), [float, setFloat] = useState(null), orbAt = float ?? ahead, wet = useSpring(orbAt, { stiffness: 150, damping: 20 })
  const st = useRef({ flood: calm ? 1 : 0, sel: 0, hover: null, lasso: null, drops: [], ver: 0, cur: null, day: null, mix: 1, raf: 0, scale: 1, pace: 16, run: false }).current
  const press = useRef(null), [cursor, setCursor] = useState(null), [over, setOver] = useState(null)

  const geo = useMemo(() => {
    const L = phone ? h : w, lead = phone ? 118 : 34, tail = phone ? 122 : 0, pd = Math.max(1, (L - lead - tail) / (b - a)), face = phone ? w - 10 : h - 106
    return { phone, pd, now: lead - a * pd, top: phone ? 52 : 138, low: face - (phone ? 66 : 122), bot: face - (phone ? 46 : 78), face }
  }, [w, h, a, b, phone])
  const water = useMemo(() => pour(items, shore, { threshold, picked }), [items, shore, threshold, picked])
  const peak = useRef(0); if (!peak.current) peak.current = peakOf(water.day)
  const groups = useMemo(() => swells(items, shore, threshold), [items, shore, threshold])
  const at = useMemo(() => new Map(items.map((r) => [r.id, place(r, shore, geo)])), [items, shore, geo])
  const owner = useMemo(() => { const m = new Map(); groups.forEach((s) => s.items.forEach((r) => m.set(r.id, s))); return m }, [groups])

  // Seçim merceğin altında kalıyorsa maket sola kayar
  const slide = useMemo(() => { if (phone || !picked.size || w < 680) return 0; let x = -1; for (const r of items) if (picked.has(r.id)) x = Math.max(x, at.get(r.id)[0]); return clamp(x + 40 - (w - 418), 0, 410) }, [picked, at, w, phone]) // eslint-disable-line

  // ── Çizim döngüsü: yalnız bir şey değişirken döner ──
  const now = useRef({}); now.current = { w, h, geo, theme, items, at, threshold, picked, nets, day, wet, shore }
  const colors = useMemo(() => {
    if (!glRef.current) return null
    const css = getComputedStyle(glRef.current), v = (n) => css.getPropertyValue(n).trim()
    return { gl: { paper: rgb(v("--ty-paper")), ink: rgb(v("--ty-ink")), light: rgb(v("--ty-light")), hi: rgb(v("--ty-light-hi")) }, pen: { paper: v("--ty-paper"), ink: v("--ty-ink"), ink3: v("--ty-ink-3"), core: v("--ty-light-ink"), light: v("--ty-light"), hi: v("--ty-light-hi"), wash: `rgba(${rgb(v("--ty-light-hi")).map((x) => Math.round(x * 255)).join()},.22)` } }
  }, [theme, w > 0]) // eslint-disable-line
  const paint = (t) => {
    const s = now.current, gap = t - (st.last || t), dt = Math.min(320, gap); st.last = t; st.raf = 0
    if (!s.w || !st.gl || !st.colors) return
    let busy = false
    if (st.flood < 1) { st.life = (st.life ?? 0) + dt / 1300; st.flood = Math.min(1, st.life); busy = true }
    if (st.mix < 1) { st.mix = Math.min(1, st.mix + dt / (calm ? 1 : 900)); const e = 1 - (1 - st.mix) ** 3; for (const [cur, from, to] of [[st.cur, st.from, st.to], [st.day, st.dayFrom, st.dayTo]]) for (let i = 0; i < cur.length; i++) cur[i] = from[i] + (to[i] - from[i]) * e; st.ver++; busy = true }
    const goalSel = s.picked.size ? 1 : 0
    if (Math.abs(goalSel - st.sel) > 0.004) { st.sel += (goalSel - st.sel) * (calm ? 1 : Math.min(1, dt / 110)); busy = true } else st.sel = goalSel
    if (st.drops.length) { const to = aim(); st.drops.forEach((d) => { d.t += dt / d.ms; if (to) { d.tx = to[0]; d.ty = to[1] } }); st.drops = st.drops.filter((d) => d.t < 1); busy = true }
    // Yavaş ekran kartında su seyrelir, hareket akıcı kalır; durunca tam çözünürlükte bir kez daha çizilir
    if (st.run && gap > 0) { st.pace = st.pace * 0.8 + gap * 0.2; if (st.pace > 34) { st.scale = Math.max(0.4, st.scale * 0.8); st.pace = 20 } }
    const full = Math.min(2, devicePixelRatio || 1), dpr = busy ? full * st.scale : full, e = 1 - (1 - st.flood) ** 3, dark = s.theme === "dark"
    st.gl.draw({ w: s.w, h: s.h, dpr, ...s.geo, shore: s.wet + (1 - e) * 16, gain: GAP * (phone ? 0.6 : 1), dark, flood: e, sel: st.sel, colors: st.colors.gl, tex: st.cur, day: st.day, ver: st.ver })
    sketch(topRef.current, { w: s.w, h: s.h, dpr: full, geo: s.geo, shore: s.shore, items: s.items, at: s.at, threshold: s.threshold, picked: s.picked, nets: s.nets, hover: st.hover, lasso: st.lasso, drops: st.drops, color: st.colors.pen, dark, flood: Math.max(0, e * 2 - 1), day: s.day })
    st.run = busy; if (busy) wake()
  }
  const wake = () => { if (!st.raf) st.raf = requestAnimationFrame(paint) }
  useEffect(() => { st.gl = createWater(glRef.current); wake(); return () => { st.gl.free(); st.gl = null; cancelAnimationFrame(st.raf); st.raf = 0; hideTip() } }, []) // eslint-disable-line
  useLayoutEffect(() => { // veri değişince su eski hâlinden yenisine akar
    const day2 = water.day.map((x) => x / peak.current)
    if (!st.cur) { st.cur = water.tex.slice(); st.day = day2 } else { st.from = st.cur.slice(); st.dayFrom = st.day.slice(); st.to = water.tex; st.dayTo = day2; st.mix = 0 }
    st.ver++
  }, [water]) // eslint-disable-line
  useEffect(() => { st.colors = colors; wake() })

  /** Damlaların varacağı yer: mercek açılıp kapanırken rakam da maket de kayar, her karede yeniden bakılır */
  const aim = () => { const el = document.querySelector(goal), base = box.current?.getBoundingClientRect(), r = el?.getBoundingClientRect(); return r && base ? [r.left - base.left + Math.min(r.width * 0.5, 130), r.top - base.top + r.height * 0.5] : null }
  useImperativeHandle(api, () => ({
    /** Kurtarılan abonelikler damla olup rakama uçar */
    lift(rows) {
      const to = aim(); if (!to || calm) return
      const [tx, ty] = to
      const list = rows.slice(0, 70); st.drops.push(...list.map((x, i) => { const p = now.current.at.get(x.id) ?? [w / 2, h / 2]; return { x: p[0], y: p[1], cx: (p[0] + tx) / 2 + (i % 5) * 14 - 28, cy: Math.min(p[1], ty) - 60 - (i % 7) * 12, tx, ty, r: 3 + 5 * Math.sqrt(x.amount / 10400), t: -(i / list.length) * 0.55, ms: 950 } })); wake()
    },
  }), [w, h, goal]) // eslint-disable-line

  // ── Dokunma ──
  const local = (e) => { const r = box.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const logic = ([x, y]) => (phone ? [y, x] : [x, y]), dayAt = (p) => { const [x, y] = logic(p); return Math.round((x - geo.now) / geo.pd + warp(x, Math.min(y, geo.bot))) }
  const near = (p) => { let best = null, d = 22 * 22; for (const r of items) { const q = at.get(r.id), k = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (k < d && owner.has(r.id)) { d = k; best = r } } return best && owner.get(best.id) }
  const inFace = (p) => logic(p)[1] > geo.bot + 6, ofDay = (d) => items.filter((r) => r.due === d && (r.state === "kacti" || r.risk >= threshold))
  const crown = (s) => { const b = box.current.getBoundingClientRect(), q = s.items.map((r) => at.get(r.id)), xs = q.map((p) => p[0]); return [b.left + (Math.min(...xs) + Math.max(...xs)) / 2, b.top + Math.min(...q.map((p) => p[1])) - 8] } // ipucu öbeğin üstünde durur, örtmez
  const tell = (s) => (s ? showTip(...crown(s), tipBox(s.name, [[span(s.from, s.to), `${num(s.items.length)} abonelik`], ["Tutar", money(s.amount)], s.lost ? ["Kaçtı", "geri kazanılabilir"] : ["Kaçabilir", money(s.risk), "var(--ty-light)"]])) : hideTip())
  const tellDay = (e, d) => { const xs = ofDay(d), lost = d < -GRACE; if (d < FROM || d > TO) return hideTip(); showTip(e.clientX, e.clientY, tipBox(dayText(dateOf(d)), xs.length ? [["Abonelik", num(xs.length)], [lost ? "Kaçtı" : "Bekleyen", money(sum(xs, (r) => r.amount))], ...(lost ? [] : [["Kaçabilir", money(sum(xs, (r) => r.amount * r.risk)), "var(--ty-light)"]])] : [["Bekleyen", "yok"]])) }
  const move = (e) => {
    const p = local(e), s = press.current
    if (s) {
      if (!s.moved && Math.hypot(p[0] - s.p[0], p[1] - s.p[1]) < 7) return
      if (!s.moved) { s.moved = true; hideTip(); st.hover = null; setOver(null) }
      if (s.face) { const d = clamp(dayAt(p), FROM, TO); if (d !== s.to) { s.to = d; const lo = Math.min(s.from, d), hi = Math.max(s.from, d), xs = items.filter((r) => r.due >= lo && r.due <= hi && r.risk >= threshold); showTip(e.clientX, e.clientY, tipBox(span(lo, hi), [["Abonelik", num(xs.length)], ["Tutar", money(sum(xs, (r) => r.amount))]])) } } else { const q = st.lasso ??= [s.p], l = q[q.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 4) q.push(p); wake() }
      return
    }
    if (inFace(p)) { if (st.hover) { st.hover = null; setOver(null); wake() } tellDay(e, dayAt(p)); return }
    const hit = near(p); box.current.style.cursor = hit ? "pointer" : "crosshair"
    if (hit !== st.hover) { st.hover = hit; setOver(hit?.id ?? null); wake(); tell(hit) }
  }
  const up = (e) => {
    const s = press.current, p = local(e); press.current = null; hideTip()
    if (!s) return
    if (s.moved && s.face) { const lo = Math.min(s.from, s.to), hi = Math.max(s.from, s.to); onPick(items.filter((r) => r.due >= lo && r.due <= hi && r.risk >= threshold)) } else if (s.moved && st.lasso) { const poly = netOf(st.lasso); st.lasso = null; const got = items.filter((r) => { const q = at.get(r.id); return (r.state === "kacti" || r.risk >= threshold) && within(poly, ...q) }); onPick(got.length ? got : null); wake() } else if (!s.moved) { if (s.face) { const d = dayAt(p); onPick(ofDay(d), d) } else onPick(near(p)?.items ?? null) }
  }
  const down = (e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); const p = local(e); press.current = { p, face: inFace(p), from: clamp(dayAt(p), FROM, TO), to: clamp(dayAt(p), FROM, TO) } }
  const order = useMemo(() => groups.filter((s) => !s.lost).slice(0, 24).sort((x, y) => x.from - y.from || y.risk - x.risk), [groups])
  const key = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (d && order.length) { e.preventDefault(); const i = ((cursor ?? (d > 0 ? -1 : 0)) + d + order.length) % order.length; setCursor(i); st.hover = order[i]; wake() } else if ((e.key === "Enter" || e.key === " ") && cursor != null) { e.preventDefault(); st.hover = null; onPick(order[cursor]?.items ?? null) }
  }

  // ── Küre: şimdi. İleri çekilince deniz ilerler ──
  const grip = useRef(null), along = (e) => { const p = logic(local(e)); return clamp((p[0] - geo.now) / geo.pd, 0, Math.min(TO - 3, b - 1)) }
  const orbMove = (e) => { if (!grip.current) return; e.stopPropagation(); const v = along(e); setFloat(v); if (Math.round(v) !== grip.current.d) { grip.current.d = Math.round(v); onAhead(grip.current.d) } }
  const orbXY = (() => { const x = geo.now + geo.pd * orbAt, y = geo.bot - (phone ? 6 : 12); return phone ? [y, x] : [x, y] })()

  // ── Yazılar: haftalar, bölgeler, en tehlikeli öbekler ──
  const every = b - a > 34 ? 7 : phone ? 3 : 2, ticks = []
  for (let d = Math.ceil(a / every) * every; d <= b; d += every) { const x = geo.now + geo.pd * d; if (d !== 0 && Math.abs(d - orbAt) * geo.pd > 30 && x > (phone ? 128 : 34) && x < (phone ? h - 130 : w - 24)) ticks.push({ d, x }) }
  const prey = useSel(riskCluster) // TYRO'nun gösterdiği öbek: rozeti hep yazılır, ikisi aynı tutarı söyler
  const lit = useMemo(() => {
    const out = [], first = prey && shore.by !== "paket" && groups.find((s) => !s.lost && s.items.some((r) => r.id === prey.ids[0]))
    for (const s of first ? [first, ...groups.filter((x) => x !== first)] : groups) {
      if (s.lost || out.length >= names || s.risk < SWELL || out.some((o) => o.s.lane === s.lane)) continue // bir bayinin adı bir kez, en büyük öbeğinde
      const q = s.items.map((r) => at.get(r.id)), x = (Math.min(...q.map((p) => p[0])) + Math.max(...q.map((p) => p[0]))) / 2, y = Math.min(...q.map((p) => p[1])) - 25, along2 = phone ? y : x
      if (along2 < geo.now - 10 || x < 60 || x > w - (phone ? 70 : 140) || y < 96 || y > h - 150 || out.some((o) => Math.abs(o.x - x) < 104 && Math.abs(o.y - y) < 32)) continue
      out.push({ s, x, y })
    }
    return out
  }, [groups, prey, at, w, h, names, phone, geo, shore.by])
  useEffect(() => lightTarget("gelgit-hafta", () => { const r = box.current?.getBoundingClientRect(); if (!r) return null; const x0 = geo.now - GRACE * geo.pd, len = (GRACE + 7.6) * geo.pd; return phone ? { left: r.left + geo.top, top: r.top + x0, width: geo.face - geo.top, height: len } : { left: r.left + x0, top: r.top + geo.top - 10, width: len, height: geo.face - geo.top + 10 } }), [geo, phone]) // eslint-disable-line
  // Işık haftanın tamamına değil, o öbeğin damlalarına düşer
  useEffect(() => lightTarget("gelgit-obek", () => {
    const r = box.current?.getBoundingClientRect(), q = (prey?.ids ?? []).map((id) => at.get(id)).filter(Boolean)
    if (!r || !q.length) return null
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), pad = 20
    return { left: r.left + Math.min(...xs) - pad, top: r.top + Math.min(...ys) - pad, width: Math.max(...xs) - Math.min(...xs) + pad * 2, height: Math.max(...ys) - Math.min(...ys) + pad * 2 }
  }), [prey, at])
  return (
    <div ref={box} className="gg-sea" tabIndex={0} role="application" aria-label="Gelgit: ok tuşlarıyla öbekten öbeğe geç, Enter ile seç" data-flat={wet > 0.4 || undefined} data-slid={slide > 0 || undefined} style={{ transform: slide ? `translateX(${-slide}px)` : undefined }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null; st.lasso = null; wake() }} onPointerLeave={() => { if (!press.current) { hideTip(); if (st.hover) { st.hover = null; setOver(null); wake() } } }} onKeyDown={key} onBlur={() => { setCursor(null); if (st.hover) { st.hover = null; wake() } }}>
      <canvas ref={glRef} aria-hidden="true" /><canvas ref={topRef} aria-hidden="true" />
      <span className="ty-sr" aria-live="polite">{cursor != null && order[cursor] ? `${order[cursor].name}, ${span(order[cursor].from, order[cursor].to)}, ${order[cursor].items.length} abonelik, ${money(order[cursor].amount)}, kaçma olasılığı ${pct(order[cursor].risk / order[cursor].amount)}` : ""}</span>
      {w > 0 && ticks.map((t) => <time key={t.d} className="gg-tick" data-phone={phone || undefined} style={phone ? { top: t.x, left: 10 } : { left: t.x, top: geo.face + 11 }}>{dayText(dateOf(t.d))}</time>)}
      {w > 0 && !phone && !picked.size && shore.groups.filter((g) => (g.y1 - g.y0) * (geo.low - geo.top) > 15).map((g) => <span key={g.id} className="gg-land" style={{ top: geo.top + ((geo.low - geo.top) * (g.y0 + g.y1)) / 2 }}>{g.label}</span>)}
      {w > 0 && !picked.size && lit.map(({ s, x, y }) => <button key={s.id} type="button" className="gg-name" style={{ left: x, top: y }} onPointerDown={(e) => e.stopPropagation()} data-over={over === s.id || undefined} data-tip={`${span(s.from, s.to)}, kaçabilir`} onPointerMove={(e) => { e.stopPropagation(); if (st.hover !== s) { st.hover = s; setOver(null); hideTip(); wake() } }} onClick={() => onPick(s.items)}>{s.name}<b>{money(s.risk)}</b></button>)}
      {w > 0 && (
        <button type="button" className="gg-orb" style={{ left: orbXY[0], top: orbXY[1] }} data-drag={float != null || undefined} role="slider" aria-label="Bugün: ileri çekince dokunulmazsa ne kaçar" aria-valuemin={0} aria-valuemax={TO - 3} aria-valuenow={ahead} aria-valuetext={dayText(dateOf(ahead))} data-tip={float == null ? "İleri çek: dokunmazsan ne kaçar" : undefined}
          onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); grip.current = { d: ahead } }} onPointerMove={orbMove} onPointerUp={(e) => { e.stopPropagation(); grip.current = null; setFloat(null) }} onPointerCancel={() => { grip.current = null; setFloat(null) }} onDoubleClick={() => onAhead(0)}
          onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 7, PageDown: -7, Home: -99, End: 99 }[e.key]; if (d) { e.stopPropagation(); e.preventDefault(); onAhead(clamp(ahead + d, 0, TO - 3)) } }}>
          <Orb size={phone ? 34 : 42} shadow />{ahead > 0 && <time>{dayText(dateOf(ahead))}</time>}
        </button>
      )}
    </div>
  )
})
