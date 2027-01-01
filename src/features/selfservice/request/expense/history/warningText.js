import { listText } from "@/features/selfservice/lib/expenseLine"

export function warningTexts(t, locale, warning, values) {
  if (!warning) return []
  const out = []
  const seen = warning.submitted
  if (seen) {
    const ref =
      values?.category || !seen.category ? seen.number : `${seen.number} · ${seen.category}`
    out.push(t("selfService.expense.seenBefore", { ref }))
  }
  if (warning.twins?.length) {
    const list = listText(locale, warning.twins.map(String))
    out.push(t("selfService.expense.sameAs", { list }))
  }
  return out
}
