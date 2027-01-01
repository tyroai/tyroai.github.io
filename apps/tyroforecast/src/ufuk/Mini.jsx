// Küçük çizimler: aile rafı, taş penceresi ve Sor cevapları aynı malzemeyle (mürekkep, ışık, gümüş) konuşur.
import "./mini.css"
import { useEffect, useId, useMemo, useRef } from "react"
import { Face, NowOrb, Num, clamp, curve, area, linear, month, useReveal, useSize, useTheme } from "@tyro/ui"
import { N, ALL } from "./calendar.js"
import { alpha, paletteOf, soft } from "./paint.js"

/**
 * Mini ufuk: mürekkep, küre, ışık demeti. past (haftalık dizi), run, other (gümüş), at (kürenin haftası), actual (ışığın içinden geçen gerçek)
 * from: dikey ölçeğin tabanı 0…1 (0: sıfırdan) · dim: ışığı söner (seçili olmayan aile)
 */
export function MiniHorizon({ past, run, other, at = N, actual, back = 26, ahead = 52, height = 72, dim = false, n = 26, from = 0.35, label }) {
  const [ref, { w }] = useSize(), cv = useRef(null), [theme] = useTheme(), p = useReveal(900, w > 0 ? 1 : 0)
  useEffect(() => {
    const el = cv.current
    if (!el || !w) return
    const h = height, dpr = Math.min(2, devicePixelRatio || 1), g = el.getContext("2d"), c = paletteOf(el, theme), dark = theme === "dark", end = Math.min(ahead, run.mid.length)
    el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
    const a = past.slice(Math.max(0, at - back), at), top = Math.max(...a, ...run.hi.slice(0, end), ...(other?.hi.slice(0, end) ?? []), ...(actual ?? [])), low = Math.min(...a, ...run.lo.slice(0, end)) * from
    const x = linear([at - back, at + end], [0, w]), y = linear([low, top], [h - 1, 7]), ox = x(at), oy = y(soft(past, at - 1)), edge = ox + (w - ox) * p
    const light = dim ? c.ink4 : c.light, hi = dim ? c.ink4 : c.hi
    // Işığın yeri
    const R = Math.min(h * 0.42, w * 0.3, Math.max(14, h - oy + 6)), glow = g.createRadialGradient(ox, oy, 1, ox, oy, R); glow.addColorStop(0, alpha(hi, dim ? 0.12 : 0.62)); glow.addColorStop(1, alpha(hi, 0)); g.fillStyle = glow; g.fillRect(ox - R, oy - R, R * 2, R * 2)
    // Mürekkep
    const pts = a.map((_, i) => [x(at - a.length + i + 0.5), i === a.length - 1 ? oy : y(soft(past, at - a.length + i))]); pts.push([ox, oy])
    const line = curve(pts), wash = g.createLinearGradient(0, 0, ox, 0); wash.addColorStop(0, alpha(c.ink, dark ? 0.13 : 0.1)); wash.addColorStop(0.5, alpha(c.ink, dark ? 0.08 : 0.06)); wash.addColorStop(1, alpha(c.ink, 0)); g.fillStyle = wash; g.fill(new Path2D(`${line}L${ox} ${h}L${pts[0][0]} ${h}Z`))
    g.lineJoin = "round"; g.lineCap = "round"; g.globalAlpha = dim ? 0.45 : 1; g.strokeStyle = c.ink; g.lineWidth = 1.5; g.stroke(new Path2D(line)); g.globalAlpha = 1
    const beam = (r, tone, core, count, a1) => {
      g.save(); g.beginPath(); g.rect(ox, 0, Math.max(0, edge - ox), h); g.clip(); g.strokeStyle = alpha(tone, a1); g.lineWidth = 0.8
      const way = (v) => curve([[ox, oy], ...Array.from({ length: end }, (_, i) => { const m = Math.min(1, (i + 1) / 4); return [x(at + i + 0.5), oy * (1 - m) + y(soft(v, i)) * m] })])
      for (let j = 0; j < count; j++) g.stroke(new Path2D(way(r.paths[(j * 7) % r.paths.length])))
      g.strokeStyle = core; g.lineWidth = 1.6; g.stroke(new Path2D(way(r.mid))); g.restore()
    }
    if (other) beam(other, c.ink4, c.ink4, 12, 0.22)
    beam(run, light, dim ? c.ink3 : c.core, n, dark ? 0.24 : 0.26)
    if (actual?.length > 1) { g.save(); g.beginPath(); g.rect(ox, 0, Math.max(0, edge - ox), h); g.clip(); g.strokeStyle = c.ink; g.lineWidth = 1.5; g.stroke(new Path2D(curve([[ox, oy], ...actual.slice(0, end).map((v, i) => [x(at + i + 0.5), y(soft(actual, i))])]))); g.restore() }
    const r = 4.6, ball = g.createRadialGradient(ox - r * 0.4, oy - r * 0.45, 0.4, ox, oy, r); ball.addColorStop(0, "#8a8a9a"); ball.addColorStop(0.35, "#2a2a33"); ball.addColorStop(1, "#000"); g.fillStyle = ball; g.beginPath(); g.arc(ox, oy, r, 0, 7); g.fill(); g.strokeStyle = alpha(hi, 0.9); g.lineWidth = 0.8; g.stroke()
  }, [w, height, past, run, other, at, actual, back, ahead, dim, theme, p, n, from])
  return <div ref={ref} style={{ height, minWidth: 0 }}><canvas ref={cv} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ display: "block", width: "100%", height }} /></div>
}

/** Eksisi başta duran rakam: −₺58 Mn (kitin Num'u eksiyi simgenin sağına koyar). plus: artıda + yaz */
export const Signed = ({ v, plus, className = "", ...rest }) => <span className={className} style={{ display: "inline-flex", alignItems: "baseline" }}>{v < 0 ? "−" : plus && v > 0 ? "+" : ""}<Num v={Math.abs(v)} {...rest} /></span>
/** Bayramın çukuru: olmasaydı (gümüş) ile beklenen (ışık) arasındaki boşluk */
export function Dip({ w, sel, unit, stone, height = 86, wide = 7 }) {
  const [ref, { w: W }] = useSize(), id = useId().replace(/[^a-z0-9]/gi, ""), p = useReveal(800, W > 0 ? 1 : 0)
  const d = useMemo(() => {
    const a = Math.max(0, Math.floor(stone.week - N - wide)), b = Math.min(59, Math.ceil(stone.week - N + stone.len + wide)), v = w.weekly(sel, unit), t = w.layers(sel, unit).find((l) => l.key === "takvim").v
    return { a, b, real: v.slice(a, b), free: v.slice(a, b).map((q, i) => q - t[a + i]) }
  }, [w, JSON.stringify(sel), unit, stone.id]) // eslint-disable-line
  const all = [...d.real, ...d.free], x = linear([d.a, d.b - 1], [2, W - 2]), y = linear([Math.min(...all) * 0.86, Math.max(...all)], [height - 18, 6]), A = d.real.map((v, i) => [x(d.a + i), y(v)]), B = d.free.map((v, i) => [x(d.a + i), y(v)])
  return (
    <div ref={ref} style={{ height, minWidth: 0 }}>
      {W > 0 && d.real.length > 2 && (
        <svg width={W} height={height} role="img" aria-label={`${stone.label} etkisi`} style={{ overflow: "visible" }}>
          <defs><clipPath id={id}><rect width={W * p} height={height} /></clipPath></defs>
          <rect x={x(stone.week - N - 0.5)} y={0} width={Math.max(3, x(stone.week + stone.len) - x(stone.week))} height={height - 16} fill="var(--ty-ink)" opacity=".05" rx="3" />
          <g clipPath={`url(#${id})`}>
            <path d={area(B, A)} fill="var(--ty-light-hi)" opacity=".42" />
            <path d={curve(B)} fill="none" stroke="var(--ty-ink-4)" strokeWidth="1.5" strokeDasharray="3 4" strokeLinecap="round" />
            <path d={curve(A)} fill="none" stroke="var(--ty-light)" strokeWidth="2.2" strokeLinecap="round" />
          </g>
          {A.map(([px], i) => { const day = ALL[N + d.a + i]; return day.getDate() <= 7 ? <text key={i} x={Math.min(W - 10, Math.max(10, px))} y={height - 3} fontSize="10.5" textAnchor="middle" fill="var(--ty-ink-3)">{month(day)}</text> : null })}
        </svg>)}
    </div>
  )
}
/** Kol eğrisi: yatay kol (fiyat, kur, kampanya…), dikey sonuç. Küre bugünkü yer, ışık sorulan yere kadar yanar. pts: [{ p, v }] */
export function LeverCurve({ pts, now = 0, to, read, height = 92, label }) {
  const [ref, { w }] = useSize(), x = linear([pts[0].p, pts[pts.length - 1].p], [8, w - 8]), v = pts.map((q) => q.v), lo = Math.min(...v), hi = Math.max(...v), y = linear([lo - (hi === lo ? 1 : 0), hi], [height - 20, 12])
  const at = (p) => { const i = Math.max(1, pts.findIndex((q) => q.p >= p - 1e-9)), a = pts[i - 1], b = pts[i]; return a.v + ((b.v - a.v) * (p - a.p)) / (b.p - a.p || 1) }, lit = to != null && [Math.min(now, to), Math.max(now, to)], way = lit && [lit[0], ...pts.map((q) => q.p).filter((q) => q > lit[0] + 1e-9 && q < lit[1] - 1e-9), lit[1]].map((q) => [x(q), y(at(q))])
  const ends = [[pts[0].p, "start"], [now, "middle"], [pts[pts.length - 1].p, "end"]].filter(([p], i, a) => i === 1 || Math.abs(x(p) - x(a[1][0])) > 40)
  return (
    <div ref={ref} style={{ height, minWidth: 0 }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={label} style={{ overflow: "visible" }}>
          <path d={curve(pts.map((q, i) => [x(q.p), y(v[i])]))} fill="none" stroke="var(--ty-ink-4)" strokeWidth="1.6" strokeLinecap="round" />
          {lit && <><path d={curve(way)} fill="none" stroke="var(--ty-light-hi)" strokeWidth="10" strokeOpacity=".5" strokeLinecap="round" /><path d={curve(way)} fill="none" stroke="var(--ty-light)" strokeWidth="2.2" strokeLinecap="round" />
            <line x1={x(to)} x2={x(to)} y1={y(at(to))} y2={height - 17} stroke="var(--ty-light)" strokeDasharray="2 3" /><circle cx={x(to)} cy={y(at(to))} r="4.5" fill="var(--ty-paper)" stroke="var(--ty-light)" strokeWidth="2" /></>}
          <NowOrb x={x(now)} y={y(at(now))} r={6} />
          {ends.map(([p, a]) => <text key={p} x={x(p)} y={height - 2} fontSize="10.5" textAnchor={x(p) < 24 ? "start" : a} fill="var(--ty-ink-3)">{p === now ? "bugün" : read(p)}</text>)}
          {lit && Math.abs(x(to) - x(now)) > 44 && ends.every(([p]) => p === now || Math.abs(x(p) - x(to)) > 40) && <text x={x(to)} y={height - 2} fontSize="10.5" fontWeight="560" textAnchor="middle" fill="var(--ty-ink)">{read(to)}</text>}
        </svg>)}
    </div>
  )
}
/** Köprü: geçen yıldan tahmine, her basamak bir neden. rows: w.bridge(…) */
export function Bridge({ rows, format, height = 118 }) {
  const [ref, { w }] = useSize(), p = useReveal(900, w > 0 ? 1 : 0), a = rows[0].v, z = rows[rows.length - 1].v, steps = []; let run = a
  const tones = { egilim: "var(--ty-c1)", takvim: "var(--ty-c3)", fiyat: "var(--ty-c4)", kampanya: "var(--ty-c5)", duzeltme: "var(--ty-ink-3)", diger: "var(--ty-ink-4)" }
  rows.forEach((r, i) => { if (i === 0 || i === rows.length - 1) steps.push({ ...r, y0: 0, y1: r.v }); else { steps.push({ ...r, y0: run, y1: run + r.v }); run += r.v } })
  const lo = Math.min(a, z, ...steps.slice(1, -1).map((s) => Math.min(s.y0, s.y1))), hi = Math.max(...steps.map((s) => Math.max(s.y0, s.y1))), y = linear([lo - (hi - lo) * 0.35, hi], [height - 18, 14]), step = w / steps.length, bw = Math.min(34, step * 0.62)
  return (
    <div ref={ref} style={{ height, minWidth: 0 }}>
      {w > 0 && <svg width={w} height={height} style={{ overflow: "visible" }}>
        {steps.map((s, i) => { const total = i === 0 || i === steps.length - 1, x = step * i + (step - bw) / 2, top = y(Math.max(s.y0, s.y1)), bot = total ? height - 18 : y(Math.min(s.y0, s.y1)), hh = Math.max(2, (bot - top) * p); return (
          <g key={s.key} data-tip={`${s.label} · ${format(s.v)}`}>
            <rect x={x} y={total ? bot - hh : top} width={bw} height={hh} rx={3} fill={i === steps.length - 1 ? "var(--ty-light)" : total ? "var(--ty-ink)" : tones[s.key]} />
            {i < steps.length - 1 && <line x1={x + bw} x2={x + step} y1={y(total ? s.v : s.y1)} y2={y(total ? s.v : s.y1)} stroke="var(--ty-line-2)" />}
            <text x={x + bw / 2} y={height - 4} fontSize="10" textAnchor="middle" fill="var(--ty-ink-3)">{s.key === "diger" ? "Kalan" : s.label}</text>
          </g>) })}
      </svg>}
    </div>
  )
}
const HILL = Array.from({ length: 33 }, (_, i) => { const z = -3 + (6 * i) / 32; return [1 + ((z + 3) / 6) * 34, 15.5 - 13 * Math.exp(-0.5 * z * z)] }), HILL_LINE = curve(HILL), HILL_BODY = `${HILL_LINE}L35 15.5L1 15.5Z`
/** Hedefin tutma ihtimali, rakamın yanına sığan tepe: dik çizgi hedef, onu geçen pay ışıklı (Odds'un küçüğü). v: 0…1 */
export function Chance({ v, w = 36 }) {
  const id = useId().replace(/[^a-z0-9]/gi, ""), p = clamp(v ?? 0, 0.004, 0.996), x = 1 + ((clamp(Math.log((1 - p) / p) / 1.702, -2.7, 2.7) + 3) / 6) * 34
  return (
    <svg className="uf-chance" width={w} height={w * 0.472} viewBox="0 0 36 17" aria-hidden="true">
      <defs><clipPath id={id}><rect x={x} width={Math.max(0, 36 - x)} height="17" /></clipPath></defs>
      <path d={HILL_BODY} fill="var(--ty-ink)" opacity=".13" /><path d={HILL_BODY} fill="var(--ty-light)" clipPath={`url(#${id})`} />
      <path d={`M${x} 1V16`} stroke="var(--ty-ink)" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}
/** Onay zincirinin küçüğü: imzalanan yere kadar mürekkep, plan kimdeyse ışık onda. chain: CHAIN, step: round.step */
export const Hands = ({ chain, step }) => <ol className="uf-hands">{chain.map(({ person: p }, i) => <li key={p.name} data-at={i < step ? "in" : i === step ? "now" : "next"}><Face name={p.name} photo={p.photo} size={44} tip={false} /><span>{p.name.split(" ")[0]}</span></li>)}</ol>
/** Ay sütunları, Plan'ın küçüğü: dolan ışık, çizgi hedef, kilitli ay mürekkep. rows: w.months(…), on: öndeki ay sırası, locks: { ay: true } */
export function PlanBars({ rows, on, locks = {}, format, height = 124 }) {
  const [ref, { w }] = useSize(), p = useReveal(800, w > 0 ? 1 : 0), id = useId().replace(/[^a-z0-9]/gi, ""), step = w / rows.length, bw = Math.min(28, step * 0.62), foot = height - 20, y = linear([0, Math.max(...rows.map((m) => Math.max(m.value, m.target ?? 0)))], [foot, 20])
  return (
    <div ref={ref} style={{ height, minWidth: 0 }}>
      {w > 0 && <svg width={w} height={height} style={{ overflow: "visible" }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--ty-light)" }} /><stop offset="1" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".55" /></linearGradient></defs>
        {rows.map((m, i) => { const x = step * i + (step - bw) / 2, h = (foot - y(m.value)) * p, me = on === i; return (
          <g key={m.key} data-tip={`${month(m.date, true)} · ${format(m.value)}`}>
            <rect x={step * i} width={step} height={height} fill="transparent" />
            {m.target > m.value && <rect x={x} y={y(m.target)} width={bw} height={y(m.value) - y(m.target)} rx="1.5" fill="var(--ty-ink)" opacity={me ? 0.16 : 0.07} />}
            <rect x={x} y={foot - h} width={bw} height={h} rx="1.5" fill={locks[m.key] ? "var(--ty-ink)" : `url(#${id})`} opacity={on == null || me ? 1 : 0.42} />
            {m.target != null && <path d={`M${x - 3} ${y(m.target)}H${x + bw + 3}`} stroke="var(--ty-ink)" strokeWidth={me ? 2 : 1.25} strokeLinecap="round" opacity={on == null || me ? 1 : 0.5} />}
            {me && <text x={clamp(x + bw / 2, 26, w - 26)} y={y(Math.max(m.value, m.target ?? 0)) - 7} textAnchor="middle" fontSize="11.5" fontWeight="560" fill="var(--ty-ink)">{format(m.value)}</text>}
            <text x={x + bw / 2} y={height - 5} textAnchor="middle" fontSize="11" fontWeight={me ? 560 : 440} fill={me ? "var(--ty-ink)" : "var(--ty-ink-3)"}>{step > 26 ? month(m.date) : month(m.date).slice(0, 1)}</text>
          </g>) })}
      </svg>}
    </div>
  )
}
/** Hedefi tutturma olasılığı: olası toplamlar tepesi, hedef çizgisinin sağı aydınlık. t: w.total(…) */
export function Odds({ t, format, height = 96 }) {
  const [ref, { w }] = useSize(), id = useId().replace(/[^a-z0-9]/gi, ""), sd = (t.hi - t.lo) / 2 / 1.2816, a = Math.min(t.mid - 3 * sd, t.target - sd), b = Math.max(t.mid + 3 * sd, t.target + sd), x = linear([a, b], [0, w]), y = linear([0, 1], [height - 18, 8])
  const pts = Array.from({ length: 61 }, (_, i) => { const v = a + ((b - a) * i) / 60; return [x(v), y(Math.exp(-0.5 * ((v - t.mid) / sd) ** 2))] }), d = curve(pts)
  return (
    <div ref={ref} style={{ height, minWidth: 0 }}>
      {w > 0 && <svg width={w} height={height} style={{ overflow: "visible" }}>
        <defs><clipPath id={id}><rect x={x(t.target)} width={Math.max(0, w - x(t.target))} height={height} /></clipPath></defs>
        <path d={`${d}L${w} ${height - 18}L0 ${height - 18}Z`} fill="var(--ty-ink)" opacity=".07" /><path d={`${d}L${w} ${height - 18}L0 ${height - 18}Z`} fill="var(--ty-light-hi)" opacity=".85" clipPath={`url(#${id})`} />
        <path d={d} fill="none" stroke="var(--ty-ink-3)" strokeWidth="1.5" /><path d={d} fill="none" stroke="var(--ty-light)" strokeWidth="2.2" clipPath={`url(#${id})`} />
        <line x1={x(t.target)} x2={x(t.target)} y1={2} y2={height - 18} stroke="var(--ty-ink)" strokeDasharray="4 3" />
        <NowOrb x={x(t.mid)} y={y(1)} r={6} />
        <text x={x(t.target)} y={height - 3} fontSize="10.5" textAnchor="middle" fill="var(--ty-ink-2)">Hedef {format(t.target)}</text>
      </svg>}
    </div>
  )
}

