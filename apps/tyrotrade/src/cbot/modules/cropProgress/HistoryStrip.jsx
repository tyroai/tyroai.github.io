import { CompareStrip } from "./CompareStrip"
import { historyHead, historyItems } from "./tables"

export function HistoryStrip({ stats, value, fmt, label }) {
  const items = historyItems(stats, value, fmt)
  return (
    <div className="cbot-crop-hist">
      <p className="cbot-crop-histhead t-callout">{historyHead(stats, fmt.t)}</p>
      {items.length ? <CompareStrip items={items} label={label} /> : null}
    </div>
  )
}
