import { HugeiconsIcon } from "@hugeicons/react"
import Camera01Icon from "@hugeicons/core-free-icons/Camera01Icon"
import Invoice01Icon from "@hugeicons/core-free-icons/Invoice01Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { number } from "../../../kinds"
import { MAX_RECEIPTS } from "../../useExpenseRows"
import { receiptsAddId, receiptsCameraId, receiptsPickId } from "./headReceipts"

// Alt şeridin yuvarlak düğmesi (ⓘ ve Anlat'ın boyunda: 48 px, ince çerçeve).
const ROUND =
  "relative grid size-12 shrink-0 place-items-center rounded-full border border-border bg-background text-foreground/85 shadow-xs transition hover:bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-45 [&_svg]:size-5"

/**
 * TELEFONDA MASRAFIN FİŞ DÜĞMELERİ — alt şeritte "Gözden geçir"in solunda: Fotoğraf çek ve Fiş
 * ekle (yalnız simge; adları ekran okuyucuda). Gövdede fiş kutusu yok: fiş eklenince küçük
 * resimler başlıkta belirir (`ReceiptBar` `footer`). Düğmeler şeridin gizli seçicilerine basar —
 * basışın içinde (Safari sonradan açılan seçiciyi engeller). Fiş ekle'nin köşesinde fiş sayısı;
 * sınır dolunca ikisi de kapanır. `receipts`: akışın fiş nesnesi.
 */
export function ReceiptFoot({ idBase, receipts }) {
  const { t, locale } = useLocale()
  const n = receipts?.list.length ?? 0
  const full = n >= MAX_RECEIPTS
  const open = (id) => document.getElementById(id)?.click()
  const addLabel = n
    ? `${t("selfService.form.receiptAdd")} · ${t("selfService.expense.receipts.count", {
        n: number(n, locale),
        max: number(MAX_RECEIPTS, locale),
      })}`
    : t("selfService.form.receiptAdd")
  return (
    // Masraf turunun "Fişler" adımı telefonda burayı gösterir (gövdede fiş kutusu yok).
    <div data-tour="req-receipts" className="flex shrink-0 gap-2">
      <button
        type="button"
        aria-label={t("selfService.form.receiptCamera")}
        disabled={full}
        onClick={() => open(receiptsCameraId(idBase))}
        className={cn(ROUND, "text-brand-ink")}
      >
        <HugeiconsIcon icon={Camera01Icon} aria-hidden="true" strokeWidth={1.8} />
      </button>
      <button
        type="button"
        id={receiptsAddId(idBase)}
        data-receipt-add=""
        aria-label={addLabel}
        disabled={full}
        onClick={() => open(receiptsPickId(idBase))}
        className={ROUND}
      >
        <HugeiconsIcon icon={Invoice01Icon} aria-hidden="true" strokeWidth={1.8} />
        {n > 0 && (
          <span
            aria-hidden="true"
            className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand-fill-deep px-1 text-[0.6875rem] font-semibold tabular-nums text-brand-on-brand ring-2 ring-background"
          >
            {number(n, locale)}
          </span>
        )}
      </button>
    </div>
  )
}
