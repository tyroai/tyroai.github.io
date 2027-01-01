import { useReport } from "../ReportContext"
import { PRESETS, periodOfDays, presetOf, presetPeriod, rangeOf } from "../lib/period"
import { RangePanel } from "./RangePanel"
import { RangeSegments } from "./RangeSegments"

/** Dönem: beş sabit seçenek ve kendi tarih aralığın. Çubuktan seçilen ay da son seçenekte yazar. */
export function PeriodBar({ period, onPeriod }) {
  const { t, doc, words } = useReport()
  const { base, today } = doc
  const preset = presetOf(base, today, period)
  return (
    <RangeSegments
      label={t("tibotReport.period")}
      value={preset}
      options={PRESETS.map((value) => ({ value, label: t(`tibotReport.preset.${value}`) }))}
      onChange={(v) => onPeriod(presetPeriod(base, today, v))}
      customLabel={preset ? undefined : words.periodName(base, period)}
      panel={(close) => (
        <RangePanel
          range={rangeOf(base, today, period)}
          onApply={({ from, to }) => {
            close()
            onPeriod(periodOfDays(base, today, from, to))
          }}
        />
      )}
    />
  )
}
