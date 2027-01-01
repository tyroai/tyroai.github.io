import { HugeiconsIcon } from "@hugeicons/react"
import FloppyDiskIcon from "@hugeicons/core-free-icons/FloppyDiskIcon"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import "./saveDraft.css"

/**
 * "Kaydet" (talep ERP'de taslak kalır), "Onaya gönder"in yanında. Gri ikincil düğme Vazgeç'le
 * karışıyordu: paletin yumuşak tonunda kapsül + disket simgesi, ana eylemin dolu rengiyle
 * yarışmadan ondan sonra ikinci sırada okunur. Kayıt sürerken simge döner.
 */
export function SaveDraftButton({ onClick, disabled, saving, mobile }) {
  const { t } = useLocale()
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={saving || undefined}
      className={cn("rq-save", mobile && "rq-save-phone")}
    >
      <HugeiconsIcon
        icon={saving ? Loading03Icon : FloppyDiskIcon}
        aria-hidden="true"
        strokeWidth={2}
        className={cn("rq-save-ic", saving && "animate-spin motion-reduce:animate-none")}
      />
      {t("selfService.v2.save")}
    </button>
  )
}
