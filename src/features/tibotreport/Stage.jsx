import { Delta } from "./Delta"
import { MonthBars } from "./MonthBars"
import { useReport } from "./ReportContext"
import { verdictOf } from "./lib/verdict"
import { Figures } from "./Figures"

/** Dönemin tek cümlesi; bozulan ya da iyileşen göstergeye basınca ayrıntısı. */
function VerdictLine({ verdict }) {
  const { words, open } = useReport()
  const [demand, figure] = words.verdict(verdict)
  return (
    <p className="trp-verdict">
      {demand}{" "}
      {figure && (
        <button
          type="button"
          data-tone={verdict.figure.tone}
          onClick={() => open({ kind: "metric", id: verdict.figure.key })}
        >
          {figure}
        </button>
      )}
    </p>
  )
}

/** Açılış sahnesi: dönemin tek rakamı, ay ay seyri ve altında altı gösterge. */
export function Stage({ model, onMonth }) {
  const { t, words, open } = useReport()
  const { stat, before, figures } = model
  const verdict = verdictOf(stat.count, before?.count ?? null, figures)
  return (
    <section className="trp-stage" aria-labelledby="trp-count">
      {verdict && <VerdictLine verdict={verdict} />}
      <div className="trp-stage-top">
        <button
          type="button"
          className="trp-hero"
          data-press="none"
          onClick={() => open({ kind: "metric", id: "demand" })}
        >
          <span id="trp-count" className="trp-hero-number">
            {words.num(stat.count)}
            <small>{t("tibotReport.requests")}</small>
          </span>
          <span className="trp-hero-note">
            <Delta now={stat.count} before={before?.count} />
          </span>
        </button>
        <MonthBars
          values={model.demand}
          months={model.months}
          label={(v) => words.num(v ?? 0)}
          onPick={onMonth}
          title={t("tibotReport.byMonth")}
        />
      </div>
      <Figures figures={model.figures} />
    </section>
  )
}
