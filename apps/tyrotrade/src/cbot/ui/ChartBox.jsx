export function ChartBox({ children, holderRef, height, className }) {
  return (
    <div ref={holderRef} className={`cbot-chart${className ? ` ${className}` : ""}`} style={height ? { "--h-chart": height } : undefined}>
      {children}
    </div>
  )
}
