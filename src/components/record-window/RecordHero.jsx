import { cn } from "@/lib/utils"
import "./recordWindow.css"
import "./recordBody.css"

export function RecordHero({
  title,
  sub,
  value,
  caption,
  tone,
  past = false,
  stacked = false,
  personal = false,
  className,
  children,
}) {
  const [main, ...more] = Array.isArray(value) ? value : [value]
  return (
    <section
      className={cn("rw-card", className)}
      data-tone={tone}
      data-past={past || undefined}
      data-stacked={stacked || undefined}
    >
      <div className="rw-card-head">
        <div className="rw-card-text">
          <h3 className="rw-card-title">{title}</h3>
          {sub && <p className="rw-card-sub">{sub}</p>}
        </div>
        {main && (
          <p className="rw-big" data-private={personal ? "" : undefined}>
            <strong>{main}</strong>
            {more.map((m) => (
              <span key={m} className="rw-big-more">
                + {m}
              </span>
            ))}
            {caption && <small>{caption}</small>}
          </p>
        )}
      </div>
      {children}
    </section>
  )
}

export function RecordMeter({ done = 0, now = 0 }) {
  const rest = Math.max(0, 1 - done - now)
  return (
    <div className="rw-meter" aria-hidden="true">
      {done > 0 && <span className="rw-meter-done" style={{ flexGrow: done }} />}
      {now > 0 && <span className="rw-meter-now" style={{ flexGrow: now }} />}
      {rest > 0.001 && <span className="rw-meter-rest" style={{ flexGrow: rest }} />}
    </div>
  )
}
