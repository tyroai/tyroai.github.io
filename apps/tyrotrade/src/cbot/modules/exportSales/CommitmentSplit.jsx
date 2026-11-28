import { Overall } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"
import { fmtVol } from "./format"
import { isNum, myLabel } from "./numeric"

/**
 * Satılan hacmin ne kadarı sevk edildi: birikmiş ihracat + açık satış = toplam taahhüt (MT).
 * Parçalardan biri eksikse ya da negatifse çizilmez; eksik değer 0 sayılmaz.
 */
export function CommitmentSplit({ snapshot }) {
  const { t } = useLocale()
  const now = (id) => snapshot.metrics.find((m) => m.id === id)?.now
  const shipped = now("accumulated")
  const waiting = now("outstanding")
  if (!isNum(shipped) || !isNum(waiting) || shipped < 0 || waiting < 0 || shipped + waiting <= 0) return null
  return (
    <Overall
      title={t("cbot.insight.sales.title")}
      subtitle={t("cbot.insight.sales.subtitle", { my: myLabel(snapshot.my), week: snapshot.week })}
      total={fmtVol(shipped + waiting)}
      unit="MT"
      segments={[
        { key: "shipped", label: t("cbot.insight.sales.shipped"), value: shipped, text: `${fmtVol(shipped)} MT` },
        { key: "waiting", label: t("cbot.insight.sales.waiting"), value: waiting, text: `${fmtVol(waiting)} MT` },
      ]}
      footer={t("cbot.insight.sales.note")}
    />
  )
}
