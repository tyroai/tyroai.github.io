// Küçük lamba ve iğne dizisi: levhanın malzemesi mercekte, Sor'da ve bayi seçicide aynı dilde.
import { useId } from "react"
import { glowOf } from "./model.js"

/** h: boy 0-1, g: büyüme (null: yeni bayi) */
export function Lamp({ h, growth, size = 34, on, label, tip }) {
  const id = `l${useId().replace(/[^a-z0-9]/gi, "")}`, g = glowOf(growth), H = 6 + (size - 12) * h, y = size - 5 - H
  return (
    <svg className="ag-lamp" width="20" height={size} viewBox={`0 0 20 ${size}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-tip={tip} data-on={on || undefined}>
      <defs>
        <linearGradient id={id} x1="0" x2="1"><stop offset="0" style={{ stopColor: g ? "var(--ty-light)" : "var(--ty-ink-2)" }} /><stop offset=".42" style={{ stopColor: g ? `color-mix(in oklab, var(--ty-light-hi) ${40 + g * 60}%, ${g > 0.6 ? "white" : "var(--ty-light)"})` : "var(--ty-ink-3)" }} /><stop offset="1" style={{ stopColor: g ? "var(--ty-light)" : "var(--ty-ink)" }} /></linearGradient>
        <radialGradient id={`${id}h`}><stop offset="0" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".9" /><stop offset="1" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity="0" /></radialGradient>
      </defs>
      {g > 0 && <circle cx="10" cy={y + 3} r="10" fill={`url(#${id}h)`} opacity={g} />}
      <ellipse cx="10.500" cy={size - 4} rx="6.500" ry="2.600" fill="var(--ty-line-2)" />
      <rect x="7.250" y={y} width="5.500" height={H} rx="2.750" fill={`url(#${id})`} />
    </svg>
  )
}
/** Ulaşılabilir işletmeler: her iğne eşit pay, dolusu kazanılmış olanlar */
export function Pins({ value, total, label }) {
  const n = 72, lit = Math.round((n * value) / Math.max(1, total))
  return <div className="ag-pins" role="img" aria-label={label}>{Array.from({ length: n }, (_, k) => <i key={k} data-on={k < lit || undefined} />)}</div>
}
