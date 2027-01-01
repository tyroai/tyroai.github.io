import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"

export function SkipFocus({ actions, t, row = false }) {
  return (
    <button
      type="button"
      className={row ? "kd-x kd-x-row kd-press" : "kd-x kd-press"}
      aria-label={t("kadran.act.skipFocus")}
      title={t("kadran.act.skipFocus")}
      onClick={actions.skipFocus}
    >
      <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
    </button>
  )
}
