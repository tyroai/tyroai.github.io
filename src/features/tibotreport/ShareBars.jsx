import { useReport } from "./ReportContext"

function Line({ onClick, children }) {
  return onClick ? (
    <button type="button" className="trp-row w-full" onClick={onClick}>
      {children}
    </button>
  ) : (
    <div className="trp-row">{children}</div>
  )
}

/** Paylar: ad, çubuk ve yüzde. `onClick` verilen satıra basınca rapor o dilime iner. */
export function ShareBars({ items }) {
  const { words } = useReport()
  const top = Math.max(...items.map((i) => i.value), 0) || 1
  return (
    <ul className="trp-shares">
      {items.map((i) => (
        <li key={i.key} data-top={i.value === top || undefined} data-level={i.level}>
          <Line onClick={i.onClick}>
            <span>{i.name}</span>
            <span className="trp-row-track" aria-hidden="true">
              {i.value > 0 && <span style={{ width: `${(i.value / top) * 100}%` }} />}
            </span>
            <b>{words.pct(i.value)}</b>
          </Line>
        </li>
      ))}
    </ul>
  )
}
