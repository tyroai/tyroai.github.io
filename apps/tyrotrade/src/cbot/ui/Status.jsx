export function Status({ tone = "none", children }) {
  return (
    <span className="cbot-status" data-tone={tone}>
      {children}
    </span>
  )
}
