// YER TUTUCU (paket: watch). Sahnenin içi: zaman × durak çizimi. Veri useWatch(), görünüm view/moment; bkz. KONTRAT.md
import { money } from "@tyro/ui"
import { rowsOf, useWatch } from "../state/model.js"
import { moment, view } from "../state/view.js"
import { posAt } from "../state/track.js"
import { fmtTons } from "../state/time.js"

/** open: açık geminin kimliği · onOpen(id): merceği açar */
export function Watch({ open, onOpen }) {
  const w = useWatch(), v = view.use(), at = moment.use((m) => m.at) ?? w.now
  return (
    <div className="th-watch">
      {rowsOf(w, v).map((g) => (
        <div key={g.key}>
          {g.label && <p className="ty-3">{g.label}</p>}
          {g.ships.map((s) => (
            <button key={s.id} type="button" className="th-row" data-light={`ship:${s.id}`} aria-pressed={open === s.id} onClick={() => onOpen(s.id)}>
              <b>{s.label}</b>
              <span className="ty-3">{posAt(s.segs, at, s.knots).place} · {fmtTons(s.tons)}</span>
              <span>{s.needs[0]?.text}</span>
              <span>{s.risk.total > 0 && money(s.risk.total, "USD")}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
