import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ChartBox, Legend, Tip } from "@/cbot/ui"
import { SERIES_TOKENS } from "@/components/chat/chartTokens"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { useWasdeFormat } from "./format"

const AXIS = { tickLine: false, axisLine: false }

function SeasonTick({ x, y, payload, className, textAnchor, projected, flag }) {
  return (
    <text x={x} y={y} dy="0.71em" textAnchor={textAnchor} className={className}>
      <tspan x={x}>{payload.value}</tspan>
      {projected.has(payload.value) ? (
        <tspan x={x} dy="1.2em">
          {flag}
        </tspan>
      ) : null}
    </text>
  )
}

function BarValue({ x, y, width, value, format, unit }) {
  if (value === null || value === undefined) return null
  const cx = x + width / 2
  return (
    <text x={cx} y={y} textAnchor="middle" className="cbot-wasde-value">
      <tspan x={cx} dy="-1.7em">
        {format(value)}
      </tspan>
      <tspan x={cx} dy="1.2em">
        {unit}
      </tspan>
    </text>
  )
}

function WasdeTip({ active, payload, label, mode, format, name, actual, projection }) {
  if (!active || !payload?.length) return null
  const entry = payload[0]
  const revisions = mode === "revisions"
  return (
    <Tip
      title={revisions ? formatDate(label) : label}
      rows={[
        {
          label: revisions ? name : entry.payload?.proj ? projection : actual,
          value: format(entry.value),
          color: entry.payload?.fill ?? entry.color,
        },
      ]}
    />
  )
}

export function WasdeChart({ mode, data, unit, unitShort, decimals, holderRef, legend, title, name }) {
  const { t } = useLocale()
  const fmt = useWasdeFormat()
  const revisions = mode === "revisions"
  const full = (v) => `${fmt.num(v, decimals)} ${unit}`
  const top = Math.max(...data.map((d) => Math.abs(d.value)))
  const tickDecimals = revisions ? decimals : decimals > 0 && top < 100 ? 1 : 0
  const tick = (v) => fmt.num(v, tickDecimals)
  const bars = data.map((d) => ({ ...d, fill: d.proj ? SERIES_TOKENS[1] : SERIES_TOKENS[0] }))
  const projected = new Set(data.filter((d) => d.proj).map((d) => d.label))
  const a11y = {
    "aria-label": title,
    desc: data.map((d) => `${revisions ? formatDate(d.label) : d.label}: ${full(d.value)}`).join("; "),
  }
  const margin = { top: revisions ? 18 : 34, right: 20, bottom: 0, left: 2 }
  const tooltip = (
    <WasdeTip mode={mode} format={full} name={name} actual={t("cbot.wasde.legend.actual")} projection={t("cbot.wasde.flag.proj")} />
  )
  const values = <LabelList dataKey="value" position="top" className="cbot-wasde-value" formatter={(v) => fmt.num(v, decimals)} />

  return (
    <>
      {legend.length > 1 ? <Legend items={legend.map((item) => ({ label: item.label, color: `var(${item.cssVar})` }))} /> : null}
      <ChartBox holderRef={holderRef}>
        <ResponsiveContainer width="100%" height="100%">
          {revisions ? (
            <LineChart data={data} margin={margin} {...a11y}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickFormatter={fmt.monthYear} minTickGap={24} padding={{ left: 16, right: 16 }} {...AXIS} />
              <YAxis tickFormatter={tick} width={56} domain={["auto", "auto"]} {...AXIS} />
              <Tooltip content={tooltip} />
              <Line
                type="linear"
                dataKey="value"
                stroke={SERIES_TOKENS[1]}
                strokeWidth={2}
                dot={{ r: 3, fill: "var(--c-surface)", strokeWidth: 1.75 }}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              >
                {values}
              </Line>
            </LineChart>
          ) : (
            <BarChart data={bars} margin={margin} barCategoryGap="18%" {...a11y}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                interval={0}
                height={projected.size ? 42 : 30}
                tick={<SeasonTick projected={projected} flag={t("cbot.wasde.flag.projShort")} />}
                {...AXIS}
              />
              <YAxis tickFormatter={tick} width={56} {...AXIS} />
              <Tooltip content={tooltip} />
              <Bar dataKey="value" fill={SERIES_TOKENS[0]} maxBarSize={48} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                <LabelList dataKey="value" content={<BarValue format={(v) => fmt.num(v, decimals)} unit={unitShort} />} />
                {bars.map((d) => (
                  <Cell key={d.label} fill={d.fill} />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </ChartBox>
    </>
  )
}
