import { useId, useRef } from "react"
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ChartBox, Legend } from "@/cbot/ui"
import { useCompact } from "@/components/chat/chartTokens"
import { formatNumber } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { AXIS, legendItems, lineSummary } from "./chartModel"
import { ChartTip } from "./ChartTip"
import { useWeekZoom } from "./useWeekZoom"
import { ZoomBar } from "./ZoomBar"
import "./exportSales.css"

export function WeekLines({ data, lines, unit, chartRef, weekKey, title, legend, digits }) {
  const { t } = useLocale()
  const compact = useCompact(unit)
  const fmt = digits == null ? compact : { ...compact, full: (v) => `${formatNumber(v, digits)} ${unit}` }
  const summaryId = useId()
  const weekText = (w) => t(weekKey, { w })
  const order = lines.map((l) => l.key)
  const zoomRef = useRef(null)
  const zoom = useWeekZoom(data, zoomRef)
  return (
    <>
      {legend ?? <Legend items={legendItems(lines)} />}
      <ChartBox holderRef={chartRef} height="clamp(18rem, 30vw, 30rem)">
        <div ref={zoomRef} className="cbot-zoom" onDoubleClick={zoom.reset}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={zoom.data}
              margin={{ top: 8, right: 12, bottom: 0, left: 2 }}
              aria-label={title}
              aria-describedby={summaryId}
              {...zoom.handlers}
            >
              <CartesianGrid vertical={false} />
              <XAxis dataKey="week" interval="preserveStartEnd" minTickGap={12} {...AXIS} />
              <YAxis tickFormatter={fmt.tick} width={52} {...AXIS} />
              <Tooltip filterNull={false} content={<ChartTip format={fmt.full} labelText={weekText} order={order} />} />
              { }
              {[...lines].reverse().map((l) => (
                <Line
                  key={l.key}
                  dataKey={l.key}
                  name={l.label}
                  stroke={l.token}
                  strokeWidth={l.width ?? 2}
                  strokeOpacity={l.opacity}
                  strokeDasharray={l.dashed === "long" ? "6 4" : l.dashed ? "1 5" : undefined}
                  strokeLinecap={l.dashed === true ? "round" : undefined}
                  dot={l.dots ? { r: 3 } : false}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              ))}
              {zoom.selection ? <ReferenceArea {...zoom.selection} className="cbot-zoom-area" /> : null}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartBox>
      <ZoomBar zoomed={zoom.zoomed} onReset={zoom.reset} />
      <p id={summaryId} className="sr-only">
        {lineSummary({ data, lines, format: fmt.full, weekText })}
      </p>
    </>
  )
}
