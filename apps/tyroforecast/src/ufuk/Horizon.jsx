import { useEffect, useMemo, useRef, useState } from "react"
import { Orb, clamp, compact, day, hideTip, isCalm, lightTarget, linear, month, monthYear, showTip, tipBox, useSize, useSpring, useTheme } from "@tyro/ui"
import { beam, cast, drift, ground, ink, mix, paletteOf, pin, pool, section, smooth, target, timeOf, trace, truth } from "./paint.js"
import { RAY, TONE, frontOf, glassOf, lanesOf, paintSpectrum } from "./spectrum.js"
import { Prism, RayEnds, usePrismClock } from "./Prism.jsx"
import { Stones } from "./Stones.jsx"
export { alpha } from "./paint.js"

/**
 * Ufuk: geçmiş kâğıda dökülmüş mürekkep, bugün küre, gelecek kürenin ışığı. Işık demeti yüzlerce olası yoldan oluşur:
 * telin sıklaştığı yer olasıdır, dağıldığı yer belirsiz. Küre geçmişe sürüklenince ışık oradan çıkar ve gerçek satış
 * ışığın içinden geçer (tahminin sınavı). Tayf açılınca kürenin önüne cam gelir, ışık katmanlarına ayrılır.
 *
 * past { weeks, v } · run (`at` haftasından başlar) · other (gümüş demet) · at (kürenin haftası) · actual: ışığın içinden geçen gerçek
 * back/ahead: iki yana kaç hafta · format(v) · goal: hedef çizgisi · hover/onHover: mutlak hafta (tip: false verilirse kutu çıkmaz)
 * locks: kilitli aylar [{ key, label, a, b }] (mutlak hafta): zemin çizgisi orada mürekkeptir, kollar o ayı oynatmaz
 * events: takvim ve olay taşları (w.stones) · stones: { onMove, onDrop, onPick, onAdd, picked, tip } verilirse taşlar elle tutulur
 * prism: { layers, was (planın katmanları), totals: { key: ₺ }, format, focus, onFocus, onClose } verilirse tayf açılır
 */
export function Horizon({ past, run, other, at, onAt, actual, back: backRaw = 60, ahead = 52, format = compact, events = [], stones, hover, onHover, tip = true, pad = { top: 88, bottom: 92, left: 0, right: 0 }, goal, locks = [], prism }) {
  const [ref, { w, h }] = useSize(), cv = useRef(null), drag = useRef(null), [theme] = useTheme(), dark = theme === "dark"
  const [reveal, setReveal] = useState(isCalm() ? 1 : 0), [held, hold] = useState(null), [openTo, setOpen] = useState(1)
  // Tayfın saati: önce cam gelir (s), sonra renk dalgası sağa yürür (wave)
  const clock = usePrismClock(!!prism), s = smooth(clock / 0.36), wave = Math.max(0, (clock - 0.24) / 0.76), last = useRef(null)
  if (prism) last.current = prism
  const px = clock > 0 ? last.current : null, small = w < 600, size = small ? 64 : w > 1500 ? 150 : 128, gap = s * (small ? 126 : w > 1500 ? 290 : 236), tail = s * (small ? 82 : 116)
  const [open] = useSpring([openTo], { stiffness: 210, damping: 24 })
  useEffect(() => { if (!prism) setOpen(1) }, [!prism]) // eslint-disable-line
  const back = Math.round(mix(Math.round(backRaw), Math.max(small ? 7 : 12, backRaw * 0.4), s) * 4) / 4

  // Dikey ölçek yumuşak değişir; ışık demeti titremez
  const dom = useMemo(() => {
    const a = past.v.slice(Math.max(0, at - Math.round(backRaw)), at), k = Math.min(ahead + 2, run.hi.length), cut = (v) => v?.slice(0, k) ?? [], all = [...a, ...cut(run.hi), ...cut(other?.hi), ...cut(actual), ...cut(goal)]
    return [Math.min(...a, ...cut(run.lo), ...cut(actual)) * 0.62, Math.max(...all) * 1.06]
  }, [past, run, other, at, backRaw, ahead, actual, goal])
  const [y0, y1] = useSpring(dom, { stiffness: 120, damping: 22 })
  const [foot] = useSpring([pad.bottom], { stiffness: 190, damping: 26 }), inner = { ...pad, right: pad.right + tail }, base = h - foot
  const x = useMemo(() => timeOf({ w, at, back, ahead, pad: inner, gap }), [w, at, back, ahead, pad.left, inner.right, gap]) // eslint-disable-line
  const y = useMemo(() => linear([y0, y1], [base, pad.top]), [y0, y1, base, pad.top])
  useEffect(() => {
    if (isCalm() || !w) return undefined
    let id; const t0 = performance.now()
    const f = (t) => { const p = Math.min(1, (t - t0) / 1250); setReveal(1 - (1 - p) ** 3); if (p < 1) id = requestAnimationFrame(f) }
    id = requestAnimationFrame(f)
    return () => cancelAnimationFrame(id)
  }, [w > 0]) // eslint-disable-line
  const orb = { x: x.ox, y: y(past.v[at - 1] ?? run.mid[0]) }
  const roof = small ? pad.top : Math.min(pad.top, 76), rays = useMemo(() => px && h > 0 && lanesOf(px.layers, px.was, Math.min(ahead, px.layers[0].v.length), roof, base, small ? { gap: 14, min: 32 } : undefined), [px?.layers, px?.was, ahead, roof, base, small, h]) // eslint-disable-line
  const glass = px && glassOf(orb, gap, size, open, roof, base), inside = hover != null && hover >= at && hover - at < Math.min(ahead, run.mid.length)

  useEffect(() => {
    const el = cv.current
    if (!el || !w || !h) return
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr)
    if (el.width !== W || el.height !== H) { el.width = W; el.height = H }
    const g = el.getContext("2d"), c = paletteOf(el, theme), scene = { g, w, h, at, back, ahead, x, y, base, top: pad.top, orb, dark, c, reveal, quiet: s }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
    ground(scene, [y0, y1], format, run, events.some((e) => (e.kind === "kampanya" || e.kind === "zam") && x(e.week) < w && x(e.week + Math.max(1, e.len)) > w - 60)); pool(scene)
    for (const ev of events) if (ev.week + ev.len > at && !ev.past && !ev.off) cast(scene, { ...ev, on: held === ev.id || stones?.picked === ev.id }, mix(y(run.mid[clamp(Math.round(ev.week - at), 0, run.mid.length - 1)]) + 10, rays ? (rays.lanes.find((l) => l.key === RAY[ev.kind])?.y ?? roof) : roof, s))
    if (s < 1) {
      const dim = { ...scene, reveal: reveal * (1 - s) }
      if (at - 52 > 0) trace(dim, past.v.slice(at - 52, at - 52 + ahead), { dash: [1.5, 5], tone: c.ink4, a: 0.5, width: 1.5, from: 1 })
    }
    const front = px ? frontOf(wave, glass?.x ?? orb.x, w) : 0, veil = px && wave > 0 ? front : 0
    if (other && s < 1) { g.save(); g.globalAlpha = 1 - s; beam(scene, other, [c.ink4, c.ink4, c.ink4], { strong: false, n: 70 }); g.restore() }
    beam(scene, run, [c.hi, c.light, c.core], { front: veil })
    if (other && s < 1) { g.save(); g.globalAlpha = 1 - s; drift(scene, run, other); g.restore() }
    if (goal && s < 1) target({ ...scene, reveal: reveal * (1 - s) }, goal, run.mid, inside)
    ink(scene, past.v, dpr)
    if (rays && wave > 0) paintSpectrum(scene, rays, { wave, open, glass, focus: px.focus, hover: inside && clock > 0.97 ? hover - at : null, mid: run.mid })
    truth(scene, actual, dpr)
    if (inside) { if (!px) section(scene, run, hover) } else if (hover != null && hover < at && past.v[hover] !== undefined) pin(scene, hover, y(past.v[hover]))
  })

  // Haftanın kutusu: tarih, beklenen, aralık, geçen yıl (tayfta: katmanlar)
  useEffect(() => {
    if (!tip || hover == null || !w || drag.current) { hideTip(); return undefined }
    const i = hover - at, r = ref.current.getBoundingClientRect(), when = past.weeks[hover] ?? run.weeks[i], ly = past.v[hover - 52]
    if (!when || i >= run.mid.length) { hideTip(); return undefined }
    let rows, top
    if (i < 0) { if (past.v[hover] === undefined) return undefined; rows = [["Satış", format(past.v[hover]), "var(--ty-ink)"], ...(ly ? [["Geçen yıl", format(ly)]] : [])]; top = y(past.v[hover]) }
    else if (px) { rows = [...rays.lanes].reverse().map((l) => [l.label, format(l.v[i]), TONE[l.key]]).concat([["Beklenen", format(run.mid[i]), "var(--ty-light)"]]); top = small ? roof : roof + 66 }
    else { rows = [["Beklenen", format(run.mid[i]), "var(--ty-light)"], ["Aralık", `${format(run.lo[i])} – ${format(run.hi[i])}`], ...(actual?.[i] != null ? [["Gerçek", format(actual[i]), "var(--ty-ink)"]] : goal?.[i] ? [["Hedef", format(goal[i])]] : []), ...(ly ? [["Geçen yıl", format(ly)]] : [])]; top = small ? y(run.hi[i]) - 22 : pad.top + 18 }
    const side = px ? (hover - at > ahead * 0.55 ? -118 : 118) : 0
    showTip(r.left + x(hover + 0.5) + side, r.top + top, tipBox(`${day(when)} haftası`, rows))
    return undefined
  }, [hover, at, !!px, run, w]) // eslint-disable-line
  useEffect(() => () => hideTip(), [])

  // Işık tut: "bugun", "gelecek" ve gelecekteki her taş (taşın kendisi ile ışıkta açtığı iz bir arada)
  useEffect(() => {
    const at2 = (f) => () => { const b = ref.current?.getBoundingClientRect(); return b?.width ? f(b) : null }
    const off = [lightTarget("bugun", at2((b) => ({ left: b.left + orb.x - 24, top: b.top + orb.y - 24, width: 48, height: 48 }))), lightTarget("gelecek", at2((b) => ({ left: b.left + orb.x - 26, top: b.top + pad.top - 30, width: w - orb.x + 14, height: base - pad.top + 24 }))), lightTarget("taslar", at2((b) => ({ left: b.left + x.start, top: b.top + base - 30, width: w - x.start - 10, height: 54 }))),
      ...events.filter((e) => !e.past && e.week >= at && e.week < at + ahead - 1).map((e) => lightTarget(`olay-${e.id}`, at2((b) => { const i = clamp(Math.round(e.week - at), 0, run.mid.length - 1), a = x(e.week), wide = Math.max(28, x(e.week + e.len) - a), top = px ? base - 26 : y(run.hi[i]) - 6; return { left: b.left + a - 6, top: b.top + top, width: wide + 12, height: base + 22 - top } })))]
    return () => off.forEach((f) => f())
  })
  const months = useMemo(() => {
    const out = [], wide = x.per * 4.345, every = wide > 40 ? 1 : wide > 21 ? 2 : 3
    for (let i = Math.ceil(at - back); i < at + ahead; i++) {
      const d = past.weeks[i] ?? run.weeks[i - at] ?? past.next?.[i - past.weeks.length], q = x(i)
      if (!d || d.getDate() > 7 || d.getMonth() % every || q < 22 || q > w - inner.right - (small ? 8 : 16)) continue
      out.push({ x: q, d, year: d.getMonth() === 0 })
    }
    return out
  }, [x, at, back, ahead, w, past, run, inner.right, small])
  const weekAt = (e) => { const b = ref.current.getBoundingClientRect(), q = e.clientX - b.left, i = q > w - inner.right ? null : x.invert(q); return i == null ? null : Math.floor(i) }
  // Parmak: dokunulan haftanın kutusu açılır, kayarken izler, kalkınca durur. Aynı haftaya ikinci dokunuş, dışarısı ya da kaydırma kapatır
  const finger = useRef(null), touched = (e) => e.pointerType === "touch"
  const down = (e) => { if (!touched(e) || !e.isPrimary || e.target.closest("button, .uf-rail, .uf-glass")) return; const i = weekAt(e); finger.current = { x: e.clientX, again: hover != null && i != null && Math.abs(i - hover) < 2 }; if (!finger.current.again) onHover?.(i) }
  const lift = (e) => { const d = finger.current; finger.current = null; if (d?.again && Math.abs(e.clientX - d.x) < 8) onHover?.(null) }
  useEffect(() => {
    if (hover == null || !onHover) return undefined
    const out = (e) => { if (e.pointerType === "touch" && !ref.current?.contains(e.target)) onHover(null) }, roll = () => { if (!finger.current) onHover(null) }
    document.addEventListener("pointerdown", out, true); document.addEventListener("scroll", roll, true)
    return () => { document.removeEventListener("pointerdown", out, true); document.removeEventListener("scroll", roll, true) }
  }, [hover != null]) // eslint-disable-line
  const move = (e) => { const d = drag.current; if (d) onAt(clamp(Math.round(d.at + (e.clientX - d.x) / x.per), 90, past.v.length)) }
  const drop = () => { drag.current = null }
  return (
    <div ref={ref} className="uf" onPointerDown={down} onPointerUp={lift} onPointerCancel={(e) => { finger.current = null; if (touched(e)) onHover?.(null) }} onPointerMove={(e) => { if (!touched(e)) onHover?.(e.buttons && e.pointerType === "mouse" ? null : weekAt(e)); else if (finger.current && !(finger.current.again && Math.abs(e.clientX - finger.current.x) < 8)) onHover?.(weekAt(e)) }} onPointerLeave={(e) => { if (!touched(e)) onHover?.(null) }}>
      <canvas ref={cv} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      {months.map((m) => <span key={+m.d} className="uf-month" data-year={m.year || undefined} style={{ left: m.x, top: base + 27 }}>{m.year ? m.d.getFullYear() : month(m.d)}</span>)}
      {w > 0 && locks.map((m) => { const a = Math.max(x(m.a), x(at)), b = Math.min(x(m.b), w - tail); return b - a > 3 && <span key={m.key} className="uf-lock" data-tip={m.label} style={{ left: a, width: b - a, top: base }} /> })}
      {w > 0 && <Stones stones={events} x={x} base={base} w={w - tail} now={at} free={!!stones?.onMove} onHover={hold} {...stones} />}
      {rays && s > 0 && <RayEnds lanes={rays.lanes} k={rays.k} totals={px.totals} format={px.format ?? format} show={smooth((wave - 0.55) / 0.4) * smooth(open * 1.4)} focus={px.focus} onFocus={px.onFocus} width={tail} tones={TONE} space={small ? 30 : 34} />}
      {w > 0 && (
        <button type="button" className="uf-orb" style={{ left: orb.x, top: orb.y }} aria-label={`Tahminin çıkış noktası: ${monthYear(past.weeks[Math.min(at, past.weeks.length) - 1])}`} data-tip={onAt && at === past.v.length ? "Geçmişe sürükle" : undefined}
          onPointerDown={onAt && ((e) => { e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); hideTip(); drag.current = { x: e.clientX, at }; e.currentTarget.setPointerCapture(e.pointerId) })} onPointerMove={onAt && move} onPointerUp={drop} onPointerCancel={drop} onDoubleClick={() => onAt?.(past.v.length)}
          onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1, PageUp: -4, PageDown: 4, Home: -999, End: 999, Escape: 999 }[e.key]; if (d && onAt && (e.key !== "Escape" || at < past.v.length)) { e.preventDefault(); onAt(clamp(at + d, 90, past.v.length)) } }}>
          <Orb size={40} shadow />
          {at < past.v.length && <span className="uf-when">{day(past.weeks[at])}</span>}
        </button>
      )}
      {px && <Prism glass={glass} show={s} open={open} onOpen={setOpen} onClose={() => px.onClose?.()} />}
    </div>
  )
}
