import { useMemo } from "react"
import { CompareTable } from "../CompareTable"
import { Matrix } from "../Matrix"
import { RankCard } from "../RankCard"
import { useReport } from "../ReportContext"
import { Card, Section } from "../Section"
import { TOPIC_KEYS } from "../lib/doc"
import { groupBy, rank } from "../lib/stats"

const DEPTS = 8

/** Ne hakkında: konular yan yana, hangi departman hangi konuyu açıyor, hangi form ve serviste. */
export function TopicsTab({ model }) {
  const { t, doc, words, open } = useReport()
  const { rows, previous, depts, topics } = model
  const services = useMemo(
    () => rank(doc, rows, previous, "service", (id) => !doc.names.service[id]),
    [doc, rows, previous],
  )
  const map = useMemo(() => {
    const groups = groupBy(doc, rows, "dept")
    return depts.slice(0, DEPTS).map(({ id, count }) => {
      const byTopic = groupBy(doc, groups.get(id) ?? [], "topic")
      return {
        id,
        name: words.nameOf(doc, { kind: "dept", id }),
        under: words.underOf(doc, { kind: "dept", id }),
        values: TOPIC_KEYS.map((_, k) => (byTopic.get(k)?.length ?? 0) / count),
      }
    })
  }, [doc, rows, depts, words])
  const top = topics.slice(0, 3).reduce((n, r) => n + r.count, 0)
  return (
    <Section
      title={t("tibotReport.topics.title")}
      note={t("tibotReport.source.note")}
      value={top / rows.length}
    >
      <CompareTable kind="topic" model={model} title={t("tibotReport.by.topic")} />
      <Card title={t("tibotReport.map.title")} tip={t("tibotReport.map.tip")}>
        <Matrix
          title={t("tibotReport.map.title")}
          columns={TOPIC_KEYS.map((key, topic) => ({
            key,
            topic,
            name: t(`tibotReport.topic.${key}`),
          }))}
          rows={map}
          format={words.pct}
          onRow={(id) => open({ kind: "dept", id })}
          onCell={(id, topic) => open({ kind: "dept", id, where: { topic } })}
        />
      </Card>
      <div className="trp-pair">
        <RankCard kind="form" items={model.forms} title={t("tibotReport.by.form")} />
        <RankCard kind="service" items={services} title={t("tibotReport.dim.service")} />
      </div>
    </Section>
  )
}
