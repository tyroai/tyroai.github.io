import { Term } from "./Term"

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
