import { EXPENSE_CATEGORY_PAIRS } from "@/data/hrValues"
import type { V2Category } from "@/features/selfservice/v2/lib/v2Api"


export type V2Option = { title: string; value: string; abroad: boolean }
export type CategoryPick = { value: string; location: "abroad" | null }

const COST_TYPE_MAX = 30
const cut = (v: string) => [...v].slice(0, COST_TYPE_MAX).join("").toLocaleLowerCase("tr")

const OUR_TITLE = new Map<string, string>(
  (EXPENSE_CATEGORY_PAIRS as [string, string][]).map(([title, value]) => [cut(value), title]),
)

export function categoryOptions(rows: V2Category[]): V2Option[] {
  const seen = new Set<string>()
  const out: V2Option[] = []
  for (const r of rows) {
    const value = String(r.value ?? "").trim()
    if (!value) continue
    const title = OUR_TITLE.get(cut(value)) ?? value
    if (seen.has(title)) continue
    seen.add(title)
    out.push({ title, value, abroad: r.abroad === true })
  }
  return out.sort((a, b) => a.title.localeCompare(b.title, "tr"))
}

export function categoryResolver(options: V2Option[]) {
  return (title: unknown): CategoryPick | null => {
    const t = String(title ?? "")
    const o = options.find((x) => x.title === t || x.value === t)
    return o ? { value: o.value, location: o.abroad ? "abroad" : null } : null
  }
}
