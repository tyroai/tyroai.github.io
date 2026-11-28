/**
 * Grafik ipucu kutusu (bütün grafiklerde aynı): başlık + satırlar. `rows`: [{ label, value, color? }].
 * Recharts `content` içinden çağrılır; kendi işaretini yazan modül kalmaz.
 */
export function Tip({ title, rows }) {
  return (
    <div className="cbot-tip">
      {title ? <p className="cbot-tip-title">{title}</p> : null}
      {rows.map((row, i) => (
        <p className="cbot-tip-row" key={row.key ?? i}>
          <span>
            {row.color ? <i className="cbot-tip-key" style={{ background: row.color }} /> : null}
            {row.label}
          </span>
          <b className="num">{row.value}</b>
        </p>
      ))}
    </div>
  )
}
