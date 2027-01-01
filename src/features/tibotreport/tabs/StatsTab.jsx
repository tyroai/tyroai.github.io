import { useMemo, useState } from "react"
import { useReport } from "../ReportContext"
import { Section } from "../Section"
import { StatBox } from "../StatBox"
import { BOX_GROUPS, BOXES, boxData } from "../lib/boxes"
import "../stats.css"

/** Kutunun "i" balonu; yalnız başlığından anlaşılmayanlarda. */
const TIPS = {
  took: "tibotReport.agents.tip",
  closed: "tibotReport.stat.closed.tip",
  fast: "tibotReport.stat.fast.tip",
  waiting: "tibotReport.stat.open.tip",
  again: "tibotReport.again.tip",
  dept: "tibotReport.stat.dept.tip",
  company: "tibotReport.stat.company.tip",
  rise: "tibotReport.stat.rise.tip",
  deptOpen: "tibotReport.stat.open.tip",
  deptAgain: "tibotReport.again.tip",
  handed: "tibotReport.metric.handed.what",
  reopened: "tibotReport.metric.reopened.what",
  teamClosed: "tibotReport.stat.teamClosed.tip",
  teamOpen: "tibotReport.stat.open.tip",
}

/** Dönemin en'leri: kişiler, yerler, işler ve ekipler; her kutu bir sıralama. */
export function StatsTab({ model }) {
  const { t, doc } = useReport()
  const [only, setOnly] = useState(null)
  const data = useMemo(
    () => new Map(BOXES.map((box) => [box.key, boxData(doc, model, box)])),
    [doc, model],
  )
  const closed = model.rows.filter((i) => doc.cols.hours[i] >= 0).length
  return (
    <Section
      title={t("tibotReport.stats.title")}
      note={t("tibotReport.stats.note")}
      value={model.rows.length ? closed / model.rows.length : 0}
      tone="good"
    >
      <div role="group" aria-label={t("tibotReport.stats.groups")} className="trp-chips">
        {[null, ...BOX_GROUPS].map((group) => (
          <button
            key={group ?? "all"}
            type="button"
            className="trp-chip"
            aria-pressed={only === group}
            onClick={() => setOnly(group)}
          >
            {t(`tibotReport.stats.${group ?? "all"}`)}
          </button>
        ))}
      </div>
      {BOX_GROUPS.filter((group) => !only || only === group).map((group) => (
        <section key={group} className="tst-group" aria-label={t(`tibotReport.stats.${group}`)}>
          <h3>{t(`tibotReport.stats.${group}`)}</h3>
          <div className="trp-thirds">
            {BOXES.filter((box) => box.group === group).map((box) => (
              <StatBox
                key={box.key}
                box={box}
                data={data.get(box.key)}
                tip={TIPS[box.key] && t(TIPS[box.key])}
              />
            ))}
          </div>
        </section>
      ))}
    </Section>
  )
}
