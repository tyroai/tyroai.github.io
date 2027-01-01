import { BAR_SLOTS } from "./lineTokens"
import { CATEGORY_KEYS } from "./tables"

const W = 640
const LABEL_W = 104
const VALUE_W = 48
const BAR_H = 13
const BAR_GAP = 3
const ROW_GAP = 16
const ROW_H = BAR_SLOTS.length * (BAR_H + BAR_GAP) - BAR_GAP

export function ConditionBars({ dist, fmt, label }) {
  const values = BAR_SLOTS.flatMap((s) => dist[s.key] ?? []).filter((v) => v != null)
  const top = Math.max(10, Math.ceil(Math.max(0, ...values) / 10) * 10)
  const span = W - LABEL_W - VALUE_W
  const height = CATEGORY_KEYS.length * (ROW_H + ROW_GAP) - ROW_GAP + 4
  return (
    <svg data-png viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label} className="cbot-crop-bars">
      {CATEGORY_KEYS.map((k, ci) => {
        const y0 = ci * (ROW_H + ROW_GAP) + 2
        return (
          <g key={k}>
            <text x={0} y={y0 + ROW_H / 2} dy="0.35em" fontSize={13} fontWeight={600} fill="currentColor">
              {fmt.t(`cbot.cropProgress.cat.${k}`)}
            </text>
            {BAR_SLOTS.map((s, si) => {
              const v = dist[s.key]?.[ci]
              const y = y0 + si * (BAR_H + BAR_GAP)
              const w = v == null ? 0 : (v / top) * span
              return (
                <g key={s.key}>
                  {v == null ? null : <rect x={LABEL_W} y={y} width={Math.max(w, 1)} height={BAR_H} rx={2} fill={s.color} />}
                  <text x={LABEL_W + w + 6} y={y + BAR_H / 2} dy="0.35em" fontSize={12} fill="currentColor">
                    {fmt.pct(v)}
                  </text>
                </g>
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}
