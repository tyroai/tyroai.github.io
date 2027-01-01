export function Controls({ children }) {
  return <div className="cbot-controls">{children}</div>
}

export function Field({ label, children }) {
  return (
    <div className="cbot-field" role="group" aria-label={label}>
      <span className="cbot-field-label" aria-hidden="true">
        {label}
      </span>
      {children}
    </div>
  )
}
