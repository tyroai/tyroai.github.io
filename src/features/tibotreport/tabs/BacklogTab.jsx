import { useMemo } from "react"
import { FlowCard } from "../FlowCard"
import { MonthBars } from "../MonthBars"
import { PickName } from "../PickName"
import { useReport } from "../ReportContext"
import { RequestRow } from "../RequestList"
import { Card, Section } from "../Section"
import { oldestOpen, openBy } from "../lib/breakdown"
import { monthOf } from "../lib/period"
import { monthly } from "../lib/stats"

const AGES = ["week", "month", "old"]
const ROWS = 6
const OLDEST = 10
const WAITING = { status: "open" }

function OpenList({ kind, items }) {
  const { t, words, open } = useReport()
  const top = Math.max(...items.map((r) => r.open), 1)
  return (
    <ul className="trp-rows">
      {items.slice(0, ROWS).map((r) => (
        <li key={r.id}>
          <button
            type="button"
            className="trp-row w-full"
            onClick={() => open({ kind, id: r.id, where: WAITING })}
          >
            <span className="trp-row-main">
              <PickName pick={{ kind, id: r.id }} />
              <span className="trp-row-track trp-aged" aria-hidden="true">
                <span data-age="old" style={{ width: `${(r.old / top) * 100}%` }} />
                <span style={{ width: `${((r.open - r.old) / top) * 100}%` }} />
              </span>
            </span>
            <span className="trp-row-count">{words.num(r.open)}</span>
            <span className="trp-row-old">
              {r.old > 0 && t("tibotReport.backlog.old", { n: words.num(r.old) })}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Ne bekliyor: şu an açık iş, yaşı ve ay sonlarındaki seyri; kimde, hangi konuda, en eskiler. */
export function BacklogTab({ model }) {
  const { t, doc, words, open } = useReport()
  const { all, backlog } = model
  const data = useMemo(
    () => ({
      months: monthly(doc, all, "backlog"),
      teams: openBy(doc, all, "team"),
      topics: openBy(doc, all, "topic"),
      oldest: oldestOpen(doc, all, OLDEST),
    }),
    [doc, all],
  )
  const now = monthOf(doc.base, doc.today)
  const { cols } = doc
  return (
    <Section
      title={t("tibotReport.waiting.title")}
      note={t("tibotReport.state.note")}
      value={backlog.open ? backlog.old / backlog.open : 0}
      tone="watch"
    >
      <div className="trp-stage trp-golden" data-flip="">
        <button
          type="button"
          className="trp-open"
          data-press="none"
          onClick={() => open({ kind: "metric", id: "backlog" })}
        >
          <span className="trp-hero-period">{t("tibotReport.backlog.title")}</span>
          <b className="trp-hero-number">{words.num(backlog.open)}</b>
          <span className="trp-ages" aria-hidden="true">
            {AGES.map(
              (k, i) =>
                backlog.ages[i] > 0 && (
                  <span key={k} data-age={k} style={{ flexGrow: backlog.ages[i] }} />
                ),
            )}
          </span>
          <span className="trp-legend">
            {AGES.map((k, i) => (
              <span key={k} data-age={k}>
                {t(`tibotReport.age.${k}`)} <b>{words.num(backlog.ages[i])}</b>
              </span>
            ))}
          </span>
        </button>
        <div>
          <p className="trp-hero-period">{t("tibotReport.waiting.months")}</p>
          <MonthBars
            values={data.months}
            months={{ from: now, to: now }}
            label={(v) => words.num(v ?? 0)}
            title={t("tibotReport.waiting.months")}
          />
        </div>
      </div>
      <FlowCard rows={all} />
      {backlog.open > 0 && (
        <>
          <div className="trp-pair">
            <Card title={t("tibotReport.waiting.teams")}>
              <OpenList kind="team" items={data.teams} />
            </Card>
            <Card title={t("tibotReport.waiting.topics")}>
              <OpenList kind="topic" items={data.topics} />
            </Card>
          </div>
          <Card title={t("tibotReport.oldest.title")} tip={t("tibotReport.oldest.tip")}>
            <ul className="trp-rows trp-oldest">
              {data.oldest.map((i) => (
                <li key={cols.no[i]}>
                  <RequestRow i={i} />
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </Section>
  )
}
