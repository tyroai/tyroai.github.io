import { HugeiconsIcon } from "@hugeicons/react"
import InformationCircleIcon from "@hugeicons/core-free-icons/InformationCircleIcon"
import { useLocale } from "@/hooks/useLocale"
import { approvalsAreMock } from "@/lib/approvals/api"

/** Örnek veriyle açıkken tek satır uyarı: işlemler ERP'ye gitmez (`APPROVALS.source`). */
export function MockNote() {
  const { t } = useLocale()
  if (!approvalsAreMock) return null
  return (
    <p role="note" className="ap-mock">
      <HugeiconsIcon icon={InformationCircleIcon} aria-hidden="true" strokeWidth={1.9} />
      {t("approvals.mockNote")}
    </p>
  )
}
