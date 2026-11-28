import { rampFill } from "./color"

const BAR_W = 260
const STEPS = Array.from({ length: 21 }, (_, i) => i * 5)
const TICKS = [0, 20, 40, 60, 80, 100]

/**
 * Sabit 0–100% skala çubuğu + ne ölçtüğünü söyleyen başlık + "veri yok" anahtarı. SVG'nin içinde
 * olduğu için PNG'ye de girer; yazı rengi kabın (`ChartBox`) ikincil etiket renginden gelir.
 */
export function MapLegend({ id, x, y, fmt, noData, missing, caption }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
          {STEPS.map((v) => (
            <stop key={v} offset={`${v}%`} stopColor={rampFill(v)} />
          ))}
        </linearGradient>
      </defs>
      <text y={-7} fontSize={13} fontWeight={600} fill="currentColor">
        {caption}
      </text>
      <rect width={BAR_W} height={10} rx={2} fill={`url(#${id})`} />
      {TICKS.map((v) => (
        <text key={v} x={(v / 100) * BAR_W} y={27} fontSize={12} textAnchor="middle" fill="currentColor">
          {fmt.pct(v)}
        </text>
      ))}
      <rect x={BAR_W + 44} width={12} height={10} rx={2} fill={missing} stroke="currentColor" strokeOpacity={0.3} />
      <text x={BAR_W + 62} y={10} fontSize={12} fill="currentColor">
        {noData}
      </text>
    </g>
  )
}
