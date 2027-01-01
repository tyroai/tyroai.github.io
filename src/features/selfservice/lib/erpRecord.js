import { withHalf } from "@/lib/leaveDays"
import { leaveWorkdays } from "@/lib/requestForm"
import { expenseCategoryName } from "@/lib/selfServiceNames"


const dateOf = (iso) => {
  const [y, m, d] = String(iso ?? "")
    .split("-")
    .map(Number)
  return y && m && d ? new Date(y, m - 1, d) : null
}

const extra = (pairs) =>
  pairs.filter(([, value]) => value != null && value !== "").map(([key, value]) => ({ key, value }))

function leaveRecord(plan, typeName) {
  const r = plan.record
  const start = dateOf(r.start)
  const end = dateOf(r.end) ?? start
  return {
    kind: "leave",
    type: plan.code,
    typeName,
    start,
    end,
    days: withHalf(leaveWorkdays(start, end), r.half),
    hours: null,
    extra: [],
    date: start,
  }
}

function expenseRecord(plan, number) {
  const date = dateOf(plan.header.date)
  const lines = plan.lines.map(({ record: r }, i) => {
    const domestic = r.currency === "TRY"
    return {
      id: `${number || "new"}#${i}`,
      date: dateOf(r.date),
      category: r.costType,
      categoryName: expenseCategoryName(r.costType),
      currency: r.currency,
      amount: r.amount,
      explanation: r.explanation ?? "",
      extra: extra([
        ["receipt", r.receipt],
        ["vendor", r.firm],
        ["amountMst", domestic ? r.amount : null],
        ["exchangeRate", domestic ? 1 : null],
      ]),
    }
  })
  const totals = {}
  for (const l of lines)
    if (l.amount != null) totals[l.currency] = (totals[l.currency] ?? 0) + l.amount
  return {
    kind: "expense",
    number: number ?? "",
    owner: plan.onBehalf ? plan.owner : null,
    company: plan.company,
    date,
    lines,
    totals,
    categories: [...new Set(lines.map((l) => l.category).filter(Boolean))],
    categoryNames: [...new Set(lines.map((l) => l.categoryName).filter(Boolean))],
    extra: extra([["reportDate", date]]),
  }
}

export function erpRecord(kind, plan, result, { typeName = "" } = {}) {
  if (!plan) return null
  if (kind === "leave") return leaveRecord(plan, typeName)
  if (kind === "expense") return expenseRecord(plan, result?.number)
  return null
}
