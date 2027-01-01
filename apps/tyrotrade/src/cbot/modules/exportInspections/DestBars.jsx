import { useId } from "react"
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ChartBox } from "@/cbot/ui"
import { useCompact } from "@/components/chat/chartTokens"
import { formatNumber } from "@/freight/lib/format"
import { AXIS } from "../exportSales/chartModel"
import { ChartTip } from "../exportSales/ChartTip"
import { destSummary } from "./destTable"

const labelText = (v) => (typeof v === "number" ? `${formatNumber(v, Math.abs(v) >= 1 ? 2 : 3)} MMT` : "")

export function DestBars({ data, lines, chartRef, title, legend }) {
  const fmt = useCompact("MMT")
  const full = (v) => `${formatNumber(v, 3)} MMT`
  const summaryId = useId()
  const order = lines.map((l) => l.key)
  return (
    <>
      {legend}
      <ChartBox holderRef={chartRef} height={`${data.length * (0.75 + lines.length * 1.125) + 2}rem`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 84, bottom: 0, left: 0 }}
            barCategoryGap="18%"
            aria-label={title}
            aria-describedby={summaryId}
          >
            <CartesianGrid horizontal={false} />
            <XAxis type="number" tickFormatter={fmt.tick} {...AXIS} />
            <YAxis type="category" dataKey="name" width={112} interval={0} {...AXIS} />
            <Tooltip filterNull={false} content={<ChartTip format={full} order={order} />} />
            {lines.map((l) => (
              <Bar key={l.key} dataKey={l.key} name={l.label} fill={l.token} isAnimationActive={false}>
                <LabelList dataKey={l.key} position="right" className="cbot-dest-value" formatter={labelText} />
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </ChartBox>
      <p id={summaryId} className="sr-only">
        {destSummary({ data, label: lines[0].label, format: full })}
      </p>
    </>
  )
}
