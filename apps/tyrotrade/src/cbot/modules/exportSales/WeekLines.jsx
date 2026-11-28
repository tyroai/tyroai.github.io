import { useId } from "react"
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ChartBox, Legend } from "@/cbot/ui"
import { useCompact } from "@/components/chat/chartTokens"
import { useLocale } from "@/hooks/useLocale"
import { AXIS, legendItems, lineSummary } from "./chartModel"
import { ChartTip } from "./ChartTip"

/**
 * Pazarlama haftası ekseninde çizgiler: güncel MY, geçen yıl, ortalama. İki ihracat modülü de kullanır.
 * `lines`: [{ key, label, token, kind, dashed? }]; `data`: [{ week, [key]: değer | null }].
 * Gösterge HTML olarak üstte durur: Recharts'ın kendi göstergesi PNG'ye ikinci bir svg sokar.
 * `title` grafiğin erişilebilir adıdır; özet cümlesi ekran okuyucuya son dolu haftayı okur.
 */
export function WeekLines({ data, lines, unit, chartRef, weekKey, title }) {
  const { t } = useLocale()
  const fmt = useCompact(unit)
  const summaryId = useId()
  const weekText = (w) => t(weekKey, { w })
  const order = lines.map((l) => l.key)
  return (
    <>
      <Legend items={legendItems(lines)} />
      <ChartBox holderRef={chartRef}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 2 }} aria-label={title} aria-describedby={summaryId}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="week" interval="preserveStartEnd" minTickGap={12} {...AXIS} />
            <YAxis tickFormatter={fmt.tick} width={52} {...AXIS} />
            <Tooltip filterNull={false} content={<ChartTip format={fmt.full} labelText={weekText} order={order} />} />
            {/* Ters sırada çizilir: ilk satır (güncel MY) en üstte kalır. */}
            {[...lines].reverse().map((l) => (
              <Line
                key={l.key}
                dataKey={l.key}
                name={l.label}
                stroke={l.token}
                strokeWidth={l.width ?? 2}
                strokeDasharray={l.dashed ? "1 5" : undefined}
                strokeLinecap={l.dashed ? "round" : undefined}
                dot={l.dots ? { r: 3 } : false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartBox>
      <p id={summaryId} className="sr-only">
        {lineSummary({ data, lines, format: fmt.full, weekText })}
      </p>
    </>
  )
}
