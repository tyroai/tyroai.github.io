// Kişinin mühürleri zamanda: her damla bir mühür, küre bugün. Damlaya bas, yığın o hâle döner.
import { useId } from "react"
import { clamp, day, daysBetween, monthYear, NowOrb, parseIso, useSize } from "@tyro/ui"
import { brandSeals, sealsOf, T } from "../state/index.js"

export function Seals({ id, past, onPick }) {
  const [ref, { w }] = useSize(), key = useId().replace(/[^a-z0-9]/gi, ""), list = sealsOf(id), marks = brandSeals()
  if (!list.length) return null
  const span = Math.max(60, ...list.map((s) => daysBetween(parseIso(s.at), T))), end = w - 16, X = (at) => 14 + (1 - Math.sqrt(clamp(daysBetween(parseIso(at), T) / span, 0, 1))) * (end - 14 - 22)
  // Yakın mühürler üst üste binmesin
  let prev = -99; const at = list.map((s) => { const x = Math.max(X(s.at), prev + 17); prev = x; return x }), over = Math.max(0, prev - (end - 22)), last = list.length - 1
  return (
    <div ref={ref} className="sgp-seals">
      {w > 0 && <svg width={w} height="58" role="group" aria-label="Sürümler">
        <defs><radialGradient id={key} cx=".34" cy=".28" r=".8"><stop offset="0" style={{ stopColor: "var(--ty-light-hi)" }} /><stop offset=".34" style={{ stopColor: "color-mix(in oklab, var(--ty-light) 86%, black)" }} /><stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--ty-light) 54%, black)" }} /></radialGradient></defs>
        <line x1="6" x2={end} y1="24" y2="24" stroke="var(--ty-line-2)" />
        {marks.filter((m) => m.at >= list[0].at).map((m) => <line key={m.no} x1={X(m.at)} x2={X(m.at)} y1="13" y2="35" stroke="var(--ty-ink-4)" strokeDasharray="1.5 3" data-tip={`Marka sürümü ${m.no} · ${m.reason}`} />)}
        {list.map((s, i) => { const x = at[i] - over * (i / Math.max(1, last)), on = past ? s.no === past : i === last; return <g key={s.no} className="sgp-seal" role="button" tabIndex={0} aria-label={`Sürüm ${s.no}, ${day(s.at)}`} aria-pressed={on} data-tip={`Sürüm ${s.no} · ${day(s.at)} · ${s.reason}`} onClick={() => onPick(s.no)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(s.no) } }}>
          <circle cx={x} cy="24" r="13" fill="transparent" /><circle cx={x + 0.8} cy="26" r={on ? 7 : 4.6} fill="rgb(20 8 6 / .22)" /><circle cx={x} cy="24" r={on ? 7 : 4.6} fill={on ? `url(#${key})` : "var(--ty-ink-4)"} />{on && <text x={x} y="27" textAnchor="middle" fontSize="8.5" fontWeight="680" fill="#fff" stroke="rgb(58 12 4 / .5)" strokeWidth="1.5" paintOrder="stroke">{s.no}</text>}
        </g> })}
        <NowOrb x={end} y={24} r={7} />
        <text x="8" y="53" fontSize="10.5" fill="var(--ty-ink-3)">{monthYear(list[0].at)}</text><text x={end + 7} y="53" fontSize="10.5" textAnchor="end" fill="var(--ty-ink-3)">Bugün</text>
      </svg>}
    </div>
  )
}
