import { useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"
import { openDelegations } from "@/lib/selfServiceDelegations"
import { inYear } from "@/lib/selfServiceModel"
import { isPanelTab, SHEET_TABS } from "../kinds"
import { usePhone } from "../layout/phone"
import { TextTabs } from "./TextTabs"

/**
 * Sekmeler: İzinler · Masraflar · İş avansları · Temsilciler — altı çizili sade metin, yanında
 * seçili dönemdeki kayıt sayısı soluk (Temsilciler'de yıla bağlı olmayan yürürlükteki ve
 * başlayacak atama sayısı). WAI-ARIA sekme kalıbı (`TextTabs` › `tabs`): yalnız seçili sekme sekme
 * durağı, oklar · Home · End sekmeyi değiştirir. Telefonda kısa adlar, sığmazsa şerit kayar.
 */
export function RecordTabs({ data, tab, year, onTab }) {
  const { t } = useLocale()
  const phone = usePhone()
  const options = useMemo(
    () =>
      SHEET_TABS.map((it) => {
        const rows = data?.[it.data]
        const count = !rows
          ? null
          : isPanelTab(it.id)
            ? openDelegations(rows)
            : inYear(rows, year).length
        return {
          value: it.id,
          label: t(`selfService.tab.${it.id}`),
          // Telefonda tekil kısa ad ("Masraf"): dört sekme bir satıra sığsın.
          short: t(`selfService.tabMini.${it.id}`),
          count,
        }
      }),
    [data, year, t],
  )
  return (
    <TextTabs
      kind="tabs"
      label={t("selfService.records")}
      options={options}
      value={tab}
      onChange={onTab}
      idPrefix="ss-tab"
      controls="ss-panel"
      rail
      // Masaüstünde sayfanın ana gezinmesi biraz iri. Telefonda olağan boy, kısa adlar, sıkı
      // aralık: dört sekme eşit ende sığmıyordu (ad kesilirdi); sığmayan dilde şerit kayar.
      size={phone ? "md" : "lg"}
      className={phone ? "gap-4" : undefined}
    />
  )
}
