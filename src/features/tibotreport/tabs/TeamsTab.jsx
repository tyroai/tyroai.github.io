import { useMemo } from "react"
import { CompareTable } from "../CompareTable"
import { RankCard } from "../RankCard"
import { useReport } from "../ReportContext"
import { Card, Section } from "../Section"
import { ShareBars } from "../ShareBars"
import { speedOf, weekdaysOf } from "../lib/breakdown"
import { FLAG } from "../lib/doc"
import { SPEED_KEYS } from "../lib/filters"
import { rank } from "../lib/stats"

/** Kim çözüyor: ekipler yan yana, ne kadar sürede kapanıyor, hangi gün geliyor, kimin üstünde. */
export function TeamsTab({ model }) {
  const { t, doc, words, open } = useReport()
  const { rows, previous } = model
  const skip = useMemo(() => (id) => !doc.names.team[id], [doc])
  const data = useMemo(() => {
    const named = (key) => (id) => !doc.names[key][id]
    const passed = (list) => list?.filter((i) => doc.cols.flags[i] & FLAG.handed) ?? null
    return {
      speed: speedOf(doc, rows),
      days: weekdaysOf(doc, rows),
      agents: rank(doc, rows, previous, "agent", named("agent")),
      handed: rank(doc, passed(rows), passed(previous), "topic"),
    }
  }, [doc, rows, previous])
  const closed = data.speed.reduce((n, c) => n + c, 0)
  const share = (n, total) => (total ? n / total : 0)
  return (
    <Section
      title={t("tibotReport.teams.title")}
      note={t("tibotReport.teams.note")}
      value={share(data.speed[0] + data.speed[1], closed)}
      tone="good"
    >
      <CompareTable kind="team" model={model} skip={skip} title={t("tibotReport.by.team")} />
      <div className="trp-golden">
        <Card title={t("tibotReport.speed.title")} tip={t("tibotReport.speed.tip")}>
          <ShareBars
            items={SPEED_KEYS.map((key, i) => ({
              key,
              level: i,
              name: t(`tibotReport.speed.${key}`),
              value: share(data.speed[i], closed),
              onClick: data.speed[i]
                ? () =>
                    open({
                      kind: "set",
                      id: `speed${i}`,
                      label: t(`tibotReport.speed.${key}`),
                      where: { speed: i },
                    })
                : undefined,
            }))}
          />
        </Card>
        <Card title={t("tibotReport.week.title")}>
          <ShareBars
            items={data.days.map((n, d) => ({
              key: d,
              name: words.weekday(d),
              value: share(n, rows.length),
              onClick: n
                ? () =>
                    open({
                      kind: "set",
                      id: `day${d}`,
                      label: words.weekday(d),
                      where: { weekday: d },
                    })
                : undefined,
            }))}
          />
        </Card>
      </div>
      <div className="trp-pair">
        <RankCard
          kind="agent"
          items={data.agents}
          title={t("tibotReport.agents.title")}
          tip={t("tibotReport.agents.tip")}
        />
        <RankCard
          kind="topic"
          items={data.handed}
          where={{ mark: "handed" }}
          title={t("tibotReport.passed.title")}
          tip={t("tibotReport.metric.handed.what")}
        />
      </div>
    </Section>
  )
}
