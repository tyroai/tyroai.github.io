import { SHARED_EXPENSE_CODES as CODES } from "@/lib/fixtures/world"
export const SHARED_EXPENSE_CODES: ReadonlySet<string> = new Set(CODES)

export function realizedGroup(r: Record<string, unknown>): { key: string; code: string; name: string } {
  const code = String(r["mserp_expenseid"] ?? "").trim() || "—"
  const description = String(r["mserp_description"] ?? "").trim()
  if (SHARED_EXPENSE_CODES.has(code) && description) return { key: `${code}|${description}`, code, name: description }
  const name = String(r["mserp_refexpenseid"] ?? "").trim() || description || code
  return { key: code, code, name }
}
