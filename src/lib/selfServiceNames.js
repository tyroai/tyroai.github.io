import "@/lib/i18n/selfService"
import { ADVANCE_PURPOSES, EXPENSE_CATEGORY_PAIRS } from "@/data/hrValues"
import { foldText, statusText } from "@/lib/selfServiceStatus"


export const LEAVE_TYPE_CODES = Array.from(
  { length: 19 },
  (_, i) => `TR${String(i + 1).padStart(2, "0")}`,
)
const CODES = new Set(LEAVE_TYPE_CODES)

export function leaveTypeCode(value) {
  const code = /^\s*(tr\d{2})(?![0-9a-z])/i.exec(String(value ?? ""))?.[1].toUpperCase()
  return code && CODES.has(code) ? code : ""
}

export const NOT_ABSENCE_CODES = Object.freeze(["TR02", "TR15", "TR17", "TR19"])

export const isPayrollRecord = (record) => record?.typeCode === "TR19"

export const isAbsence = (record) => !NOT_ABSENCE_CODES.includes(record?.typeCode)

export function leaveTypeName(value, t) {
  const code = leaveTypeCode(value)
  return code && t ? t(`selfService.leaveType.${code}`) : String(value ?? "").trim()
}

const CATEGORY_TITLE = new Map(
  EXPENSE_CATEGORY_PAIRS.flatMap(([title, value]) => [
    [foldText(value), title],
    [foldText(title), title],
  ]),
)

export function expenseCategoryName(value) {
  const raw = String(value ?? "").trim()
  return CATEGORY_TITLE.get(foldText(raw)) ?? raw
}

const PURPOSE_KEY = new Map(
  Object.entries(ADVANCE_PURPOSES).map(([key, erp]) => [foldText(erp), key]),
)

export function purposeKeyOf(value) {
  return PURPOSE_KEY.get(foldText(value)) ?? ""
}

export function purposeName(value, t) {
  const key = purposeKeyOf(value)
  return key && t ? t(`myspace.purpose.${key}`) : String(value ?? "").trim()
}

const named = (r, t, extra) => ({
  ...r,
  ...extra,
  ...(r.status ? { statusName: statusText(r.status, t) } : null),
})

export function withNames(data, t) {
  if (!data) return data
  return {
    ...data,
    leaves: data.leaves?.map((r) => named(r, t, { typeName: leaveTypeName(r.type, t) })) ?? null,
    expenses: data.expenses?.map((r) => named(r, t)) ?? null,
    advances:
      data.advances?.map((r) => named(r, t, { purposeName: purposeName(r.purpose, t) })) ?? null,
  }
}
