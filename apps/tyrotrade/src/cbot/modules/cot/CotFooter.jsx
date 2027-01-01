import { Freshness } from "@/cbot/components/Freshness"
import { CardFoot, Term } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"
import { compareText, oiText } from "./tableModel"
import { OI_TERM } from "./terms"
import { useCotFormat } from "./useCotFormat"

export function CotFooter({ freshness, snapshot, contract, basis, chartMode }) {
  const { t } = useLocale()
  const fmt = useCotFormat()
  const unitLine = contract.size
    ? t("cbot.cot.unitSize", { size: fmt.int(contract.size), kind: t(`cbot.cot.sizeUnit.${contract.sizeUnit}`) })
    : t("cbot.cot.unitOnly")
  return (
    <CardFoot
      meta={<Freshness {...freshness} />}
      notes={[t("cbot.cot.sourceLine"), t("cbot.cot.disclaimer")]}
      more={[
        <>
          <Term id={OI_TERM}>{t("cbot.cot.oi.label")}</Term>: {oiText(snapshot, fmt, t)}
        </>,
        chartMode ? null : compareText(snapshot, t),
        t(`cbot.cot.basis.${basis}.note`),
        unitLine,
        t("cbot.cot.disclaimerMore"),
      ]}
    />
  )
}
