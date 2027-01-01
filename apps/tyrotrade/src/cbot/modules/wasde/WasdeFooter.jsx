import { Freshness } from "@/cbot/components/Freshness"
import { CardFoot, TermText } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"

export function WasdeFooter({ freshness, source, chartMode, mode, stuFormula }) {
  const { t } = useLocale()
  return (
    <CardFoot
      meta={<Freshness {...freshness} />}
      notes={[source]}
      more={[
        chartMode ? t(`cbot.wasde.note.${mode}`) : null,
        chartMode && mode === "years" ? t("cbot.wasde.note.stats") : null,
        t("cbot.wasde.note.units"),
        stuFormula ? <TermText>{t(`cbot.wasde.note.${stuFormula}`)}</TermText> : null,
      ]}
    />
  )
}
