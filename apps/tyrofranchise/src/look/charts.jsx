// Okunur grafikler: seyir, sıralı çubuk, ay sütunları, köprü, gün tablosu. Hepsi fareyle değer söyler, renk yalnız işaret eder.
import { useState } from "react"
import { money, month, useSize } from "@tyro/ui"
import { axis, bend, marks } from "@tyro/ui/look.jsx"
import { monthDate } from "@/state/index.js"

/** Küçük seyir: son nokta işaretli */
export function Trend({ data, w = 84, h = 26, tone, fill }) {
  const v = data.length > 1 ? data : [0, 0], lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1, p = v.map((x, i) => [2 + (i / (v.length - 1)) * (w - 6), h - 3 - ((x - lo) / r) * (h - 7)]), up = v[v.length - 1] >= v[0], c = tone ?? (up ? "var(--fv-pos)" : "var(--fv-neg)"), end = p[p.length - 1]
  return <svg className="fr-seyir" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">{fill && <path d={`${bend(p)}L${end[0]} ${h}L2 ${h}Z`} style={{ fill: c, stroke: "none", opacity: 0.1 }} />}<path d={bend(p)} style={{ stroke: c }} /><circle cx={end[0]} cy={end[1]} r="2.600" fill={c} /></svg>
}
export const Bar = ({ v, tone }) => <i className="fr-cubuk" style={tone ? { "--tone": tone } : undefined}><u style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /></i>

/**
 * Ay sütunları. months: [{ m, parts: [alt, üst], was, live }] · tones: [renk…] · on: seçili ay · was: geçen yılın çentiği
 * card(i): sütunun üstündeki küçük kart
 */
export function Columns({ months, tones, on, onPick, f = money, card, label, half }) {
  const [ref, { w: g, h: y }] = useSize(), [hot, setHot] = useState(null), L = 62, R = 10, B = 26, T = 14, sumOf = (x) => x.parts.reduce((s, v) => s + Math.max(0, v), 0), top = Math.max(...months.map((x) => Math.max(sumOf(x), x.was ?? 0)), 1) * 1.05, step = (g - L - R) / months.length, X = (i) => L + (i + 0.5) * step, Y = (v) => T + (1 - v / top) * (y - T - B), w = Math.min(34, step * 0.6), read = axis(f), at = hot ?? on, i0 = at == null ? -1 : months.findIndex((x) => x.m === at)
  return (
    <div ref={ref} className="fr-sut" onMouseLeave={() => setHot(null)}>{g > 0 && y > 40 && <>
      <svg width={g} height={y} role="img" aria-label={label}>
        {i0 >= 0 && <rect x={X(i0) - step / 2 + 1.5} width={step - 3} y={4} height={y - 8} rx="10" fill="var(--fv-wash)" />}
        {marks(top, 4).map((v) => <g key={v}><line x1={L} x2={g - R} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 9} y={Y(v) + 4} textAnchor="end" className="fv-eks">{read(v)}</text></g>)}
        {months.map((x, i) => { let base = 0; const d = monthDate(x.m), n = x.parts.length; return <g key={x.m} opacity={half && i === months.length - 1 ? 0.55 : 1}>
          {x.parts.map((v, k) => { const a = base, b = (base += Math.max(0, v)), last = x.parts.slice(k + 1).every((z) => z <= 0), q = Y(a) - Y(b) - (k ? 2 : 0); return q > 0.5 && <path key={k} data-i={k} fill={tones[k]} d={last ? `M${X(i) - w / 2} ${Y(a) - (k ? 2 : 0)}v${-Math.max(0, q - 4)}q0-4 4-4h${w - 8}q4 0 4 4v${Math.max(0, q - 4)}Z` : `M${X(i) - w / 2} ${Y(a) - (k ? 2 : 0)}h${w}v${-q}h${-w}Z`} /> })}
          {x.was != null && <line x1={X(i) - w / 2 - 3} x2={X(i) + w / 2 + 3} y1={Y(x.was)} y2={Y(x.was)} className="fr-gecen" />}
          {(step > 30 || (i - months.length + 1) % Math.ceil(30 / step) === 0) && <text x={X(i)} y={y - 8} textAnchor="middle" className="fv-eks" data-on={i === i0 || undefined}>{d.getMonth() === 0 && i ? d.getFullYear() : month(d)}</text>}{n === 0 && null}</g> })}
      </svg>
      <div className="fv-hits" style={{ left: L, right: R }}>{months.map((x) => <button key={x.m} type="button" aria-pressed={x.m === on} aria-label={`${month(monthDate(x.m), true)} ${monthDate(x.m).getFullYear()}: ${f(sumOf(x))}`} onMouseEnter={() => setHot(x.m)} onFocus={() => setHot(x.m)} onBlur={() => setHot(null)} onClick={() => onPick?.(x.m)} />)}</div>
      {card && hot != null && i0 >= 0 && <div className="fv-balon" data-sol={X(i0) > g * 0.6 || undefined} style={{ left: X(i0), top: 12, pointerEvents: "none" }}>{card(months[i0])}</div>}
    </>}</div>
  )
}
/** Köprü: [{ label, v, kind: "tam" | "art" | "az", tone, tip }] soldan sağa birikir; tam olan yerden başlar */
export function Bridge({ steps, f = money, onPick, label, from = 0 }) {
  const [ref, { w: room, h: y }] = useSize(), L = 8, R = 8, B = 42, T = 26, g = room && Math.max(room, steps.length * 74)
  let run = 0
  const bars = steps.map((s) => { if (s.kind === "tam") { run = s.v; return { ...s, a: 0, b: s.v } } const a = run; run += s.kind === "az" ? -Math.abs(s.v) : Math.abs(s.v); return { ...s, a: Math.min(a, run), b: Math.max(a, run) } }), top = Math.max(...bars.map((b) => b.b), 1), lo = from * Math.min(...bars.map((b) => (b.kind === "tam" ? b.b : b.a))), step = (g - L - R) / bars.length, w = Math.min(92, step * 0.62), X = (i) => L + (i + 0.5) * step, Y = (v) => T + (1 - (Math.max(v, lo) - lo) / (top - lo || 1)) * (y - T - B)
  return (
    <div ref={ref} className="fr-sut" data-kay={g > room || undefined}>{g > 0 && y > 60 && <svg width={g} height={y} role="img" aria-label={label}>
      <line x1={L} x2={g - R} y1={Y(lo)} y2={Y(lo)} stroke="var(--ty-line-2)" />
      {bars.map((b, i) => { const q = Math.max(3, Y(b.a) - Y(b.b)), t = Y(b.b), end = b.kind === "az" ? b.a : b.b; return <g key={b.label} onClick={onPick && (() => onPick(b))} style={onPick && { cursor: "pointer" }} data-tip={b.tip}>
        <rect x={X(i) - w / 2} y={t} width={w} height={q} rx="6" fill={b.tone ?? (b.kind === "tam" ? "var(--fv-past)" : b.kind === "art" ? "var(--fv-pos)" : "var(--fv-neg)")} />
        {b.kind === "tam" && lo > 0 && <path d={`M${X(i) - w / 2 - 4} ${Y(lo) - 17}l${w / 4 + 2} 6 ${w / 4 + 2} -6 ${w / 4 + 2} 6 ${w / 4 + 2} -6`} fill="none" stroke="var(--ty-paper)" strokeWidth="4" />}
        {i < bars.length - 1 && <line x1={X(i) + w / 2 + 2} x2={X(i + 1) - w / 2 - 2} y1={Y(end)} y2={Y(end)} stroke="var(--ty-ink-4)" strokeDasharray="2 4" />}
        <text x={X(i)} y={t - 8} textAnchor="middle" fontSize="12.500" fontWeight="560" fill="var(--ty-ink)">{b.kind === "art" ? "+" : b.kind === "az" ? "−" : ""}{f(Math.abs(b.v))}</text>
        <text x={X(i)} y={y - 22} textAnchor="middle" className="fv-eks" style={{ fill: "var(--ty-ink-2)" }}>{b.label}</text>{b.note && <text x={X(i)} y={y - 7} textAnchor="middle" className="fv-eks" fontSize="11">{b.note}</text>}</g> })}
    </svg>}</div>
  )
}
