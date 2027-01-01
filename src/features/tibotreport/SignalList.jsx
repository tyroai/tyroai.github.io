import { Under } from "./PickName"
import { useReport } from "./ReportContext"

/**
 * Sinyal satırları: ad, altında ne olduğu, sağda tek rakam. `head`: rakamın neyi saydığını söyleyen sütun
 * adları. Satıra basınca ayrıntı açılır (`onClick` verilirse o); basılamayan satır düz yazıdır.
 */
export function SignalList({ items, head, ...rest }) {
  const { t, open } = useReport()
  if (!items.length) return <p className="trp-none">{t("tibotReport.signal.none")}</p>
  const body = (s) => (
    <>
      <span className="trp-row-main trp-row-two">
        <span className="trp-row-name">
          {s.name}
          {s.under && <Under>{s.under}</Under>}
        </span>
        <span className="trp-row-sub">{s.sub}</span>
      </span>
      <span className="trp-delta" data-tone={s.tone}>
        {s.value}
      </span>
    </>
  )
  return (
    <>
      {head && (
        <p className="trp-signal-head">
          {head.map((h) => (
            <span key={h}>{h}</span>
          ))}
        </p>
      )}
      <ul className="trp-rows" {...rest}>
        {items.map((s) => {
          const press = s.onClick ?? (s.pick && (() => open(s.pick)))
          return (
            <li key={s.key}>
              {press ? (
                <button type="button" className="trp-row w-full" onClick={press}>
                  {body(s)}
                </button>
              ) : (
                <div className="trp-row w-full" data-plain="">
                  {body(s)}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
