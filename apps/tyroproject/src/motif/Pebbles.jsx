// Taşlar ipe dizili: geçenler mürekkep, gelecekler ışık alır; kayan taş ilk yerinden bugünküne iz bırakır.
import { useState } from "react"
import { linear, useSize } from "@tyro/ui"
import { NOW, when } from "../state/index.js"
import { yarn } from "../state/index.js"

export function Pebbles({ p, stones, onPick }) {
  const [ref, { w: W }] = useSize(), next = p.next?.id ?? stones.at(-1).id, [on, setOn] = useState(null), t = stones.find((x) => x.id === (on ?? next))
  const from = Math.min(p.start, ...stones.map((x) => x.first)), to = Math.max(...stones.map((x) => Math.max(x.d, x.p80))), x = linear([from, to], [8, W - 14]), Y = 26
  return (
    <div>
      <div ref={ref} className="pp-pebbles" style={{ height: 48 }}>
        {W > 0 && (
          <svg width={W} height="48" aria-hidden="true" style={{ overflow: "visible" }}>
            <line x1="0" x2={W} y1={Y} y2={Y} stroke="var(--ty-ink-4)" strokeWidth="1" strokeDasharray="2 3" /><line x1="0" x2={Math.max(0, Math.min(W, x(NOW * 7)))} y1={Y} y2={Y} style={{ stroke: yarn(p.id) }} strokeWidth="2.5" strokeLinecap="round" />
            {stones.map((s) => <g key={s.id}>{s.slips > 0 && <path d={`M${x(s.first)} ${Y}Q${(x(s.first) + x(s.d)) / 2} ${Y - 26} ${x(s.d)} ${Y}`} fill="none" stroke="var(--ty-warn)" strokeWidth="1.25" strokeDasharray="1 3.5" strokeLinecap="round" />}{s.trail.slice(0, -1).map((q, i) => <circle key={i} cx={x(q.d)} cy={Y} r="3.5" fill="var(--ty-paper)" stroke="var(--ty-warn)" strokeWidth="1.25" />)}{!s.done && s.p80 > s.d && <line x1={x(s.d)} x2={x(s.p80)} y1={Y} y2={Y} stroke="var(--ty-light-hi)" strokeWidth="9" strokeLinecap="round" strokeOpacity=".6" />}</g>)}
          </svg>
        )}
        {W > 0 && stones.map((s) => <button key={s.id} type="button" className="pp-pebble" data-done={s.done || undefined} data-on={t.id === s.id || undefined} style={{ left: x(s.d), top: Y }} aria-label={`${s.name}, ${when(s.d)}`} onPointerEnter={() => setOn(s.id)} onPointerLeave={() => setOn(null)} onFocus={() => setOn(s.id)} onBlur={() => setOn(null)} onClick={() => onPick(s.id)} />)}
      </div>
      <div className="pp-say"><span>{t.name}</span><b>{when(t.d)}</b>{t.slipDays > 0 && <small>{t.slipDays} gün kaydı</small>}</div>
    </div>
  )
}
