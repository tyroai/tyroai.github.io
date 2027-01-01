
export const FNO_URL = import.meta.env.VITE_FNO_URL || "https://demo.operations.dynamics.com"

const MENU = Object.freeze({
  leave: "BorAXAllowanceInfoByPersonnel",
  expense: "TRYEmployeExpenses",
  advance: "TrvCashAdvances",
})

const COMPANY = "hrms"

export function erpRecordUrl(record) {
  const mi = MENU[record?.kind]
  if (!mi) return null
  return `${FNO_URL.replace(/\/+$/, "")}/?cmp=${COMPANY}&mi=${mi}`
}
