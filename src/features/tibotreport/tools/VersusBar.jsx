import { useReport } from "../ReportContext"
import { comparisonFrom, comparisonOf } from "../lib/period"
import { RangePanel } from "./RangePanel"
import { RangeSegments } from "./RangeSegments"

const KINDS = ["year", "previous"]

/** Neyle karşılaştırılsın: geçen yıl, önceki dönem (varsa) ya da takvimden seçilen başlangıç. */
export function VersusBar({ period, comparison, range }) {
  const { t, doc, setPrefer } = useReport()
  const { base, today } = doc
  const spanFrom = (day) => comparisonFrom(base, today, period, day)
  const last = today - (range.to - range.from)
  return (
    <RangeSegments
      label={t("tibotReport.compare.with")}
      title={t("tibotReport.compare.with")}
      align="start"
      customLabel={comparison ? undefined : t("tibotReport.compare.with")}
      value={comparison?.kind}
      // Verisi olmayan karşılaştırma seçenek olarak hiç çıkmaz.
      options={KINDS.filter((k) => comparisonOf(base, today, period, k)?.kind === k).map(
        (value) => ({ value, label: t(`tibotReport.race.${value}`) }),
      )}
      onChange={setPrefer}
      panel={(close) => (
        <RangePanel
          range={comparison ?? spanFrom(0)}
          spanFrom={spanFrom}
          last={last}
          hint={t("tibotReport.compare.hint")}
          onApply={({ from }) => {
            close()
            setPrefer(from)
          }}
        />
      )}
    />
  )
}
