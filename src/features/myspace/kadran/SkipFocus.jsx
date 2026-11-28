import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"

/**
 * TYRO'nun odak önerisinin ×'ı (Ekle'nin solunda): basınca önce sorar, "istemiyorum" denirse o
 * boşlukta bir daha önerilmez. Alt çubukta yuvarlak cam (`kd-x`), satırda küçük cam daire.
 */
export function SkipFocus({ actions, t, row = false }) {
  return (
    <button
      type="button"
      className={row ? "kd-x kd-x-row kd-press" : "kd-x kd-press"}
      aria-label={t("kadran.act.skipFocus")}
      title={t("kadran.act.skipFocus")}
      onClick={actions.skipFocus}
    >
      <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
    </button>
  )
}
