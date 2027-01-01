// Merceğin iki küçük aleti: yedi bölgenin tepeleri ve ürünün kendi mevsim kadranı.
import { useMemo } from "react"
import { Icon, day, go, month, pct, slug, useReveal, useSize, useTheme } from "@tyro/ui"
import { Up } from "../look/parts.jsx"
import { ALL, H, HERE, N, fmt, notches, seriesOf, signed } from "../state/index.js"
import { iconOf } from "../ufuk/Stones.jsx"

/** Yumuşak tepe */
const hump = (t) => (Math.abs(t) >= 1 ? 0 : (1 - t * t) ** 2)
const SHORT = { "Güneydoğu Anadolu": "G. Doğu", "Doğu Anadolu": "Doğu", "İç Anadolu": "İç And." }

/** Bölgeler: ürünün satışı nerede. Yükseklik pay, ışık artan, mürekkep düşen */
export function Places({ w, code, region, unit, months, onPick }) {
  const list = w.regions(unit, months, { code }), [ref, { w: W }] = useSize(), up = useReveal(800, W > 0 ? 1 : 0), f = fmt(unit), high = 78, max = Math.max(...list.map((r) => r.share)), cell = W / list.length
  const shape = (q, s) => { const c = (q + 0.5) * cell, k = cell * 0.74; let d = `M${c - k} ${high}`; for (let i = 0; i <= 28; i++) { const u = -1 + i / 14; d += `L${(c + u * k).toFixed(1)} ${(high - hump(u) * s * (high - 14) * up).toFixed(1)}` } return `${d}Z` }
  return (
    <section ref={ref} className="le-places" role="group" aria-label="Bölge payları">
      {W > 0 && <svg width={W} height={high} aria-hidden="true">
        <defs>{list.map((r, i) => { const k = Math.min(1, Math.abs(r.pulse) / 0.27) ** 0.85, tone = r.pulse >= 0 ? `color-mix(in oklab, var(--ty-light) ${Math.round(34 + 66 * k)}%, var(--ty-paper))` : `color-mix(in oklab, var(--ty-ink) ${Math.round(26 + 74 * k)}%, var(--ty-paper))`; return <linearGradient key={r.region} id={`le-${code}-${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={tone} /><stop offset="1" stopColor={tone} stopOpacity=".12" /></linearGradient> })}</defs>
        {list.map((r, i) => <path key={r.region} d={shape(i, r.share / max)} fill={`url(#le-${code}-${i})`} opacity={region && region !== r.region ? 0.28 : 1} />)}
      </svg>}
      <div>{list.map((r) => <button key={r.region} type="button" aria-pressed={region === r.region} aria-label={`${r.region}, ${pct(r.share)}`} data-tip={`${r.region} · ${f(r.value)} · son 13 hafta ${signed(r.pulse, 0)}`} onClick={() => onPick(r.region)}><b>{pct(r.share)}</b><span>{SHORT[r.region] ?? r.region}</span><Up v={r.pulse} d={0} /></button>)}</div>
    </section>
  )
}

/** Mevsim kadranı: önümüzdeki 52 hafta, her hafta bir ışın; içteki mürekkep iz geçen yıl. Basınca Mevsim açılır */
export function Dial({ w, sel, family, unit }) {
  useTheme()
  const f = fmt(unit), R = 74, r0 = 31, up = useReveal(900, 1)
  const d = useMemo(() => {
    const next = w.weekly(sel, unit), { v } = seriesOf(sel, unit), { year } = HERE, at = (date) => { const a = new Date(date.getFullYear(), 0, 1); return Math.min(0.999, (date - a) / 31557600000) }, rays = Array.from({ length: Math.min(52, H) }, (_, i) => ({ t: at(ALL[N + i]), v: next[i], last: v[N + i - 52], i }))
    const peak = rays.reduce((a, b) => (b.v > a.v ? b : a))
    return { rays: rays.sort((a, b) => a.t - b.t), max: Math.max(...rays.flatMap((q) => [q.v, q.last])), peak, year, marks: notches(year), feasts: ["ramazan", "bayram", "kurban"].map((k) => w.holiday(k, sel, unit)).filter(Boolean) }
  }, [w, sel.code, sel.region, unit]) // eslint-disable-line
  const xy = (t, r) => [R + 12 + Math.sin(t * 2 * Math.PI) * r, R + 12 - Math.cos(t * 2 * Math.PI) * r], len = (v) => r0 + (R - r0) * (v / d.max) * up, worst = Math.max(...d.feasts.map((x) => Math.abs(x.pct)), 0.01)
  const open = () => go("mevsim", { aile: slug(family), gorunum: "saat", ...(sel.region && { bolge: slug(sel.region) }) })
  return (
    <section className="le-season">
      <button type="button" className="le-dial" aria-label="Mevsimde aç" data-tip={`Zirve ${day(ALL[N + d.peak.i])} haftası, ${f(d.peak.v)}`} onClick={open}>
        <svg width={R * 2 + 24} height={R * 2 + 24} aria-hidden="true">
          {d.marks.map((q) => { const [x, y] = xy(q.a, R + 6), [x2, y2] = xy(q.b, R + 6); return <path key={q.id} d={`M${x} ${y}A${R + 6} ${R + 6} 0 0 1 ${x2} ${y2}`} fill="none" stroke="var(--ty-ink-4)" strokeWidth="3.5" strokeLinecap="butt" /> })}
          {d.rays.map((q) => { const [x, y] = xy(q.t, r0), [x2, y2] = xy(q.t, len(q.v)); return <line key={q.i} x1={x} y1={y} x2={x2} y2={y2} stroke={q.i === d.peak.i ? "var(--ty-light)" : `color-mix(in oklab, var(--ty-light) ${Math.round(20 + 70 * (q.v / d.max) ** 3)}%, var(--ty-light-hi))`} strokeWidth={q.i === d.peak.i ? 5 : 3.4} strokeLinecap="round" /> })}
          <path d={`M${d.rays.map((q) => xy(q.t, len(q.last)).map((n) => n.toFixed(1)).join(" ")).join("L")}Z`} fill="none" stroke="var(--ty-ink)" strokeWidth="1" strokeLinejoin="round" opacity=".55" />
        </svg>
        <span><b>{month(ALL[N + d.peak.i])}</b></span>
      </button>
      <ul>{d.feasts.map((x) => <li key={x.key} data-tip={`${day(x.from)} – ${day(x.to)}, ${f(Math.abs(x.v))} ${x.v < 0 ? "eksik" : "fazla"}`}><Icon of={iconOf({ stone: x })} size={14} /><span>{x.label}</span><i><em style={{ width: `${(Math.abs(x.pct) / worst) * 100}%` }} /></i><b>{signed(x.pct, 0)}</b></li>)}</ul>
    </section>
  )
}
