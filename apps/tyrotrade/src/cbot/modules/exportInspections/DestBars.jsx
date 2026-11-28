import { useId } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ChartBox, Legend } from "@/cbot/ui"
import { useCompact } from "@/components/chat/chartTokens"
import { AXIS, legendItems } from "../exportSales/chartModel"
import { ChartTip } from "../exportSales/ChartTip"
import { destSummary } from "./destTable"

/**
 * Hedef çubukları: her ülke için güncel ve karşılaştırma değeri yan yana (güncel = ilk seri rengi,
 * karşılaştırma = ikinci). Gösterge HTML olarak üstte durur. Yükseklik ülke sayısıyla büyür.
 * `title` grafiğin erişilebilir adıdır.
 */
export function DestBars({ data, lines, chartRef, title }) {
  const fmt = useCompact("MT")
  const summaryId = useId()
  const order = lines.map((l) => l.key)
  return (
    <>
      <Legend items={legendItems(lines)} />
      <ChartBox holderRef={chartRef} height={`${data.length * 2.75 + 2}rem`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 16, bottom: 0, left: 0 }}
            barCategoryGap="22%"
            aria-label={title}
            aria-describedby={summaryId}
          >
            <CartesianGrid horizontal={false} />
            <XAxis type="number" tickFormatter={fmt.tick} {...AXIS} />
            <YAxis type="category" dataKey="name" width={112} interval={0} {...AXIS} />
            <Tooltip filterNull={false} content={<ChartTip format={fmt.full} order={order} />} />
            {lines.map((l) => (
              <Bar key={l.key} dataKey={l.key} name={l.label} fill={l.token} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </ChartBox>
      <p id={summaryId} className="sr-only">
        {destSummary({ data, label: lines[0].label, format: fmt.full })}
      </p>
    </>
  )
}
