import { HugeiconsIcon } from "@hugeicons/react"
import { notify } from "@/lib/notify"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Pdf01Icon from "@hugeicons/core-free-icons/Pdf01Icon"
import Presentation01Icon from "@hugeicons/core-free-icons/Presentation01Icon"
import Link01Icon from "@hugeicons/core-free-icons/Link01Icon"
import Share08Icon from "@hugeicons/core-free-icons/Share08Icon"
import { ActionButton } from "@/components/common/ActionButton"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useReport } from "../ReportContext"
import { summaryOf } from "../lib/summary"

/**
 * Paylaş: aynı görünümü açan bağlantı ya da maile yapıştırılacak kısa özet. İkisinde de kişi adı yok;
 * kişi filtresi açıkken bağlantının onu taşımadığı söylenir .
 */
export function ShareMenu({ model, period, filters, waiting, phone, tight, onPresent, onPdf }) {
  const { t, doc, words } = useReport()
  const hidden = filters.person.length + filters.agent.length > 0
  const copy = async (text, note) => {
    try {
      await navigator.clipboard.writeText(text)
      notify.success(t("tibotReport.share.done"), note ? { description: note } : undefined)
    } catch {
      notify.error(t("tibotReport.share.fail"))
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ActionButton
          tone={phone ? "plain" : "soft"}
          iconOnly={phone || tight}
          title={tight ? t("tibotReport.share") : undefined}
          aria-label={t("tibotReport.share")}
        >
          <HugeiconsIcon icon={Share08Icon} strokeWidth={1.9} aria-hidden="true" />
          {!phone && !tight && t("tibotReport.share")}
        </ActionButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="trp-menu">
        {onPresent && (
          <DropdownMenuItem onSelect={onPresent}>
            <HugeiconsIcon icon={Presentation01Icon} strokeWidth={1.9} aria-hidden="true" />
            {t("tibotReport.present")}
          </DropdownMenuItem>
        )}
        {onPdf && (
          <DropdownMenuItem onSelect={onPdf}>
            <HugeiconsIcon icon={Pdf01Icon} strokeWidth={1.9} aria-hidden="true" />
            {t("tibotReport.pdf.page")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          onSelect={() =>
            copy(window.location.href, hidden ? t("tibotReport.share.people") : undefined)
          }
        >
          <HugeiconsIcon icon={Link01Icon} strokeWidth={1.9} aria-hidden="true" />
          {t("tibotReport.share.link")}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            copy(
              summaryOf({ doc, model, period, filters, waiting, words, t }, window.location.href),
            )
          }
        >
          <HugeiconsIcon icon={Copy01Icon} strokeWidth={1.9} aria-hidden="true" />
          {t("tibotReport.share.text")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
