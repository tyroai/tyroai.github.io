// YER TUTUCU (paket: dosya). Alt şerit: önümüzdeki günlerde ne düşüyor; güne basınca gemi açılır. bkz. KONTRAT.md
import { daysAhead, useWatch } from "../state/model.js"
import { fmtDay } from "../state/time.js"

export function Days({ onOpen }) {
  const w = useWatch()
  return (
    <section className="th-days" data-light="watch-days" aria-label="Next days">
      {daysAhead(w).slice(0, 12).map((e) => (
        <button key={e.id} type="button" className="th-event" data-warn={e.warn || undefined} onClick={() => onOpen(e.ship)}>
          <span className="ty-3">{fmtDay(e.day)}</span><b>{w.byId[e.ship].label}</b><span>{e.text}</span>
        </button>
      ))}
    </section>
  )
}
