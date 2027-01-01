import { useLocale } from "@/hooks/useLocale"
import { acceptReceipts } from "./expense/acceptReceipts"

export function useReceiptTake(onAdd) {
  const { t } = useLocale()
  return (e) => {
    const ok = acceptReceipts(e.target.files, t)
    e.target.value = ""
    if (ok.length) onAdd(ok)
  }
}
