import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ActionButton } from "@/components/common/ActionButton"
import { Delta } from "./Delta"
import { TOPIC_ICONS } from "./look"
import { PickName } from "./PickName"
import { useReport } from "./ReportContext"
import { Card } from "./Section"

const FEW = 5
const MANY = 12
const PEOPLE = new Set(["person", "agent"])

/** Çoktan aza sıralı liste: çubuk en büyüğe göre, satıra basınca ayrıntı. `where`: sayılanların koşulu. */
export function RankRows({ kind, items, limit = FEW, where, range, by }) {
  const { words, open } = useReport()
  const top = items[0]?.count || 1
  return (
    <ul className="trp-rows" data-private={PEOPLE.has(kind) ? "" : undefined}>
      {items.slice(0, limit).map((r) => (
        <li key={r.id}>
          <button
            type="button"
            className="trp-row w-full"
            data-topic={kind === "topic" ? r.id : undefined}
            onClick={() => open({ kind, id: r.id, where, range, by })}
          >
            {kind === "topic" && (
              <span className="trp-row-icon">
                <HugeiconsIcon icon={TOPIC_ICONS[r.id]} strokeWidth={1.8} aria-hidden="true" />
              </span>
            )}
            <span className="trp-row-main">
              <PickName pick={{ kind, id: r.id }} />
              <span className="trp-row-track" aria-hidden="true">
                <span style={{ width: `${(r.count / top) * 100}%` }} />
              </span>
            </span>
            <span className="trp-row-count">{words.num(r.count)}</span>
            <span className="trp-row-delta">
              <Delta now={r.count} before={r.before} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function RankCard({ kind, items, title, tip, where }) {
  const { t } = useReport()
  const [all, setAll] = useState(false)
  return (
    <Card title={title} tip={tip}>
      <RankRows kind={kind} items={items} limit={all ? MANY : FEW} where={where} />
      {items.length > FEW && (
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
    </Card>
  )
}
