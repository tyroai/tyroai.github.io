import { HugeiconsIcon } from "@hugeicons/react"
import FilterHorizontalIcon from "@hugeicons/core-free-icons/FilterHorizontalIcon"
import Presentation01Icon from "@hugeicons/core-free-icons/Presentation01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { RefreshButton } from "@/components/common/RefreshButton"
import { useIsMobile } from "@/hooks/use-mobile"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { useReport } from "../ReportContext"
import { PeriodBar } from "./PeriodBar"
import { ShareMenu } from "./ShareMenu"
import { ViewsMenu } from "./ViewsMenu"

/** Her sekmede aynı araçlar: dönem, Filtre, Görünümlerim (telefonda alttaki satırda), Sunum
 * (telefonda Paylaş'ın içinde), Paylaş, Yenile. */
export function PageTools({
  period,
  onPeriod,
  count,
  onFilter,
  query,
  onRefresh,
  onPresent,
  ...share
}) {
  const { t, words } = useReport()
  const phone = useIsMobile()
  // Dar masaüstünde başlık bölünmesin: Filtre dışındakiler yalnız simge.
  const tight = useMediaQuery("(max-width: 1535px)")
  return (
    <div className="trp-tools">
      <PeriodBar period={period} onPeriod={onPeriod} />
      <ActionButton
        tone={phone ? "plain" : "soft"}
        iconOnly={phone}
        onClick={onFilter}
        aria-label={
          count ? t("tibotReport.filter.open", { n: words.num(count) }) : t("tibotReport.filter")
        }
        className="trp-filter-button"
      >
        <HugeiconsIcon icon={FilterHorizontalIcon} strokeWidth={1.9} aria-hidden="true" />
        {!phone && t("tibotReport.filter")}
        {count > 0 && <b aria-hidden="true">{words.num(count)}</b>}
      </ActionButton>
      {!phone && <ViewsMenu query={query} filters={share.filters} tight={tight} />}
      {!phone && onPresent && (
        <ActionButton
          tone="soft"
          iconOnly={tight}
          title={tight ? t("tibotReport.present") : undefined}
          aria-label={t("tibotReport.present")}
          onClick={onPresent}
        >
          <HugeiconsIcon icon={Presentation01Icon} strokeWidth={1.9} aria-hidden="true" />
          {!tight && t("tibotReport.present")}
        </ActionButton>
      )}
      <ShareMenu
        {...share}
        onPresent={phone ? onPresent : undefined}
        period={period}
        phone={phone}
        tight={tight}
      />
      <RefreshButton onRefresh={onRefresh} iconOnly={phone || tight} />
    </div>
  )
}
