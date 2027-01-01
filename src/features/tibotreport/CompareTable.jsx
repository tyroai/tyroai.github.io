import { useMemo, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { SegmentedControl } from "@/components/common/SegmentedControl"
import { Delta } from "./Delta"
import { TOPIC_ICONS } from "./look"
import { PickName } from "./PickName"
import { useReport } from "./ReportContext"
import { compareOf, sortCompare, toneOf } from "./lib/breakdown"

const KEYS = ["count", "hours", "slow", "handed", "happy"]
const FEW = 9
const MANY = 30

/**
 * Yan yana karşılaştırma: her satır bir konu, departman ya da ekip; sütunlar aynı beş soru. Sütun
 * başlığı sıralar (yeniden basınca ters), satır ayrıntıyı açar. Dar kapta tek ölçü sütunu görünür,
 * hangisi olduğu üstteki seçimden. Az talepli kalemde oran yerine çizgi.
 */
export function CompareTable({ kind, model, skip, title }) {
  const { t, doc, words, open } = useReport()
  const [key, setKey] = useState("count")
  const [flip, setFlip] = useState(false)
  const [all, setAll] = useState(false)
  const rows = useMemo(
    () => compareOf(doc, model.rows, model.previous, kind, skip),
    [doc, model.rows, model.previous, kind, skip],
  )
  const sorted = useMemo(() => sortCompare(rows, key, flip), [rows, key, flip])
  const topic = kind === "topic"
  // Departman ve ekipte çubuğun turuncu ucu: üç günü aşan pay.
  const late = (r) => (topic ? 0 : (r.slow ?? 0))
  const top = Math.max(...rows.map((r) => r.count), 1)
  const sortBy = (next) => {
    setFlip(next === key && !flip)
    setKey(next)
  }
  const show = {
    count: words.num,
    hours: words.hours,
    slow: words.pct,
    handed: words.pct,
    happy: words.exact,
  }
  const name = (k) => t(`tibotReport.col.${k}`)
  return (
    <section className="trp-card trp-compare" aria-label={title} data-key={key}>
      <div className="trp-compare-pick">
        <SegmentedControl
          label={t("tibotReport.sort")}
          value={key}
          onChange={sortBy}
          options={KEYS.map((value) => ({ value, label: name(value) }))}
        />
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">{title}</th>
            {KEYS.map((k) => (
              <th
                key={k}
                scope="col"
                data-col={k}
                aria-sort={k === key ? (flip ? "ascending" : "descending") : undefined}
              >
                <button
                  type="button"
                  title={t(`tibotReport.col.${k}.what`)}
                  onClick={() => sortBy(k)}
                >
                  <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={2.2} aria-hidden="true" />
                  {name(k)}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.slice(0, all ? MANY : FEW).map((r) => (
            <tr
              key={r.id}
              data-topic={topic ? r.id : undefined}
              onClick={() => open({ kind, id: r.id })}
            >
              <th scope="row">
                <button
                  type="button"
                  className="trp-compare-name w-full"
                  onClick={(e) => {
                    e.stopPropagation()
                    open({ kind, id: r.id })
                  }}
                >
                  {topic && (
                    <span className="trp-row-icon">
                      <HugeiconsIcon
                        icon={TOPIC_ICONS[r.id]}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </span>
                  )}
                  <span className="trp-row-main">
                    <PickName pick={{ kind, id: r.id }} />
                    <span className="trp-row-track trp-split" aria-hidden="true">
                      <span style={{ width: `${(r.count / top) * (1 - late(r)) * 100}%` }} />
                      {late(r) > 0 && (
                        <span style={{ width: `${(r.count / top) * late(r) * 100}%` }} />
                      )}
                    </span>
                  </span>
                </button>
              </th>
              {KEYS.map((k) => (
                <td key={k} data-col={k} data-tone={toneOf(k, r[k], model.stat)}>
                  {r[k] == null ? "—" : show[k](r[k])}
                  {k === "count" && <Delta now={r.count} before={r.before} />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="trp-key">
        {!topic && (
          <span>
            <i className="trp-dot" data-tone="watch" aria-hidden="true" />
            {t("tibotReport.key.late")}
          </span>
        )}
        <span className="trp-key-tone" data-tone="watch">
          {t("tibotReport.key.high")}
        </span>
        <span className="trp-key-tone" data-tone="good">
          {t("tibotReport.key.low")}
        </span>
      </p>
      {sorted.length > FEW && (
        <ActionButton
          tone="plain"
          size="inline"
          className="trp-more"
          aria-expanded={all}
          onClick={() => setAll((v) => !v)}
        >
          {t(all ? "tibotReport.less" : "tibotReport.more")}
        </ActionButton>
      )}
    </section>
  )
}
