import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import { useLocale } from "@/hooks/useLocale"
import { countLabel } from "./countLabel"

export function CountText({ base, n }) {
  const { t, locale } = useLocale()
  return countLabel(t, locale, base, n)
}

export function GroupNote({ group }) {
  const { t } = useLocale()
  if (group === "other") {
    return (
      <HugeiconsIcon
        icon={Alert02Icon}
        aria-hidden="true"
        className="size-3.5 text-warning-ink"
        strokeWidth={2}
      />
    )
  }
  if (group === "business") {
    return (
      <span className="text-xs normal-case tracking-normal text-muted-foreground">
        · {t("authz.apps.public")}
      </span>
    )
  }
  return null
}
