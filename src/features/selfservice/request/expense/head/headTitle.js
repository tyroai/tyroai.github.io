import { number } from "../../../kinds"

export const TITLE_MAX = 120
const COUNT_FROM = TITLE_MAX - 20

export function titleCount(t, locale, title) {
  const n = title.length
  if (n < COUNT_FROM) return null
  return {
    text: t("selfService.expense.head.titleCount", {
      n: number(n, locale),
      max: number(TITLE_MAX, locale),
    }),
    full: n >= TITLE_MAX,
  }
}
