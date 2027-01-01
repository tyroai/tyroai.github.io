import { useRef, useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { HugeiconsIcon } from "@hugeicons/react"
import ChartColumnIcon from "@hugeicons/core-free-icons/ChartColumnIcon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import Download01Icon from "@hugeicons/core-free-icons/Download01Icon"
import PieChartIcon from "@hugeicons/core-free-icons/PieChartIcon"
import { useLocale } from "@/hooks/useLocale"
import { chartFilename, downloadChartPng } from "@/features/chat/lib/chartExport"
import { notify } from "@/lib/notify"
import { cn } from "@/lib/utils"
import { SERIES_TOKENS, useCompact } from "./chartTokens"


function ChartTooltip({ active, payload, label, format }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-popover px-2.5 py-1.5 shadow-lg">
      <p className="mb-1 text-[0.6875rem] font-semibold text-foreground">{label}</p>
      {payload.map((entry) => (
        <p
          key={entry.name}
          className="flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground"
        >
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-[0.125rem]"
            style={{ background: entry.color }}
          />
          <span>{entry.name}</span>
          <span className="ml-auto font-medium tabular-nums text-foreground">
            {format(entry.value)}
          </span>
        </p>
      ))}
    </div>
  )
}

function ChartLegend({ items }) {
  if (!items || items.length < 2) return null
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      {items.map((item) => (
        <span
          key={item.label}
          className="inline-flex min-w-0 items-center gap-1.5 text-[0.6875rem] text-muted-foreground"
        >
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-[0.1875rem]"
            style={{ background: item.color }}
          />
          <span className="max-w-[13rem] truncate" title={item.label}>
            {item.label}
          </span>
        </span>
      ))}
    </div>
  )
}

function wrapLabel(text, perLine, maxLines = 2) {
  const words = String(text).split(/\s+/).filter(Boolean)
  const lines = []
  let current = ""
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= perLine || !current) {
      current = candidate
    } else {
      lines.push(current)
      current = word
      if (lines.length === maxLines) break
    }
  }
  if (lines.length < maxLines && current) lines.push(current)

  const budget = perLine + 2
  return lines.slice(0, maxLines).map((line) => {
    if (line.length <= budget) return line
    const head = Math.ceil((budget - 1) / 2)
    return `${line.slice(0, head)}…${line.slice(line.length - (budget - 1 - head))}`
  })
}

function CategoryTick({ x, y, payload, perLine, anchor = "middle" }) {
  const lines = wrapLabel(payload?.value ?? "", perLine)
  return (
    <text x={x} y={y} textAnchor={anchor} fill="currentColor" fontSize={11} opacity={0.75}>
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 12 : 13}>
          {line}
        </tspan>
      ))}
    </text>
  )
}

const TYPES = [
  { id: "bar", icon: ChartColumnIcon, labelKey: "chat.chart.bar" },
  { id: "line", icon: ChartLineData01Icon, labelKey: "chat.chart.line" },
  { id: "pie", icon: PieChartIcon, labelKey: "chat.chart.pie" },
]

export function MessageChart({
  analysis,
  hero = null,
  referenceY = null,
  highlightIndex = null,
  snapshot = false,
  defaultType = null,
}) {
  const { t } = useLocale()
  const [type, setType] = useState(
    defaultType && (defaultType !== "pie" || analysis.canPie) ? defaultType : analysis.defaultType,
  )
  const holderRef = useRef(null)
  const [saving, setSaving] = useState(false)
  const fmt = useCompact(analysis.unit)
  const { data, series, unit, horizontal, excludedRows, excludedSeries } = analysis
  const longestLabel = Math.max(...data.map((d) => d.label.length))

  const available = TYPES.filter((x) => x.id !== "pie" || analysis.canPie)
  const hasNegative = data.some((d) => series.some((s) => (d[s.key] ?? 0) < 0))

  async function handleDownload() {
    const svg = [...(holderRef.current?.querySelectorAll("svg") ?? [])].reduce((best, node) => {
      const box = node.getBoundingClientRect()
      return !best || box.width * box.height > best.area
        ? { node, area: box.width * box.height }
        : best
    }, null)?.node
    if (!svg || saving) return
    setSaving(true)
    try {
      await downloadChartPng(svg, {
        filename: chartFilename(analysis.labelHeader, unit),
        title: [analysis.labelHeader, unit].filter(Boolean).join(" · "),
        series,
        colors: SERIES_TOKENS,
      })
    } catch {
      notify.error(t("chat.chart.downloadFailed"))
    } finally {
      setSaving(false)
    }
  }

  const axisProps = {
    stroke: "currentColor",
    strokeOpacity: 0.25,
    tick: { fontSize: 11, fill: "currentColor", opacity: 0.75 },
    tickLine: false,
    axisLine: false,
  }

  const PLOT_WIDTH_PX = 480 - 24 - 46

  const categoryWidth = Math.min(
    150,
    Math.max(78, Math.ceil(longestLabel / 2) * 6.6 + 14),
  )

  const perTickChars = Math.max(5, Math.floor(PLOT_WIDTH_PX / data.length / 6.2))

  const edgeInset = (index) => {
    const lines = wrapLabel(data[index]?.label ?? "", perTickChars)
    const widest = Math.max(1, ...lines.map((line) => line.length))
    return Math.ceil((widest * 6.2) / 2) + 2
  }
  const bottomAxis = {
    dataKey: "label",
    interval: 0,
    height: 42,
    tick: <CategoryTick perLine={perTickChars} />,
    padding: { left: edgeInset(0), right: edgeInset(data.length - 1) },
    ...axisProps,
  }

  const plotHeight = horizontal ? Math.max(224, data.length * 44 + 40) : snapshot ? 220 : 264

  return (
    <div
      className={cn(
        "w-full max-w-[min(34rem,92cqw)] overflow-hidden rounded-2xl bg-card p-3",
        snapshot ? "border border-border/60 shadow-sm" : "border border-border",
      )}
    >
      {
}
      {snapshot && hero}
      <div
        className={cn(snapshot && "overflow-hidden rounded-xl bg-muted/40 ring-1 ring-border/60")}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-2",
            snapshot ? "border-b border-border/60 px-2.5 py-1.5" : "mb-2",
          )}
        >
          {
}
          <p className="truncate text-[0.6875rem] font-medium text-muted-foreground">
            {[analysis.labelHeader, analysis.labelAffix, unit].filter(Boolean).join(" · ")}
          </p>
          <div className="flex shrink-0 items-center gap-1">
            {available.length > 1 && (
              <div className="flex shrink-0 gap-0.5 rounded-lg bg-muted/60 p-0.5">
                {available.map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => setType(x.id)}
                    aria-label={t(x.labelKey)}
                    aria-pressed={type === x.id}
                    className={cn(
                      "grid size-6 place-items-center rounded-md transition",
                      type === x.id
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <HugeiconsIcon icon={x.icon} className="size-3.5" strokeWidth={2} />
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={handleDownload}
              disabled={saving}
              aria-label={t("chat.chart.download")}
              title={t("chat.chart.download")}
              className="grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground disabled:opacity-50 relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2"
            >
              <HugeiconsIcon icon={Download01Icon} className="size-3.5" strokeWidth={2} />
            </button>
          </div>
        </div>

        {!snapshot && hero}

        <div
          ref={holderRef}
          className={cn(
            "w-full text-muted-foreground [&_svg.recharts-surface]:!overflow-visible",
            snapshot && "px-1.5 pt-2",
          )}
          style={{ height: plotHeight }}
        >
          <ResponsiveContainer width="100%" height="100%">
            {type === "pie" ? (
              <PieChart>
                <Tooltip content={<ChartTooltip format={fmt.full} />} />
                <Pie
                  data={data}
                  dataKey={series[0].key}
                  nameKey="label"
                  innerRadius="45%"
                  outerRadius="78%"
                  paddingAngle={2}
                  stroke="var(--card)"
                  strokeWidth={2}
                >
                  {data.map((_, i) => (
                    <Cell key={i} fill={SERIES_TOKENS[i % SERIES_TOKENS.length]} />
                  ))}
                </Pie>
              </PieChart>
            ) : type === "line" ? (
              <LineChart
                data={data}
                margin={
                  snapshot
                    ? { top: 10, right: 10, bottom: 0, left: 10 }
                    : { top: 8, right: 12, bottom: 0, left: 2 }
                }
              >
                {!snapshot && (
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="currentColor"
                    strokeOpacity={0.12}
                    vertical={false}
                  />
                )}
                <XAxis {...bottomAxis} />
                { }
                <YAxis tickFormatter={fmt.tick} width={44} hide={snapshot} {...axisProps} />
                <Tooltip content={<ChartTooltip format={fmt.full} />} />
                {referenceY != null && (
                  <ReferenceLine
                    y={referenceY}
                    stroke="currentColor"
                    strokeOpacity={0.45}
                    strokeDasharray="4 4"
                  />
                )}
                {
}
                {snapshot &&
                  referenceY == null &&
                  series.map((s, i) =>
                    data[0]?.[s.key] != null ? (
                      <ReferenceLine
                        key={`base-${s.key}`}
                        y={data[0][s.key]}
                        stroke={SERIES_TOKENS[i % SERIES_TOKENS.length]}
                        strokeOpacity={0.3}
                        strokeDasharray="3 4"
                      />
                    ) : null,
                  )}
                {series.map((s, i) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    stroke={SERIES_TOKENS[i % SERIES_TOKENS.length]}
                    strokeWidth={snapshot ? 2.25 : 2}
                    dot={snapshot ? false : { r: 2.5 }}
                    activeDot={{ r: 4 }}
                  />
                ))}
                { }
                {snapshot &&
                  series.map((s, i) => {
                    const last = data[data.length - 1]
                    return last?.[s.key] != null ? (
                      <ReferenceDot
                        key={`end-${s.key}`}
                        x={last.label}
                        y={last[s.key]}
                        r={3.5}
                        fill={SERIES_TOKENS[i % SERIES_TOKENS.length]}
                        stroke="var(--card)"
                        strokeWidth={1.5}
                      />
                    ) : null
                  })}
              </LineChart>
            ) : (
              <BarChart
                data={data}
                layout={horizontal ? "vertical" : "horizontal"}
                margin={
                  horizontal
                    ? { top: 4, right: 44, bottom: 4, left: 0 }
                    :
                      { top: hasNegative ? 20 : 6, right: 8, bottom: 0, left: -12 }
                }
                barCategoryGap={horizontal ? "22%" : "18%"}
              >
                {!snapshot && (
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="currentColor"
                    strokeOpacity={0.12}
                    horizontal={!horizontal}
                    vertical={horizontal}
                  />
                )}
                {horizontal ? (
                  <>
                    <XAxis type="number" tickFormatter={fmt.tick} {...axisProps} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={categoryWidth}
                      interval={0}
                      tick={<CategoryTick perLine={Math.floor(categoryWidth / 6.2)} anchor="end" />}
                      {...axisProps}
                    />
                  </>
                ) : (
                  <>
                    <XAxis {...bottomAxis} />
                    <YAxis tickFormatter={fmt.tick} width={46} hide={snapshot} {...axisProps} />
                  </>
                )}
                <Tooltip
                  cursor={{ fill: "currentColor", fillOpacity: 0.06 }}
                  content={<ChartTooltip format={fmt.full} />}
                />
                { }
                {hasNegative &&
                  (horizontal ? (
                    <ReferenceLine x={0} stroke="currentColor" strokeOpacity={0.35} />
                  ) : (
                    <ReferenceLine y={0} stroke="currentColor" strokeOpacity={0.35} />
                  ))}
                {referenceY != null &&
                  (horizontal ? (
                    <ReferenceLine
                      x={referenceY}
                      stroke="currentColor"
                      strokeOpacity={0.45}
                      strokeDasharray="4 4"
                    />
                  ) : (
                    <ReferenceLine
                      y={referenceY}
                      stroke="currentColor"
                      strokeOpacity={0.45}
                      strokeDasharray="4 4"
                    />
                  ))}
                {series.map((s, i) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    fill={SERIES_TOKENS[i % SERIES_TOKENS.length]}
                    radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
                    maxBarSize={horizontal ? 30 : 48}
                  >
                    {
}
                    {series.length === 1 && (
                      <LabelList
                        dataKey={s.key}
                        position={horizontal ? "right" : "top"}
                        formatter={(v) => (typeof v === "number" && v < 0 ? "" : fmt.label(v))}
                        style={{ fontSize: 11, fill: "currentColor", opacity: 0.85 }}
                      />
                    )}
                    {series.length === 1 && hasNegative && (
                      <LabelList
                        dataKey={s.key}
                        position={horizontal ? "left" : "bottom"}
                        formatter={(v) => (typeof v === "number" && v < 0 ? fmt.label(v) : "")}
                        style={{ fontSize: 11, fill: "currentColor", opacity: 0.85 }}
                      />
                    )}
                    {data.map((d, k) => (
                      <Cell
                        key={k}
                        fill={
                          series.length === 1 && (d[s.key] ?? 0) < 0
                            ?
                              "var(--color-rose-500)"
                            : series.length === 1 && highlightIndex === k
                              ? SERIES_TOKENS[1]
                              : SERIES_TOKENS[i % SERIES_TOKENS.length]
                        }
                      />
                    ))}
                  </Bar>
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {
}
      {
}
      {(!snapshot || type === "pie") && (
        <ChartLegend
          items={
            type === "pie"
              ? data.map((d, i) => ({
                  label: d.label,
                  color: SERIES_TOKENS[i % SERIES_TOKENS.length],
                }))
              : series.map((s, i) => ({
                  label: s.name,
                  color: SERIES_TOKENS[i % SERIES_TOKENS.length],
                }))
          }
        />
      )}

      {!snapshot && (excludedRows > 0 || excludedSeries > 0) && (
        <p className="mt-3 border-t border-border/60 pt-2 text-[0.6875rem] leading-snug text-muted-foreground/70">
          {[
            excludedRows > 0 &&
              t("chat.chart.excludedRows").replace("{count}", String(excludedRows)),
            excludedSeries > 0 &&
              t("chat.chart.excludedSeries").replace("{count}", String(excludedSeries)),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </div>
  )
}
