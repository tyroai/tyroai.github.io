import { Button } from "@/components/ui/button"
import { useLocale } from "@/hooks/useLocale"

export function ZoomBar({ zoomed, onReset }) {
  const { t } = useLocale()
  return (
    <div className="cbot-zoom-bar">
      <span className="t-callout l3">{t("cbot.zoom.hint")}</span>
      {zoomed ? (
        <Button type="button" variant="ghost" size="sm" onClick={onReset}>
          {t("cbot.zoom.reset")}
        </Button>
      ) : null}
    </div>
  )
}
