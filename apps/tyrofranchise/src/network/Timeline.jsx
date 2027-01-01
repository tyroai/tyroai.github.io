// Zaman şeridi: ağın 24 ayı tek çizgi. Küre gösterilen gündür; solu mürekkep, sağı ışık. Tabandaki her çubuk bir bayinin açıldığı gün: küre geçtikçe yanar.
import { useEffect, useMemo, useRef } from "react"
import { clamp, curve, day as dayText, linear, month as monthText, monthYear, Orb, useSize } from "@tyro/ui"
import { monthDate, NOW, offsetOf } from "@/state/index.js"
import { dateAt, dayAt, ENDS, FIRST, monthAt } from "./model.js"
import { snapDay } from "./clock.js"

/** `curve` ile aynı eğrinin x'teki yüksekliği: küre çizginin tam üstünde gider */
function riser(p) {
  const n = p.length, dx = [], m = [], t = []
  for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = (p[i + 1][1] - p[i][1]) / (dx[i] || 1e-9) }
  t[0] = m[0]; t[n - 1] = m[n - 2]
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i])
  return (x) => { let i = 0; while (i < n - 2 && p[i + 1][0] < x) i++; const h = dx[i] || 1e-9, u = clamp((x - p[i][0]) / h, 0, 1), a = 1 - u; return p[i][1] * (1 + 2 * u) * a * a + t[i] * h * u * a * a + p[i + 1][1] * u * u * (3 - 2 * u) - t[i + 1] * h * u * u * a }
}
export function Timeline({ clock, data, births, format, onSettle, onToggle }) {
  const [ref, { w, h }] = useSize(), orb = useRef(null), past = useRef(null), next = useRef(null), rods = useRef(null), drag = useRef(false), later = useRef(0)
  const pad = 16, base = h - 21, x = useMemo(() => linear([FIRST, 0], [pad, w - pad]), [w])
  const pts = useMemo(() => {
    const v = data.map((q) => q ?? data.find((z) => z != null) ?? 0), lo = Math.min(...v), hi = Math.max(...v), y = linear([lo, hi === lo ? lo + 1 : hi], [base - 26, 16])
    // Ayın ilk günlerinde son iki nokta üst üste gelir: biri düşer
    return v.map((q, m) => [x(ENDS[m]), y(q)]).filter((p, i, a) => i === a.length - 1 || a[a.length - 1][0] - p[0] > 3)
  }, [data, x, base])
  const d = useMemo(() => (w ? curve(pts) : ""), [pts, w]), rise = useMemo(() => riser(pts), [pts])
  useEffect(() => {
    if (!w) return undefined
    const paint = () => {
      const t = clock.t, px = x(t)
      orb.current.style.transform = `translate3d(${px}px,${rise(px)}px,0)`
      past.current.setAttribute("width", Math.max(0, px)); next.current.setAttribute("x", px)
      for (const el of rods.current.children) { const on = +el.dataset.day <= t; if ((el.dataset.on === "1") !== on) el.dataset.on = on ? "1" : "" }
      ref.current.setAttribute("aria-valuenow", Math.round(monthAt(t))); ref.current.setAttribute("aria-valuetext", `${monthYear(dateAt(t))}, ${format(data[Math.round(monthAt(t))])}`)
    }
    paint()
    return clock.subscribe(paint)
  }, [clock, x, rise, w, births, data, format, ref])
  const to = (e) => { const r = ref.current.getBoundingClientRect(); clock.set(x.invert(e.clientX - r.left)) }
  // Basılı tutulan okta her tekrar bir ay: adım kürenin o anki yerinden değil, gittiği yerden sayılır; adres durunca bir kez yazılır
  const step = (n) => { const m = clamp(Math.round(monthAt(clock.aim)) + n, 0, NOW); clock.to(dayAt(m), 420); clearTimeout(later.current); later.current = setTimeout(() => onSettle(m), 200) }
  useEffect(() => () => clearTimeout(later.current), [])
  const keys = (e) => {
    const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -6, PageUp: 6, Home: -99, End: 99 }[e.key]
    if (k) { e.preventDefault(); step(k) } else if (e.key === " " || e.key === "Enter") { e.preventDefault(); clearTimeout(later.current); onToggle() }
  }
  const marks = useMemo(() => { const out = []; for (let m = 1; m <= NOW; m++) { const dt = monthDate(m), px = x(offsetOf(dt)); if (dt.getMonth() % 3 === 0 && px > 14 && px < w - 12) out.push({ px, text: dt.getMonth() ? monthText(dt) : dt.getFullYear(), year: !dt.getMonth() }) } return out }, [x, w])
  return (
    <div ref={ref} className="ag-time" data-light="ag-zaman" role="slider" tabIndex={0} aria-label="Gösterilen ay" aria-valuemin={0} aria-valuemax={NOW} onKeyDown={keys}
      onPointerDown={(e) => { if (e.button) return; e.preventDefault(); clearTimeout(later.current); e.currentTarget.focus({ preventScroll: true }); drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); to(e) }} onPointerMove={(e) => drag.current && to(e)}
      onPointerUp={(e) => { if (!drag.current) return; drag.current = false; const t = snapDay(clock.t); clock.to(t, 260); onSettle(Math.round(monthAt(t))) }} onPointerCancel={() => { drag.current = false }}>
      {w > 0 && (
        <svg width={w} height={h} aria-hidden="true">
          <defs>
            <clipPath id="ag-past"><rect ref={past} x="0" y="-10" height={h + 20} /></clipPath><clipPath id="ag-next"><rect ref={next} y="-10" width={w} height={h + 20} /></clipPath>
            <linearGradient id="ag-wash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--ty-ink)" }} stopOpacity=".13" /><stop offset="1" style={{ stopColor: "var(--ty-ink)" }} stopOpacity="0" /></linearGradient>
          </defs>
          <g clipPath="url(#ag-past)"><path d={`${d}L${pts.at(-1)[0]} ${base}L${pts[0][0]} ${base}Z`} fill="url(#ag-wash)" /><path className="ag-ink" d={d} /></g>
          <g clipPath="url(#ag-next)"><path className="ag-glow" d={d} /><path className="ag-ahead" d={d} /></g>
          <line x1={pad} x2={w - pad} y1={base + 0.5} y2={base + 0.5} className="ag-base" />
        </svg>
      )}
      <div ref={rods} className="ag-rods" style={{ top: base }}>{w > 0 && births.map((b) => <i key={b.id} data-day={b.opened} style={{ left: x(b.opened), "--h": `${b.tall}px` }} data-tip={`${b.name}, ${b.opened ? dayText(dateAt(b.opened)) : "bugün"}`} />)}</div>
      {marks.map((m) => <span key={m.px} className="ag-mark" data-year={m.year || undefined} style={{ left: m.px }}>{m.text}</span>)}
      <span ref={orb} className="ag-orb"><Orb size={26} follow={false} shadow /></span>
    </div>
  )
}
