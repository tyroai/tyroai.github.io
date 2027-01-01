import { useMemo, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { SegmentedControl } from "@/components/common/SegmentedControl"
import { ageOf, listRequests } from "./lib/requests"
import { useReport } from "./ReportContext"

const URL = "/tibot#/requests/"
const FEW = 5
const MANY = 50

/** Tek talep: ne istendiği, numarası ve kimden; sağda süresi. Basınca Ticket'ta açılır. */
export function RequestRow({ i }) {
  const { t, doc, words } = useReport()
  const { cols, names } = doc
  const waits = cols.hours[i] < 0
  const form = cols.form[i]
    ? { kind: "form", id: cols.form[i] }
    : { kind: "topic", id: cols.topic[i] }
  const age = words.hours(Math.max(1, ageOf(doc, i)))
  return (
    <a className="trp-row" href={`${URL}${cols.no[i]}`} target="_blank" rel="noreferrer">
      <span className="trp-row-main trp-row-two">
        <span className="trp-row-name">{words.nameOf(doc, form)}</span>
        <span className="trp-row-sub">
          {[
            `#${cols.no[i]}`,
            words.dayOf(doc, cols.day[i]),
            words.fullName(doc, { kind: "dept", id: cols.dept[i] }),
          ].join(" · ")}
          {names.person[cols.person[i]] && (
            <span data-private=""> · {names.person[cols.person[i]]}</span>
          )}
        </span>
      </span>
      <span className="trp-row-count" data-waits={waits || undefined}>
        {waits ? t("tibotReport.requests.waits", { d: age }) : age}
      </span>
      <HugeiconsIcon icon={ArrowUpRight01Icon} strokeWidth={2} aria-hidden="true" />
    </a>
  )
}

/** Sayının arkasındaki talepler: en yeniler ya da en uzun sürenler, beşer beşer değil "Daha fazla" ile. */
export function RequestList({ rows, start = "new" }) {
  const { t, doc, words } = useReport()
  const [order, setOrder] = useState(start)
  const [all, setAll] = useState(false)
  const list = useMemo(
    () => listRequests(doc, rows, order, all ? MANY : FEW),
    [doc, rows, order, all],
  )
  if (!rows.length) return null
  return (
    <section>
      <div className="trp-requests-head">
        <h3 className="trp-card-title">{t("tibotReport.requests.title")}</h3>
        <SegmentedControl
          label={t("tibotReport.sort")}
          value={order}
          onChange={setOrder}
          options={["new", "long"].map((value) => ({
            value,
            label: t(`tibotReport.requests.${value}`),
          }))}
        />
      </div>
      <ul className="trp-rows trp-oldest">
        {list.map((i) => (
          <li key={doc.cols.no[i]}>
            <RequestRow i={i} />
          </li>
        ))}
      </ul>
      {rows.length > FEW && (
        <ActionButton
          tone="plain"
          size="inline"
          className="trp-more"
          aria-expanded={all}
          onClick={() => setAll((v) => !v)}
        >
          {all ? t("tibotReport.less") : t("tibotReport.more")}
        </ActionButton>
      )}
      {all && rows.length > MANY && (
        <p className="trp-detail-note">
          {t("tibotReport.requests.first", { n: words.num(MANY), m: words.num(rows.length) })}
        </p>
      )}
    </section>
  )
}
