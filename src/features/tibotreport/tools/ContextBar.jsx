import { HugeiconsIcon } from "@hugeicons/react"
import ArrowReloadHorizontalIcon from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon"
import { useReport } from "../ReportContext"
import { comparisonOf, periodOfDays } from "../lib/period"
import { ActiveFilters } from "./ActiveFilters"
import { ViewsMenu } from "./ViewsMenu"

const OTHER = { year: "previous", previous: "year", custom: "year" }

/**
 * Her sekmede aynı satır: hangi dönem, kaç talep, neye göre (basınca öteki karşılaştırmaya geçer) ve açık
 * filtreler. Karşılaştırma sekmesinin kendi seçicisi var (`chosen`), orada yalnız yazı. Bekleyen iş dönemden bağımsızdır, satır bunu söyler.
 */
export function ContextBar({ model, period, waiting, chosen, filters, onFilters, query, phone }) {
  const { t, doc, words, setPrefer } = useReport()
  const { base, today } = doc
  const { comparison } = model
  const other = comparison && OTHER[comparison.kind]
  const canSwap = !chosen && other && comparisonOf(base, today, period, other)?.kind === other
  const versus =
    comparison &&
    t(`tibotReport.versus.${comparison.kind}`, {
      p: words.periodName(base, periodOfDays(base, today, comparison.from, comparison.to)),
    })
  return (
    <div className="trp-context">
      {waiting ? (
        <p>
          <b>{t("tibotReport.now")}</b>
        </p>
      ) : (
        <p>
          <b>{words.periodName(base, period)}</b>
          <span>{t("tibotReport.context.count", { n: words.num(model.rows.length) })}</span>
          {!comparison && <span>{t("tibotReport.noCompare")}</span>}
          {comparison && !canSwap && <span>{versus}</span>}
        </p>
      )}
      <div className="trp-context-row">
        {phone && <ViewsMenu query={query} filters={filters} phone />}
        {!waiting && canSwap && (
          <button
            type="button"
            className="trp-chip"
            title={t("tibotReport.context.swap")}
            onClick={() => setPrefer(other)}
          >
            {versus}
            <HugeiconsIcon icon={ArrowReloadHorizontalIcon} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
        <ActiveFilters filters={filters} onFilters={onFilters} />
      </div>
    </div>
  )
}
