import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Database01Icon from "@hugeicons/core-free-icons/Database01Icon"
import { EmptyState, Skeleton } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"

/**
 * Yükleniyor / okunamadı / veri yok: üçü AYRI durum ("soramadık ≠ veri yok"). Hazır ve dolu
 * veride `null` döner; sayfa kendi içeriğini çizer.
 */
export function DataState({ status, empty = false, emptyKey = "cbot.state.empty", emptyVars }) {
  const { t } = useLocale()
  if (status === "loading") return <Skeleton height="12rem" />
  if (status === "error") {
    return (
      <div className="cbot-card">
        <EmptyState icon={Alert02Icon} title={t("cbot.state.errorTitle")}>
          {t("cbot.state.errorBody")}
        </EmptyState>
      </div>
    )
  }
  if (empty) {
    const text = Object.entries(emptyVars ?? {}).reduce((acc, [k, v]) => acc.replace(`{${k}}`, v), t(emptyKey))
    return (
      <div className="cbot-card">
        <EmptyState icon={Database01Icon}>{text}</EmptyState>
      </div>
    )
  }
  return null
}
