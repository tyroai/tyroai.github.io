import { Delta } from "./Delta"
import { Meter } from "./Meter"
import { Term } from "./Term"

export function Breakdown({ rows }) {
  return (
    <ul className="cbot-breakdown">
      {rows.map((row) => (
        <li key={row.key}>
          <div className="cbot-breakdown-head">
            <span className="t-head">{row.term ? <Term id={row.term}>{row.label}</Term> : row.label}</span>
            <Delta dir={row.deltaDir}>{row.delta}</Delta>
            <span className="t-head num cbot-breakdown-value">{row.text}</span>
          </div>
          <Meter value={row.share} n={48} label={row.label} valueText={row.text} />
          {row.sub ? <p className="t-callout l2">{row.sub}</p> : null}
        </li>
      ))}
    </ul>
  )
}
