// Rıhtım sırası: gemiler elle taşınır. Taşırken sarmal ve şelale sonucu gösterir, bırakınca karar olur (geri alınır).
import { useRef, useState } from "react"
import { money, Thing, useSize } from "@tyro/ui"
import { fmtDay } from "../state/time.js"
import { tx } from "../state/words.js"
import { Hull } from "./Hull.jsx"
import { fillAt } from "./Route.jsx"

const usd = (v) => money(v, "USD"), GAP = 10

/** ships: gösterilen gemiler (deneme olabilir) · ids: kayıtlı sıra · onTry(ids|null) · onSettle(ids) */
export function Queue({ line, ships, me, now, order, onTry, onSettle }) {
  const [box, { w }] = useSize()
  const [hold, setHold] = useState(null)
  const grab = useRef(null)
  const ids = order ?? line.ids, n = ids.length, left = 20, step = (w - left + GAP) / n
  const swap = (id, to) => { const rest = ids.filter((x) => x !== id); rest.splice(Math.max(0, Math.min(n - 1, to)), 0, id); return rest }
  const down = (id) => (e) => { e.currentTarget.setPointerCapture(e.pointerId); grab.current = { id, x: e.clientX, i: ids.indexOf(id), moved: false }; setHold({ id, dx: 0 }) }
  const move = (e) => {
    const g = grab.current
    if (!g) return
    const dx = e.clientX - g.x, to = Math.max(0, Math.min(n - 1, Math.round(g.i + dx / step))), cur = ids.indexOf(g.id)
    if (Math.abs(dx) > 4) g.moved = true
    if (to !== cur) { const next = swap(g.id, to); onTry(next.join() === line.ids.join() ? null : next) }
    // Küçük kalkış: gemi parmağın altında, gerisi yer açar
    setHold({ id: g.id, dx: dx - (to - g.i) * step })
  }
  const up = () => { if (!grab.current) return; grab.current = null; setHold(null); if (order && order.join() !== line.ids.join()) onSettle(order) }
  const key = (id) => (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); const next = swap(id, ids.indexOf(id) + d); if (next.join() !== ids.join()) onSettle(next) }
  return (
    <div ref={box} className="th-queue" role="list" aria-label={tx(`${line.port} rıhtım sırası`, `Berth line in ${line.port}`)}>
      <span className="th-quay" data-tip={tx(`${line.port} rıhtımı`, `${line.port} berth`)} />
      {w > 0 && ids.map((id, i) => {
        const s = ships.find((x) => x.id === id), held = hold?.id === id
        return (
          <Thing key={id} as="button" role="listitem" className="th-slot" data-on={id === me || undefined} data-held={held || undefined} data-tip={hold ? undefined : tx("Sırayı değiştirmek için çek", "Drag to change the line")}
            style={{ width: step - GAP, transform: `translate(${left + i * step + (held ? hold.dx : 0)}px, ${held ? -5 : 0}px)` }}
            onPointerDown={down(id)} onPointerMoveCapture={held ? move : undefined} onPointerUp={up} onPointerCancel={up} onKeyDown={key(id)} aria-label={tx(`${s.label}, ${i + 1}/${n}, yanaşma ${fmtDay(s.berthAt)}, ${usd(s.risk.total)} riskte`, `${s.label}, ${i + 1} of ${n}, berths ${fmtDay(s.berthAt)}, ${usd(s.risk.total)} at risk`)}>
            <svg viewBox="0 0 150 46" aria-hidden="true"><Hull fill={fillAt(s, now)} cargo={s.cargo} /></svg>
            <span className="ty-cut">{s.label}</span>
            <span className="th-slot-foot"><time>{fmtDay(s.berthAt)}</time><b data-tone={s.risk.total > 0 ? "bad" : undefined}>{s.risk.total > 0 ? usd(s.risk.total) : tx("Zamanında", "On time")}</b></span>
          </Thing>
        )
      })}
    </div>
  )
}
