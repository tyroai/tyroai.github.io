import { useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"
import { openDelegations } from "@/lib/selfServiceDelegations"
import { inYear } from "@/lib/selfServiceModel"
import { isPanelTab, SHEET_TABS } from "../kinds"
import { usePhone } from "../layout/phone"
import { TextTabs } from "./TextTabs"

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
      size={phone ? "md" : "lg"}
      className={phone ? "gap-4" : undefined}
    />
  )
}
