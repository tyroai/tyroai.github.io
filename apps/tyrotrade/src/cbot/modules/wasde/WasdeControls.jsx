import { Controls, Field, Segmented } from "@/cbot/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useLocale } from "@/hooks/useLocale"

function Pick({ label, value, onChange, options }) {
  return (
    <Field label={label}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([id, text]) => (
            <SelectItem key={id} value={id}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/**
 * Bölge, kalem ve grafik türü (yalnız grafikte), aralık (grafikte, noktası yeterince çoksa), sezon (tablo ve tahmin geçmişi grafiği). Sezon
 * en sonda durur: grafik türü değişince öbür kontroller yerinden oynamaz.
 * ABD'nin iki tabanı (yerel birim / metrik) AYRI bölge seçeneğidir: birimler karışmaz.
 */
export function WasdeControls({ regions, region, onRegion, years, year, onYear, metrics, metric, onMetric, mode, onMode, range, onRange, rangeCount }) {
  const { t } = useLocale()
  const modeLabel = t("cbot.wasde.controls.mode")
  const rangeLabel = t("cbot.wasde.controls.range")
  return (
    <Controls>
      <Pick label={t("cbot.wasde.controls.region")} value={region} onChange={onRegion} options={regions} />
      {metrics ? <Pick label={t("cbot.wasde.controls.metric")} value={metric} onChange={onMetric} options={metrics} /> : null}
      {mode ? (
        <Field label={modeLabel}>
          <Segmented
            value={mode}
            onChange={onMode}
            label={modeLabel}
            options={[
              { value: "years", label: t("cbot.wasde.mode.years") },
              { value: "revisions", label: t("cbot.wasde.mode.revisions") },
            ]}
          />
        </Field>
      ) : null}
      {range ? (
        <Field label={rangeLabel}>
          <Segmented
            value={range}
            onChange={onRange}
            label={rangeLabel}
            options={[
              { value: "short", label: t(mode === "years" ? "cbot.wasde.range.seasons" : "cbot.wasde.range.reports", { n: rangeCount }) },
              { value: "all", label: t("cbot.wasde.range.all") },
            ]}
          />
        </Field>
      ) : null}
      {year ? <Pick label={t("cbot.wasde.controls.year")} value={year} onChange={onYear} options={years} /> : null}
    </Controls>
  )
}
