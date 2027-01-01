import { locationLabel } from "@/lib/advanceLocations"
import { formatMoney, parseAmount } from "@/lib/amountParse"
import { onBehalfText } from "@/features/selfservice/lib/expenseHeadView"
import { withHalf } from "@/lib/leaveDays"
import { leaveWorkdays } from "@/lib/requestForm"
import { expenseSummary } from "@/features/selfservice/lib/requestFormItems"
import { countText, money, moneyShort, number, range } from "../kinds"
import { capFirst } from "./formUi"

export function requestContext(t, locale, kind, { balance, company }) {
  if (kind === "leave") {
    const remain = balance?.remain
    if (remain == null) return null
    return t("selfService.form.ctx.balance", {
      days: countText(t, locale, "selfService.days", remain),
    })
  }
  if (kind === "expense") return null
  return company ? t("selfService.form.ctx.company", { name: company }) : null
}

export function summaryText(t, locale, rows, short = true) {
  const { count, totals } = expenseSummary(rows, locale)
  const lines = countText(t, locale, "selfService.form.lineCount", count)
  if (!totals.length) return { lines, sums: "" }
  const fmt = short ? moneyShort : money
  return { lines, sums: totals.map(([cur, sum]) => fmt(sum, cur, locale)).join(" + ") }
}

export function expenseContext(t, locale, { form, flow, owners }) {
  const base = flow.review
    ? t("selfService.expense.reviewing")
    : countText(t, locale, "selfService.form.lineCount", form.expense.rows.length)
  const behalf = onBehalfText(t, form.head, owners)
  return behalf ? `${behalf} · ${base}` : base
}

export function discardSummary(t, locale, kind, form) {
  const join = (parts) => parts.filter(Boolean).join(" · ") || null
  if (kind === "expense") {
    const { lines, sums } = summaryText(t, locale, form.expense.rows, false)
    const n = form.expense.receipts.length
    return join([
      lines,
      sums,
      n > 0 && countText(t, locale, "selfService.expense.summary.receipts", n),
    ])
  }
  const v = form.values
  if (kind === "leave") {
    if (!v.start) return null
    const days = withHalf(leaveWorkdays(v.start, v.end), v.half)
    return join([
      range(v.start, v.end ?? v.start, locale),
      days != null && `${number(days, locale)} ${t("selfService.form.workdays")}`,
    ])
  }
  const got = parseAmount(String(v.amount ?? ""), locale)
  return join([
    got?.value != null && formatMoney(got.value, got.currency ?? v.currency, locale),
    v.purpose && capFirst(t(`myspace.purpose.${v.purpose}`), locale),
    v.destination && locationLabel(t, v.destination),
  ])
}
