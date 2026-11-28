import { Card } from "./Card"

/**
 * Toplam kartı (Trackline "Overall Tasks"): büyük toplam + parçalara bölünmüş çubuk + her parçanın
 * satırı. `segments`: [{ key, label, value, text }] — `value` oran için sayı, `text` biçimli gösterim.
 * Renk tek başına taşımaz: her parçanın adı, değeri ve payı satırında yazılır; çubuk süstür
 * (ekran okuyucudan gizli), bilgiyi satırlar taşır.
 */
export function Overall({ title, subtitle, total, unit, segments, footer }) {
  const parts = segments.filter((s) => Number.isFinite(s.value) && s.value >= 0)
  const sum = parts.reduce((acc, s) => acc + s.value, 0)
  const share = (v) => (sum > 0 ? (v / sum) * 100 : 0)
  return (
    <Card title={title} subtitle={subtitle} footer={footer}>
      <div className="cbot-overall-total">
        <span className="num">{total ?? "—"}</span>
        {unit ? <span className="cbot-overall-unit">{unit}</span> : null}
      </div>
      <div className="cbot-split" aria-hidden="true">
        {parts.map((s, i) => (
          <i key={s.key} data-i={i} style={{ flexGrow: Math.max(share(s.value), 0.5) }} />
        ))}
      </div>
      <ul className="cbot-split-legend t-callout">
        {parts.map((s, i) => (
          <li key={s.key}>
            <span className="cbot-split-key" data-i={i} aria-hidden="true" />
            <span className="cbot-split-name">{s.label}</span>
            <span className="cbot-split-figures">
              <span className="num cbot-split-value">{s.text}</span>
              <span className="num l2">{`${Math.round(share(s.value))}%`}</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
