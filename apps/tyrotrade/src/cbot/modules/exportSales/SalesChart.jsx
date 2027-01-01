import { Controls, Field } from "@/cbot/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useLocale } from "@/hooks/useLocale"
import { CHART_METRICS } from "./chartModel"
import { SeasonField, SeasonLegend } from "./SeasonControls"
import { METRIC_KEY } from "./salesTableModel"
import { WeekLines } from "./WeekLines"

export function SalesChart({ metric, onMetric, season, chartRef, title }) {
  const { t } = useLocale()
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
        <SeasonField seasons={season.seasons} value={season.my} onChange={season.setMy} />
      </Controls>
      <WeekLines
        data={season.data}
        lines={season.visible}
        unit="MT"
        chartRef={chartRef}
        weekKey="cbot.exportSales.weekLabel"
        title={title}
        legend={<SeasonLegend lines={season.lines} hidden={season.hidden} onToggle={season.toggle} />}
      />
    </>
  )
}
