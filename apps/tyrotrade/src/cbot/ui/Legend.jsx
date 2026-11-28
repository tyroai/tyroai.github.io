import { Term } from "./Term"

/**
 * Grafik göstergesi: üstte, grafiğin başlığının altında. `items`: [{ label, color, kind?, key? }]; `kind`:
 * "box" (varsayılan) · "line" · "dash". `term` verilirse ad `cbot.term.<term>` ipucuyla açıklanır;
 * `label` bir öğe ise `key` verilir.
 */
export function Legend({ items }) {
  return (
    <div className="cbot-legend">
      {items.map((it, i) => (
        <span className="cbot-legend-item" key={it.key ?? (typeof it.label === "string" ? it.label : i)}>
          <span className="cbot-legend-key" data-kind={it.kind} style={{ "--k": it.color }} />
          {it.term ? <Term id={it.term}>{it.label}</Term> : it.label}
        </span>
      ))}
    </div>
  )
}
