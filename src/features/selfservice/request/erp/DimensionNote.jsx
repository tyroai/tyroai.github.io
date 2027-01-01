import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import { useLocale } from "@/hooks/useLocale"

/**
 * Masraf formunun başındaki uyarı: sahibin ERP istihdamında departman / maliyet merkezi yok, masraf
 * kaydedilemez; İK'dan ne isteneceği (`useOwnerDimension`). Form açılınca görünür, kişi alanları
 * doldurmadan bilir. `blocked`: `{ company, other }` ya da `null`.
 */
export function DimensionNote({ blocked }) {
  const { t } = useLocale()
  if (!blocked) return null
  const who = blocked.other ? "other" : "self"
  const company = blocked.company || "—"
  return (
    <div
      role="alert"
      className="mb-5 flex items-start gap-3 rounded-2xl bg-warning/12 px-4 py-3 text-[0.8125rem] leading-snug shorter:mb-4"
    >
      <HugeiconsIcon
        icon={Alert02Icon}
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-warning-ink"
        strokeWidth={1.9}
      />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{t(`selfService.erp.dimension.title.${who}`)}</p>
        <p className="mt-0.5 text-foreground/70">
          {t(`selfService.erp.dimension.body.${who}`, { company })}
        </p>
      </div>
    </div>
  )
}
