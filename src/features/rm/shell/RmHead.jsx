import { HugeiconsIcon } from "@hugeicons/react"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import { RefreshButton } from "@/components/common/RefreshButton"
import { PageHeading } from "@/components/common/SectionHeading"
import { stamp } from "@/features/rm/lib/format"
import { useRmText } from "../data/useRmText"
import { InsightChips } from "../common/InsightChips"
import { useRm } from "./RmContext"

export function DataStamp({ className }) {
  const { rt, locale } = useRmText()
  const { edit, data } = useRm()
  const m = data.meta
  if (!m?.modifiedOn) return null
  return (
    <span
      className={
        "inline-flex h-8 items-center gap-1.5 rounded-full bg-muted/60 px-3 text-xs text-muted-foreground tabular-nums dark:bg-white/[0.05] " +
        (className || "")
      }
    >
      <HugeiconsIcon icon={Clock01Icon} className="size-3.5" strokeWidth={1.8} />
      {rt(edit ? "rm.stamp.edit" : "rm.stamp.view", {
        time: stamp(m.modifiedOn, locale),
        who: m.modifiedBy || "—",
      })}
    </span>
  )
}

export function RmHead({ group, title, answer, insights, actions, stamp = true }) {
  const { rt } = useRmText()
  const { phone, data } = useRm()
  const head = (
    <PageHeading
      eyebrow={
        <>
          <span className="normal-case tracking-normal">tyro Project</span>
          {group ? <span className="whitespace-nowrap">· {group}</span> : null}
        </>
      }
      title={title}
      description={answer ? <span dir="auto">{answer}</span> : null}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {stamp && !phone && <DataStamp />}
          <RefreshButton
            iconOnly={phone}
            busy={data.status === "refreshing"}
            onRefresh={data.reload}
          />
          {actions}
        </div>
      }
    />
  )
  if (!insights?.length) return head
  return (
    <div className="flex min-w-0 flex-col gap-3.5">
      {head}
      <InsightChips items={insights} label={rt("rm.ins.label")} scroll={phone} />
    </div>
  )
}
