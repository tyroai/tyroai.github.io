import { useMemo } from "react"
import { Controls, Field } from "@/cbot/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useLocale } from "@/hooks/useLocale"
import { CHART_METRICS, weekChartLines } from "./chartModel"
import { salesWeekSeries } from "./salesLogic"
import { METRIC_KEY } from "./salesTableModel"
import { WeekLines } from "./WeekLines"

/**
 * Güncel MY'nin seçilen göstergesi: geçen yıl ve 5 yıl ortalamasıyla pazarlama haftası boyunca.
 * Dört gösterge adı bölümlü kontrole sığmaz (dar ekranda taşar), bu yüzden açılır seçici.
 */
export function SalesChart({ rows, my, metric, onMetric, chartRef, title }) {
  const { t } = useLocale()
  const data = useMemo(() => salesWeekSeries(rows, metric), [rows, metric])
  const label = t("cbot.exportSales.chart.metric")
  return (
    <>
      <Controls>
        <Field label={label}>
          <Select value={metric} onValueChange={(v) => v && onMetric(v)}>
            <SelectTrigger aria-label={label}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CHART_METRICS.map((id) => (
                <SelectItem key={id} value={id}>
                  {t(METRIC_KEY[id])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </Controls>
      <WeekLines
        data={data}
        lines={weekChartLines(my, t("cbot.exportSales.col.avg5"))}
        unit="MT"
        chartRef={chartRef}
        weekKey="cbot.exportSales.weekLabel"
        title={title}
      />
    </>
  )
}
