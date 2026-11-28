/**
 * Grafik kutusu: bütün grafikler aynı yükseklikte ve aynı yazı renginde başlar (varsayılan 18 rem).
 * `holderRef` PNG indirmenin SVG'yi bulduğu kaptır. Farklı yükseklik gerekirse `height` verilir.
 */
export function ChartBox({ children, holderRef, height, className }) {
  return (
    <div ref={holderRef} className={`cbot-chart${className ? ` ${className}` : ""}`} style={height ? { "--h-chart": height } : undefined}>
      {children}
    </div>
  )
}
