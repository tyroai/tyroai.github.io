import { PROMPT_TEMPLATES } from "@/lib/promptTemplates"
import { formErrors } from "@/lib/requestForm"

export function formProgress(key, values) {
  const slots = PROMPT_TEMPLATES[key]?.slots ?? {}
  const needed = Object.entries(slots)
    .filter(([name, slot]) => slot.required && !(slot.addable && values?.[name] === undefined))
    .map(([name]) => name)
  const errors = formErrors(key, values)
  return { done: needed.filter((n) => !errors[n]).length, total: needed.length }
}

export function expenseFormProgress(rows) {
  let done = 0
  let total = 0
  for (const row of rows) {
    const p = formProgress("expense", row.values)
    done += p.done
    total += p.total
  }
  return { done, total }
}
