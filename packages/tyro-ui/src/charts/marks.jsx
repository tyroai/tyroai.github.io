import { useId, useMemo } from "react"
import { num } from "../lib/format.js"
import { useReveal, useSize } from "../lib/hooks.js"
import { hideTip, showTip } from "../Tips.jsx"
import { area, arc, curve, linear } from "./scale.js"

/** Işıklı çizim tanımları: url(#{id}-soft) gölge · -glow ışıma · -beam yatay ışık · -bar çubuk ışığı */
export function Lit({ id }) {
  return (
    <defs>
      <filter id={`${id}-soft`} x="-20%" y="-20%" width="150%" height="170%"><feDropShadow dx="1.5" dy="4" stdDeviation="4" floodColor="#0f0f1c" floodOpacity=".22" /></filter>
      <filter id={`${id}-glow`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <linearGradient id={`${id}-beam`}><stop offset="0" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".75" /><stop offset="1" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity="0" /></linearGradient>
      <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".14" /></linearGradient>
    </defs>
  )
}
/** Şimdi küresi (SVG içinde): her zaman ekseninde bugün */
export function NowOrb({ x, y, r = 7 }) {
  const id = `n${useId().replace(/[^a-z0-9]/gi, "")}`
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <defs><radialGradient id={id} cx=".33" cy=".27" r=".85"><stop offset="0" stopColor="#7d7d8e" /><stop offset=".3" stopColor="#2a2a33" /><stop offset="1" stopColor="#000" /></radialGradient></defs>
      <ellipse cx={r * 0.25} cy={r * 1.35} rx={r * 0.9} ry={r * 0.26} fill="#0f0f1c" opacity=".22" />
      <circle r={r} fill={`url(#${id})`} /><circle r={r - 0.5} fill="none" style={{ stroke: "var(--ty-light-hi)" }} strokeOpacity=".75" />
      <circle cx={-r * 0.2} cy={r * 0.1} r={r * 0.13} fill="#fff" /><circle cx={r * 0.24} cy={r * 0.1} r={r * 0.13} fill="#fff" />
    </g>
  )
}
/** Küçük çizgi: data geçmiş, ahead gelecek (ışık), ucunda şimdi küresi. tip(i) → üstüne gelince yazı */
export function Spark({ data, ahead = [], height = 44, tone = "var(--ty-ink)", fill = true, orb = true, tip, label }) {
  const [ref, { w }] = useSize()
  const id = useId().replace(/[^a-z0-9]/gi, "")
  const p = useReveal(700, w > 0 ? 1 : 0)
  const all = [...data, ...ahead], lo = Math.min(...all), hi = Math.max(...all), pad = orb ? 6 : 3
  const x = linear([0, Math.max(1, all.length - 1)], [pad, w - pad]), y = linear([lo, hi === lo ? lo + 1 : hi], [height - pad, pad])
  const a = data.map((v, i) => [x(i), y(v)]), b = [data[data.length - 1], ...ahead].map((v, i) => [x(data.length - 1 + i), y(v)])
  const move = tip && ((e) => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.max(0, Math.min(all.length - 1, Math.round(x.invert(e.clientX - r.left)))); showTip(r.left + x(i), r.top + y(all[i]), tip(i)) })
  return (
    <div ref={ref} style={{ height, minWidth: 0 }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={label} style={{ overflow: "visible" }} onPointerMove={move} onPointerLeave={tip && hideTip}>
          <defs>
            <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: tone }} stopOpacity=".16" /><stop offset="1" style={{ stopColor: tone }} stopOpacity="0" /></linearGradient>
            <clipPath id={`${id}c`}><rect width={w * p} height={height + 20} y="-10" /></clipPath>
          </defs>
          <g clipPath={`url(#${id}c)`}>
            {fill && <path d={area(a, a.map(([px]) => [px, height]))} fill={`url(#${id}a)`} />}
            {ahead.length > 0 && <path d={curve(b)} fill="none" stroke="var(--ty-light-hi)" strokeWidth="7" strokeOpacity=".35" strokeLinecap="round" />}
            {ahead.length > 0 && <path d={curve(b)} fill="none" stroke="var(--ty-light)" strokeWidth="1.75" strokeLinecap="round" />}
            <path d={curve(a)} fill="none" stroke={tone} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {orb && a.length > 0 && <NowOrb x={a[a.length - 1][0]} y={a[a.length - 1][1]} r={5} />}
          {tip && <rect width={w} height={height} fill="transparent" />}
        </svg>
      )}
    </div>
  )
}
/** Işıklı sütunlar. data: [{ label, v, on, tip, ahead }]; onPick(i) */
export function Bars({ data, height = 120, onPick, labels = true, tone = "var(--ty-ink)", format = (v) => num(v, v < 10 ? 1 : 0), label }) {
  const [ref, { w }] = useSize()
  const p = useReveal(800, w > 0 ? 1 : 0)
  const id = useId().replace(/[^a-z0-9]/gi, "")
  const top = Math.max(...data.map((d) => d.v), 1e-9), foot = labels ? 20 : 2, head = 16, step = w / Math.max(1, data.length), bw = Math.min(26, Math.max(3, step * 0.56))
  return (
    <div ref={ref} style={{ height, minWidth: 0 }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={label} style={{ overflow: "visible" }}>
          <Lit id={id} />
          {data.map((d, i) => {
            const h = Math.max(2, (height - foot - head) * (d.v / top) * p), x = step * i + (step - bw) / 2, y = height - foot - h, r = Math.min(4, bw / 2), color = d.color ?? (d.on ? "var(--ty-light)" : d.ahead ? "var(--ty-light-hi)" : tone)
            const shape = `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + bw - r}Q${x + bw} ${y} ${x + bw} ${y + r}V${y + h}Z`
            return (
              <g key={i} role={onPick ? "button" : undefined} tabIndex={onPick ? 0 : undefined} aria-label={`${d.label}: ${format(d.v)}`} style={{ cursor: onPick ? "pointer" : undefined }} data-tip={d.tip ?? `${d.label} · ${format(d.v)}`} data-light={d.light} onClick={onPick && (() => onPick(i))} onKeyDown={onPick && ((e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(i)))}>
                <rect x={step * i} y={0} width={step} height={height} fill="transparent" />
                <path d={shape} fill={color} opacity={d.dim ? 0.28 : 1} /><path d={shape} fill={`url(#${id}-bar)`} />
                {labels && <text x={x + bw / 2} y={height - 5} textAnchor="middle" fontSize="11" fill={d.on ? "var(--ty-ink)" : "var(--ty-ink-3)"} fontWeight={d.on ? 560 : 440}>{d.label}</text>}
                {d.on && <text x={x + bw / 2} y={y - 6} textAnchor="middle" fontSize="11.5" fontWeight="560" fill="var(--ty-ink)">{format(d.v)}</text>}
              </g>
            )
          })}
        </svg>
      )}
    </div>
  )
}
/** Halka gösterge: oyuk yol, ışıklı dolgu. children: ortasında */
export function Ring({ v, max = 1, size = 92, width = 9, tone = "var(--ty-light)", children, label }) {
  const p = useReveal(900), id = useId().replace(/[^a-z0-9]/gi, ""), r = (size - width) / 2 - 1, c = size / 2, t = Math.min(1, Math.max(0, v / (max || 1))) * p
  return (
    <span style={{ position: "relative", display: "inline-grid", placeItems: "center", width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: `color-mix(in oklab, ${tone} 62%, white)` }} /><stop offset="1" style={{ stopColor: tone }} /></linearGradient></defs>
        <circle cx={c} cy={c} r={r} fill="none" stroke="var(--ty-well)" strokeWidth={width} /><circle cx={c} cy={c} r={r + width / 2} fill="none" stroke="var(--ty-line)" strokeWidth=".75" /><circle cx={c} cy={c} r={r - width / 2} fill="none" stroke="var(--ty-line)" strokeWidth=".75" />
        {t > 0.002 && <path d={arc(c, c, r, 0, t)} fill="none" stroke={`url(#${id})`} strokeWidth={width} strokeLinecap="round" style={{ filter: "drop-shadow(1px 2px 3px rgb(15 15 28 / .22))" }} />}
      </svg>
      <span style={{ position: "relative" }}>{children}</span>
    </span>
  )
}
/** Üstüne gelme kutusu içeriği: tipBox("12 Oca", [["Satış", "₺4,2 Mn", "#…"]]) */
export const tipBox = (title, rows) => (<><div className="ty-b" style={{ marginBottom: "0.3125rem" }}>{title}</div><dl>{rows.map(([k, v, c], i) => [<dt key={`k${i}`}>{c && <i style={{ "--tone": c }} />}{k}</dt>, <dd key={`v${i}`}>{v}</dd>])}</dl></>)
/** Yığılmış yatay şerit: parts [{ label, v, color, tip }] */
export function Stack({ parts, height = 12, onPick }) {
  const total = useMemo(() => parts.reduce((s, p) => s + p.v, 0) || 1, [parts])
  return <div style={{ display: "flex", gap: 2, height, borderRadius: 99, overflow: "hidden", boxShadow: "var(--ty-sh-well)", background: "var(--ty-well)" }}>{parts.filter((q) => q.v > 0).map((q) => <button key={q.id ?? q.label} type="button" aria-label={q.tip ?? q.label} data-tip={q.tip ?? q.label} onClick={onPick && (() => onPick(q))} style={{ flex: `${q.v / total} 1 0`, background: `linear-gradient(180deg, color-mix(in oklab, ${q.color} 76%, white), ${q.color} 58%)`, cursor: onPick ? "pointer" : "default", transition: "flex 500ms var(--ty-ease)" }} />)}</div>
}
