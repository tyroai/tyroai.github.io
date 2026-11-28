import { Delta } from "./Delta"
import { Meter } from "./Meter"
import { Term } from "./Term"

/**
 * Pay listesi (Orelic "Model Usage"): her satırda ad, değişim hapı, değer, tik ölçer ve alt açıklama.
 * `rows`: [{ key, label, share (0–100), text, sub?, delta?, deltaDir?, term? }]. `term` adı ipucuyla açıklar.
 * Ölçer ekran okuyucuya `meter` olarak okunur.
 */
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
