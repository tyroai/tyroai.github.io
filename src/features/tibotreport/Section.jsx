import { InfoTip } from "@/components/common/InfoTip"
import { useReport } from "./ReportContext"

export function Ring({ value, tone, size, children }) {
  return (
    <span className="trp-ring" data-tone={tone} data-size={size}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15.5" pathLength="100" />
        {value > 0 && (
          <circle
            cx="18"
            cy="18"
            r="15.5"
            pathLength="100"
            strokeDasharray={`${value * 100} 100`}
          />
        )}
      </svg>
      <b>{children}</b>
    </span>
  )
}

export function Section({ title, note, value, tone, text, children }) {
  const { words } = useReport()
  return (
    <section className="trp-section">
      <header>
        <Ring value={value} tone={tone}>
          {text ?? words.pct(value)}
        </Ring>
        <span>
          <h2>{title}</h2>
          <p>{note}</p>
        </span>
      </header>
      <div className="trp-stack">{children}</div>
    </section>
  )
}

export function Card({ title, tip, lead, aside, children, ...rest }) {
  return (
    <section className="trp-card" aria-label={title} {...rest}>
      <div className="trp-card-head">
        <h3 className="trp-card-title">{title}</h3>
        {tip && <InfoTip text={tip} />}
        {aside && <div>{aside}</div>}
      </div>
      {lead && <p className="trp-card-lead">{lead}</p>}
      {children}
    </section>
  )
}
