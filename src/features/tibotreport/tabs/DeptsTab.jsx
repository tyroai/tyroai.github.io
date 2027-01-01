import { useMemo } from "react"
import { CompareTable } from "../CompareTable"
import { Matrix } from "../Matrix"
import { RankCard } from "../RankCard"
import { useReport } from "../ReportContext"
import { Card, Section } from "../Section"
import { FLAG } from "../lib/doc"
import { heatOf } from "../lib/breakdown"
import { monthOf, monthStart } from "../lib/period"
import { rank } from "../lib/stats"

const ROWS = 8
const MONTHS = 12

/** Kimden geliyor: departmanlar yan yana, hangi ay yoğunlaştıkları, ülkeler ve en çok açanlar. */
export function DeptsTab({ model }) {
  const { t, doc, words, open } = useReport()
  const { rows, previous, depts, all, hiddenDept } = model
  const lists = useMemo(() => {
    const named = (key) => (id) => !doc.names[key][id]
    const again = (list) => list?.filter((i) => doc.cols.flags[i] & FLAG.repeat) ?? null
    return {
      country: rank(doc, rows, previous, "country", named("country")),
      person: rank(doc, rows, previous, "person", named("person")),
      repeat: rank(doc, again(rows), again(previous), "person", named("person")),
    }
  }, [doc, rows, previous])
  const last = monthOf(doc.base, doc.today)
  const months = Math.min(MONTHS, last + 1)
  const heat = useMemo(
    () =>
      heatOf(
        doc,
        all,
        depts.slice(0, ROWS).map((d) => d.id),
        "dept",
        months,
      ).map((r) => ({
        ...r,
        name: words.nameOf(doc, { kind: "dept", id: r.id }),
        under: words.underOf(doc, { kind: "dept", id: r.id }),
      })),
    [doc, all, depts, months, words],
  )
  const top = depts.slice(0, 3).reduce((n, r) => n + r.count, 0)
  return (
    <Section
      title={t("tibotReport.depts.title")}
      note={t("tibotReport.depts.note")}
      value={top / rows.length}
    >
      <CompareTable kind="dept" model={model} skip={hiddenDept} title={t("tibotReport.by.dept")} />
      <div className="trp-golden">
        <Card title={t("tibotReport.heat.title")} tip={t("tibotReport.heat.tip")}>
          <Matrix
            end
            peak
            title={t("tibotReport.heat.title")}
            columns={Array.from({ length: months }, (_, m) => ({
              key: m,
              name: words.monthName(doc.base, last - months + 1 + m),
            }))}
            rows={heat}
            format={words.num}
            onRow={(id) => open({ kind: "dept", id })}
            onCell={(id, m) => {
              const month = last - months + 1 + m
              open({
                kind: "dept",
                id,
                range: {
                  from: monthStart(doc.base, month),
                  to: Math.min(doc.today, monthStart(doc.base, month + 1) - 1),
                },
              })
            }}
          />
        </Card>
        <RankCard kind="country" items={lists.country} title={t("tibotReport.dim.country")} />
      </div>
      <div className="trp-pair">
        <RankCard kind="person" items={lists.person} title={t("tibotReport.by.person")} />
        <RankCard
          kind="person"
          items={lists.repeat}
          where={{ mark: "repeat" }}
          title={t("tibotReport.again.title")}
          tip={t("tibotReport.again.tip")}
        />
      </div>
    </Section>
  )
}
