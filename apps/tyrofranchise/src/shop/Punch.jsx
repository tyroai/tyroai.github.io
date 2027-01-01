// Kim ne satıyor: sütun bayi, satır paket. Boncuğun boyu paketin o bayideki payı; ışıklı halka TYRO'nun gördüğü fırsat.
import { memo, useRef, useState } from "react"
import { Icon, num, useSize } from "@tyro/ui"
import { PACKAGES } from "@/state/index.js"
import { SIGNS } from "./Crystal.jsx"

const Beads = memo(function Beads({ rows, share, cx, cy, step, r }) {
  return rows.map((row, j) => row.cells.map((n, i) => { const k = n / row.live / (share[i] || 1), gap = row.gap === i, size = gap ? r : n ? r * Math.min(1, 0.32 + 0.42 * k) : r * 0.16; return <circle key={`${j}-${i}`} cx={cx(j)} cy={cy(i)} r={size} className="by-bead" data-gap={gap || undefined} data-none={!n || undefined} /> }))
})
/** hot: { j, i } imlecin yeri · row: açık paket */
export function Punch({ rows, share, hot, onHot, onOpen, pkg }) {
  const [ref, { w }] = useSize(), own = useRef(0), [focus, setFocus] = useState(false)
  const wide = w > 700, label = wide ? 78 : 24, step = (w - label - 8) / Math.max(1, rows.length), gap = wide ? 17 : 19, r = Math.min(6.6, step * (wide ? 0.46 : 0.5)), cx = (j) => label + step * (j + 0.5), cy = (i) => 12 + gap * i, h = gap * 6 + 8, touch = useRef(false)
  const at = (e) => { const b = ref.current.getBoundingClientRect(), j = Math.floor((e.clientX - b.left - label) / step), i = Math.floor((e.clientY - b.top - 12 + gap / 2) / gap); return j >= 0 && j < rows.length ? { j, i: Math.max(0, Math.min(5, i)) } : null }
  const keys = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], j = hot?.j ?? own.current; if (d) { e.preventDefault(); own.current = Math.max(0, Math.min(rows.length - 1, j + d)); onHot({ j: own.current, i: hot?.i ?? 1 }) } if (e.key === "Enter" && hot) onOpen(rows[hot.j].dealer) }
  const row = hot && rows[hot.j]
  return (
    <div ref={ref} className="by-punch" role="group" aria-label="Bayi ve paket tablosu" tabIndex={0} onKeyDown={keys} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) { setFocus(true); onHot({ j: own.current, i: 1 }) } }} onBlur={(e) => { if (e.currentTarget.contains(e.relatedTarget)) return; setFocus(false); onHot(null) }}
      onPointerMove={(e) => onHot(at(e))} onPointerDown={(e) => { touch.current = e.pointerType === "touch"; onHot(at(e)) }} onPointerLeave={(e) => !focus && e.pointerType !== "touch" && onHot(null)} onClick={(e) => { const q = at(e); if (q && e.detail && !touch.current) onOpen(rows[q.j].dealer) }}>
      {w > 0 && <svg width={w} height={h} aria-hidden="true">
        {pkg != null && <rect x="0" y={cy(pkg) - gap / 2} width={w} height={gap} rx={gap / 2} className="by-lane" />}
        {row && <rect x={cx(hot.j) - Math.max(step, 8) / 2} y="1" width={Math.max(step, 8)} height={h - 4} rx={Math.max(step, 8) / 2} className="by-col" />}
        {wide && PACKAGES.map((p, i) => <text key={p.id} x="0" y={cy(i) + 4} className="by-row-name">{p.name}</text>)}
        <Beads rows={rows} share={share} cx={cx} cy={cy} step={step} r={r} />
      </svg>}
      {w > 0 && !wide && PACKAGES.map((p, i) => <span key={p.id} className="by-row-sign" style={{ top: cy(i) - 8 }}><Icon of={SIGNS[p.id]} size={16} /></span>)}
      {row && <button type="button" tabIndex={-1} className="by-who-is" onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onOpen(row.dealer) }} style={{ left: Math.max(70, Math.min(w - 90, cx(hot.j))) }}><b>{row.name}</b> {PACKAGES[hot.i].name} {num(row.cells[hot.i])}{row.gap === hot.i && <em>fırsat</em>}</button>}
    </div>
  )
}
