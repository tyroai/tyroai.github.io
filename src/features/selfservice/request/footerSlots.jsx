import { AdvanceLead } from "./advance/AdvanceLead"
import { ReceiptFoot } from "./expense/receipts/ReceiptFoot"
import { ExpenseTableBar } from "./ExpenseTableBar"
import { LeaveLead } from "./leave/LeaveLead"

/**
 * Alt şeridin iki yuvası (`RequestFooter`). `lead`: masaüstünde şeridin solu — masraf ızgarasında
 * kalan alanlar ("3 alan kaldı ›"), izinde gün · bakiye, avansta tutar. `info`: telefonda ⓘ'nin
 * yerine geçen düğmeler — yalnız masraf yazılırken: Fotoğraf çek · Fiş ekle (`ReceiptFoot`; ekran
 * sade kalsın: eksikler ve uyarılar "Gözden geçir"de). `receipts`: akışın fiş nesnesi.
 */
export function footerSlots({
  kind,
  mobile,
  editing,
  table,
  review,
  form,
  idBase,
  balance,
  receipts,
}) {
  let lead = null
  if (table && !review) lead = <ExpenseTableBar form={form} idBase={idBase} />
  else if (kind === "leave") lead = <LeaveLead values={form.values} balance={balance} />
  else if (kind === "advance") lead = <AdvanceLead values={form.values} />
  const info = mobile && editing ? <ReceiptFoot idBase={idBase} receipts={receipts} /> : null
  return { lead, info }
}
