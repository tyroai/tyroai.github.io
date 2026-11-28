import { HugeiconsIcon } from "@hugeicons/react"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { Controls, Field, Segmented } from "@/cbot/ui"
import { Input } from "@/components/ui/input"
import { useLocale } from "@/hooks/useLocale"

/** Buğday türü (yalnız birden çok tür varsa) ve eyalet araması. */
export function CalendarControls({ crops, cropId, onCrop, query, onQuery }) {
  const { t } = useLocale()
  const pick = t("cbot.calendar.variant.pick")
  return (
    <Controls>
      {crops.length > 1 ? (
        <Field label={pick}>
          <Segmented
            value={cropId}
            onChange={onCrop}
            label={pick}
            options={crops.map((c) => ({ value: c.id, label: t(`cbot.calendar.variant.${c.variant}`) }))}
          />
        </Field>
      ) : null}
      <Field label={t("cbot.calendar.col.state")}>
        <span className="cbot-cal-search">
          <span className="cbot-cal-search-icon" aria-hidden="true">
            <HugeiconsIcon icon={Search01Icon} size={14} strokeWidth={2} />
          </span>
          <Input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={t("cbot.calendar.search.hint")}
            aria-label={t("cbot.calendar.search")}
          />
        </span>
      </Field>
    </Controls>
  )
}
