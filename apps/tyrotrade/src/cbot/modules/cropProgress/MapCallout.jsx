const W = 176
const PAD = 10
const LINE = 18
const GAP = 14

export function MapCallout({ state, row, fmt, condition, box }) {
  const { t, pct } = fmt
  const lines = [
    [t("cbot.cropProgress.map.callout.now"), row.value],
    [t("cbot.cropProgress.map.callout.lw"), row.previous],
    ...(condition
      ? []
      : [
          [t("cbot.cropProgress.map.callout.ly"), row.lastYear],
          [t("cbot.cropProgress.map.callout.avg"), row.average],
        ]),
  ]
  const h = PAD * 2 + 16 + lines.length * LINE
  const [bx, by, bw, bh] = box
  const x = Math.min(Math.max(state.x - W / 2, bx + 4), bx + bw - W - 4)
  const above = state.y - h - GAP
  const y = above >= by + 4 ? above : Math.min(state.y + GAP, by + bh - h - 4)

  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none" className="cbot-crop-callout">
      <rect width={W} height={h} rx={8} fill="var(--popover)" stroke="var(--border)" />
      <text x={PAD} y={PAD + 12} fontSize={13} fontWeight={650} fill="var(--popover-foreground)">
        {state.name}
      </text>
      {lines.map(([label, v], i) => (
        <g key={label} transform={`translate(0 ${PAD + 16 + (i + 1) * LINE - 4})`} fontSize={12}>
          <text x={PAD} fill="var(--muted-foreground)">
            {label}
          </text>
          <text x={W - PAD} textAnchor="end" fontWeight={i === 0 ? 700 : 550} fill="var(--popover-foreground)">
            {pct(v)}
          </text>
        </g>
      ))}
    </g>
  )
}
