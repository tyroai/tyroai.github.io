import { COMPANIES } from "@/data/hrValues"
import { OWN, SELF } from "@/lib/expenseHead"
import { fold } from "@/lib/fold"


export function ownerOf(head, owners) {
  const email = head?.owner
  if (!email || email === SELF) return null
  const hit = (owners ?? []).find((o) => o.email === email)
  return { name: hit?.name || email, email }
}

export function onBehalfText(t, head, owners) {
  const other = ownerOf(head, owners)
  return other ? t("selfService.expense.head.forName", { name: other.name }) : null
}

export function companyOf(code) {
  if (!code || code === OWN) return null
  return { code, title: COMPANIES[code] ?? "" }
}

export function filterOptions(options, query) {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return options
  return options.filter((o) => {
    const text = fold(o.search ?? o.label)
    return words.every((w) => text.includes(w))
  })
}

const PAGE = 8

export function stepIndex(key, at, count) {
  if (count <= 0) return null
  const last = count - 1
  const from = Math.min(at, last)
  switch (key) {
    case "ArrowDown":
      return from < 0 ? 0 : Math.min(last, from + 1)
    case "ArrowUp":
      return from < 0 ? last : Math.max(0, from - 1)
    case "Home":
      return 0
    case "End":
      return last
    case "PageDown":
      return Math.min(last, Math.max(from, 0) + PAGE)
    case "PageUp":
      return Math.max(0, from - PAGE)
    default:
      return null
  }
}
