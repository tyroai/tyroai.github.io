import { startOfDay } from "@/lib/leaveDays"
import { extraValue } from "@/lib/selfServiceFields"
import { isAbsence } from "@/lib/selfServiceNames"
import { isLive, statusKind } from "@/lib/selfServiceStatus"


const DAY = 86400000
export const NEXT_LEAVE_DAYS = 45

const kindOf = (r) => r.statusKind ?? statusKind(r.status)
const of = (list, kind) => (list ?? []).filter((r) => kindOf(r) === kind)
const group = (id, records) =>
  records.length
    ? { id, count: records.length, numbers: records.map((r) => r.number), records }
    : null

function digest(text) {
  let h = 5381
  for (let i = 0; i < text.length; i += 1) h = (h * 33 + text.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

export function alertKey(alert) {
  const body = alert?.numbers?.join("|") ?? alert?.record?.id ?? alert?.remain ?? ""
  return `${alert?.id}:${digest(String(body))}`
}

const FILTER_STATUS = { returned: "returned", unsubmitted: "draft" }

export function alertFilter(alert, skip = 0) {
  const hidden = (alert?.records ?? []).slice(skip)
  if (!hidden.length) return null
  const years = new Set(hidden.map((r) => r.date?.getFullYear()))
  const [year] = [...years]
  return {
    status: FILTER_STATUS[alert.id] ?? null,
    year: years.size === 1 && year != null ? year : null,
    n: hidden.length,
  }
}

const ALERT_TAB = { nextLeave: "leave", yearEnd: "leave" }

export function alertForTab(alert, tab) {
  if (!alert) return null
  if (alert.records)
    return group(
      alert.id,
      alert.records.filter((r) => r.kind === tab),
    )
  return ALERT_TAB[alert.id] === tab ? alert : null
}

export function buildAlerts(data, { now = new Date(), tab = null, dismissed = [] } = {}) {
  const today = startOfDay(now)
  const alerts = [
    group("returned", [...of(data?.expenses, "returned"), ...of(data?.advances, "returned")]),
    group("unsubmitted", of(data?.expenses, "draft")),
    group(
      "unsettledAdvance",
      (data?.advances ?? []).filter((r) => (extraValue(r.extra, "balance") ?? 0) > 0),
    ),
    nextLeave(data?.leaves, today),
    yearEnd(data?.balance, today),
  ]
  const gone = new Set(dismissed)
  return alerts
    .map((a) => (tab ? alertForTab(a, tab) : a))
    .filter((a) => a && !gone.has(a.id) && !gone.has(alertKey(a)))
}

export function upcomingLeave(leaves, now = new Date()) {
  const today = startOfDay(now)
  return (
    (leaves ?? [])
      .filter((r) => r.start && r.start > today && isAbsence(r) && isLive(r))
      .sort((a, b) => a.start - b.start)[0] ?? null
  )
}

function nextLeave(leaves, today) {
  const record = upcomingLeave(leaves, today)
  if (!record) return null
  const inDays = Math.round((record.start - today) / DAY)
  return inDays <= NEXT_LEAVE_DAYS ? { id: "nextLeave", record, inDays } : null
}

function yearEnd(balance, today) {
  const remain = balance?.remain ?? 0
  return today.getMonth() >= 10 && remain > 0 ? { id: "yearEnd", remain } : null
}
