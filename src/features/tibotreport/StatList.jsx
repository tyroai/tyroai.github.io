import { useMemo, useState } from "react"
import { ActionButton } from "@/components/common/ActionButton"
import { SearchField } from "@/components/common/SearchField"
import { fold } from "@/lib/fold"
import { useReport } from "./ReportContext"
import { StatRows } from "./StatBox"
import { boxData, boxOf } from "./lib/boxes"
import { periodOfDays } from "./lib/period"

const STEP = 25
const SEARCHABLE = 10

/** Kutunun tam listesi: arama, sıra ve devamı. Aranan ad asıl sırasıyla çıkar. */
export function StatList({ pick, model }) {
  const { t, doc, words } = useReport()
  const [query, setQuery] = useState("")
  const [limit, setLimit] = useState(STEP)
  const box = boxOf(pick.id)
  const items = useMemo(() => boxData(doc, model, box), [doc, model, box])
  const ranks = useMemo(() => new Map(items.map((r, i) => [r.id, i + 1])), [items])
  const q = fold(query.trim())
  const found = q
    ? items.filter((r) => fold(words.fullName(doc, { kind: box.kind, id: r.id })).includes(q))
    : items
  const top = Math.max(...items.map((r) => r.value), 1e-9)
  const { from, to } = model.range
  const when =
    box.where?.status === "open"
      ? t("tibotReport.now")
      : words.periodName(doc.base, periodOfDays(doc.base, doc.today, from, to))
  return (
    <>
      <p className="trp-detail-note">
        {when} · {t(`tibotReport.stats.count`, { n: words.num(items.length) })}
      </p>
      {items.length > SEARCHABLE && (
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder={t("tibotReport.filter.search", { d: t(`tibotReport.dim.${box.kind}`) })}
          label={t("tibotReport.filter.search", { d: t(`tibotReport.dim.${box.kind}`) })}
        />
      )}
      {found.length ? (
        <StatRows box={box} items={found.slice(0, limit)} top={top} ranks={ranks} />
      ) : (
        <p className="trp-none">{t("tibotReport.filter.none")}</p>
      )}
      {found.length > limit && (
        <ActionButton tone="soft" onClick={() => setLimit((n) => n + STEP)}>
          {t("tibotReport.more")}
        </ActionButton>
      )}
    </>
  )
}
