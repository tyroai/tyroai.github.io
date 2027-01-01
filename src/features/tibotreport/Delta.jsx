import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDownRight01Icon from "@hugeicons/core-free-icons/ArrowDownRight01Icon"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import { change } from "./lib/stats"
import { useReport } from "./ReportContext"

const FEW = 10

export function Delta({ now, before, tone = "calm" }) {
  const { t, words } = useReport()
  if (before == null) return null
  const d = change(now, before)
  if (d == null) return <span className="trp-delta">{t("tibotReport.new")}</span>
  const flat = Math.abs(d) < 0.005
  const small = !flat && before < FEW
  return (
    <span className="trp-delta" data-tone={flat ? "calm" : tone}>
      {!flat && (
        <HugeiconsIcon
          icon={d > 0 ? ArrowUpRight01Icon : ArrowDownRight01Icon}
          strokeWidth={2.2}
          aria-hidden="true"
        />
      )}
      <span className="sr-only">{t(d > 0 ? "tibotReport.up" : "tibotReport.down")}</span>
      {small ? words.num(Math.abs(now - before)) : words.pct(Math.abs(d))}
    </span>
  )
}
