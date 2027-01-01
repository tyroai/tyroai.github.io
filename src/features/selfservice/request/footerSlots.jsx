import { AdvanceLead } from "./advance/AdvanceLead"
import { ReceiptFoot } from "./expense/receipts/ReceiptFoot"
import { ExpenseTableBar } from "./ExpenseTableBar"
import { LeaveLead } from "./leave/LeaveLead"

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
