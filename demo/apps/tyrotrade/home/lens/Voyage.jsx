// YER TUTUCU (paket: dosya). Gemi merceği: süre saati, neden ve karar, varış geçmişi, yük, belgeler, kâr; bkz. KONTRAT.md
import { Lens, money } from "@tyro/ui"
import { useWatch } from "../state/model.js"
import { fmtTime, fmtTons } from "../state/time.js"

/** ship: gemi ya da undefined (kapalı) */
export function Voyage({ ship, onClose }) {
  const w = useWatch()
  return (
    <Lens open={!!ship} id={ship?.id} title={ship?.label} sub={ship && `${ship.from} to ${ship.to}`} onClose={onClose}>
      {ship && (
        <dl className="th-facts" data-light="lens-facts">
          <dt>Cargo</dt><dd>{fmtTons(ship.tons)} {ship.cargo}</dd>
          {ship.clock && <><dt>Laytime ends</dt><dd>{fmtTime(ship.clock.due)}</dd></>}
          <dt>At risk</dt><dd>{money(ship.risk.total, "USD")}</dd>
          <dt>Decisions</dt><dd>{w.log.filter((e) => e.ship === ship.id).length}</dd>
        </dl>
      )}
    </Lens>
  )
}
