import { useEffect, useRef } from "react"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import { HugeiconsIcon } from "@hugeicons/react"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { InlineAction } from "@/components/ui/inline-action"
import { useLocale } from "@/hooks/useLocale"

export function RefreshButton({ onRefresh, busy = false, iconOnly = false, label, className }) {
  const { t } = useLocale()
  const pending = useRef(null)

  useEffect(() => {
    const p = pending.current
    if (!p) return
    if (busy) p.seen = true
    else if (p.seen) {
      pending.current = null
      p.resolve(true)
    }
  }, [busy])

  const run = () => {
    const result = onRefresh?.()
    if (result && typeof result.then === "function") return result
    return new Promise((resolve) => {
      const p = { resolve, seen: false }
      pending.current = p
      setTimeout(() => {
        if (pending.current !== p || p.seen) return
        pending.current = null
        resolve(true)
      }, 600)
    })
  }

  return (
    <InlineAction
      icon={RefreshIcon}
      label={label ?? t("toolbar.refresh")}
      busyLabel={t("toolbar.refreshing")}
      doneLabel={t("toolbar.refreshDone")}
      busy={busy}
      iconOnly={iconOnly}
      onAction={run}
      className={className}
    />
  )
}

export function RefreshMenuItem({ onSelect, disabled = false, className }) {
  const { t } = useLocale()
  return (
    <DropdownMenuItem onSelect={onSelect} disabled={disabled} className={className}>
      <HugeiconsIcon icon={RefreshIcon} strokeWidth={1.8} />
      {t("toolbar.refresh")}
    </DropdownMenuItem>
  )
}
