// Yeni marka ekibe nasıl ulaştı: son marka sürümünü imzasına alan kişi sayısı, gün gün.
import { useState } from "react"
import { clamp, day, num, useSize } from "@tyro/ui"
import { bend, Card, marks } from "@tyro/ui/look.jsx"
import { brandSeals, spread, team } from "../state/index.js"

export function Reach() {
  const [ref, { w, h }] = useSize(), [hot, setHot] = useState(null), days = spread(), last = days.length - 1, top = team().length, L = 30, R = 12, T = 12, B = 26, seal = brandSeals().at(-1)
  const X = (i) => L + (i / Math.max(1, last)) * (w - L - R), Y = (v) => T + (1 - v / top) * (h - T - B), p = days.map((d, i) => [X(i), Y(d.n)]), at = hot ?? last, d = days[at]
  const read = (e) => { const r = ref.current.getBoundingClientRect(); setHot(clamp(Math.round(((e.clientX - r.left - L) / (w - L - R)) * last), 0, last)) }
  return (
    <Card light="yayilim" name="Yeni marka kime ulaştı?">
      <p className="sge-ulas"><b>{num(d.n)}</b> kişi <span>{day(d.d)} günü, {num(top)} kişiden</span></p>
      <div ref={ref} className="fv-cizgi" onPointerMove={read} onPointerLeave={() => setHot(null)}>{w > 0 && h > 60 && <svg width={w} height={h} role="img" aria-label={`${seal.reason}: ${days[last].n} kişiye ulaştı`}>
        {marks(top, 3).map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" className="fv-eks">{v}</text></g>)}
        {last > 0 && <><path d={`${bend(p)}L${X(last)} ${Y(0)}L${L} ${Y(0)}Z`} fill="var(--fv-wash)" /><path d={bend(p)} fill="none" stroke="var(--fv-cast)" strokeWidth="2.4" strokeLinecap="round" /></>}
        <circle cx={X(at)} cy={Y(d.n)} r="5" fill="var(--ty-paper)" stroke="var(--fv-cast)" strokeWidth="2.4" />
        <text x={L} y={h - 7} className="fv-eks">{day(days[0].d)}</text>{last > 0 && <text x={w - R} y={h - 7} textAnchor="end" className="fv-eks">Bugün</text>}
      </svg>}</div>
    </Card>
  )
}
