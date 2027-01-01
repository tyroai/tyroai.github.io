import type {
  Approval,
  ApprovalAction,
  ApprovalKind,
  DocumentSummary,
  HistoryEntry,
  HistoryRow,
  WireHistory,
  WireItem,
  WorkItemRow,
} from "./types"

const DAY_MS = 86_400_000
export const STALE_DAYS = 3

const ACTIONS: readonly ApprovalAction[] = [
  "Approve",
  "Reject",
  "RequestChange",
  "Delegate",
  "Resubmit",
  "Recall",
]

export function erpDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime()) || d.getUTCFullYear() <= 1900) return null
  return d
}

export function kindOf(workflowTypeName: string): ApprovalKind {
  const s = workflowTypeName.toLowerCase()
  if (/allowance|leave/.test(s)) return "leave"
  if (/cashadvance|trvcash/.test(s)) return "advance"
  if (/employeexpense|trvdocument/.test(s)) return "expense"
  if (/role/.test(s)) return "role"
  return "other"
}

export function actionsOf(raw: string): ApprovalAction[] {
  const said = new Set(
    raw
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean),
  )
  return ACTIONS.filter((a) => said.has(a))
}

export function actionsFor(raw: string, itemType: string): ApprovalAction[] {
  const said = actionsOf(raw)
  const t = itemType.toLowerCase()
  const back = t === "return" || t === "requestchange"
  if (said.length > 0) return back && !said.includes("Recall") ? [...said, "Recall"] : said
  if (back) return ["Resubmit", "Recall"]
  return ["Approve", "Reject", "RequestChange", "Delegate"]
}

export function toApproval(row: WorkItemRow, summary: DocumentSummary | null = null): Approval {
  const type = row.WorkItemType.toLowerCase()
  return {
    id: row.WorkItemId,
    recId: row.WorkItemRecId,
    correlationId: row.CorrelationId,
    kind: kindOf(row.WorkflowTypeName),
    returned: type === "return" || type === "requestchange",
    subject: row.Subject,
    instruction: row.Instruction.trim(),
    step: row.StepName,
    document: row.Document,
    documentId: row.DocumentId,
    company: row.DocumentCompanyId || row.CompanyId,
    instance: row.InstanceNumber,
    assigned: erpDate(row.AssignedDateTime),
    due: erpDate(row.DueDateTime),
    originator: {
      name: row.OriginatorName || row.Originator,
      email: row.OriginatorEmail.toLowerCase(),
      userId: row.Originator,
    },
    actions: actionsFor(row.AvailableActions, row.WorkItemType),
    summary,
  }
}

export function fromWire(w: WireItem, summary: DocumentSummary | null = null): Approval {
  const type = w.itemType.toLowerCase()
  return {
    id: w.id,
    recId: w.recId ?? 0,
    correlationId: w.correlationId,
    kind: kindOf(w.workflowType),
    returned: type === "return" || type === "requestchange",
    subject: w.subject,
    instruction: w.instruction,
    step: w.step,
    document: w.document,
    documentId: w.documentId,
    company: w.company,
    instance: w.instance,
    assigned: erpDate(w.assigned),
    due: erpDate(w.due),
    originator: {
      name: w.originatorName || w.originator,
      email: w.originatorEmail,
      userId: w.originator,
    },
    actions: actionsFor(w.actions, w.itemType),
    summary,
  }
}

export function fromWireHistory(w: WireHistory): HistoryEntry {
  return {
    id: w.id ?? 0,
    type: w.type,
    name: w.name,
    user: w.user || w.userId,
    email: w.email,
    at: erpDate(w.at),
    comment: w.comment,
    message: w.message,
  }
}

export function toHistory(row: HistoryRow): HistoryEntry {
  return {
    id: row.TrackingRecId,
    type: row.TrackingType,
    name: row.Name,
    user: row.UserName || row.UserId,
    email: row.UserEmail.toLowerCase(),
    at: erpDate(row.ActionDateTime),
    comment: row.Comment.trim(),
    message: row.TrackingMessage.trim(),
  }
}

export function waitingDays(item: Approval, now: Date): number {
  if (!item.assigned) return 0
  return Math.max(0, Math.floor((now.getTime() - item.assigned.getTime()) / DAY_MS))
}

export type Urgency = "overdue" | "stale" | "fresh"

export function urgencyOf(item: Approval, now: Date): Urgency {
  if (item.due && item.due.getTime() < now.getTime()) return "overdue"
  return waitingDays(item, now) >= STALE_DAYS ? "stale" : "fresh"
}

export type AgeGroup = "today" | "week" | "older"

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

export function ageGroupOf(item: Approval, now: Date): AgeGroup {
  if (!item.assigned) return "older"
  const days = (startOfDay(now) - startOfDay(item.assigned)) / DAY_MS
  if (days < 1) return "today"
  return days < 7 ? "week" : "older"
}

export type SortOrder = "oldest" | "newest"

const time = (d: Date | null) => d?.getTime() ?? 0

export function groupByAge(
  items: readonly Approval[],
  now: Date,
  order: SortOrder = "oldest",
): { key: AgeGroup; items: Approval[] }[] {
  const keys: AgeGroup[] = ["today", "week", "older"]
  const sign = order === "oldest" ? 1 : -1
  return keys
    .map((key) => ({
      key,
      items: items
        .filter((i) => ageGroupOf(i, now) === key)
        .sort((a, b) => sign * (time(a.assigned) - time(b.assigned))),
    }))
    .filter((g) => g.items.length > 0)
}

export type KindFilter = ApprovalKind | "all"

export type Filters = { kind?: KindFilter; query?: string }

const fold = (s: string) =>
  s.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/\p{M}/gu, "")

export function awaitsMe(item: { returned?: boolean }): boolean {
  return item.returned !== true
}

export function filterApprovals(items: readonly Approval[], filters: Filters): Approval[] {
  const kind = filters.kind ?? "all"
  const q = fold(filters.query?.trim() ?? "")
  return items.filter((i) => {
    if (kind !== "all" && i.kind !== kind) return false
    if (!q) return true
    const hay = fold(
      [i.originator.name, i.originator.email, i.document, i.documentId, i.subject, i.step].join(
        " ",
      ),
    )
    return hay.includes(q)
  })
}

export type KindCount = { kind: ApprovalKind; count: number }

export function countByKind(items: readonly Approval[]): KindCount[] {
  const order: ApprovalKind[] = ["leave", "expense", "advance", "role", "other"]
  return order
    .map((kind) => ({ kind, count: items.filter((i) => i.kind === kind).length }))
    .filter((c) => c.count > 0)
}

export type Overview = { total: number; overdue: number; stale: number; oldestDays: number }

export function overviewOf(items: readonly Approval[], now: Date): Overview {
  let overdue = 0
  let stale = 0
  let oldestDays = 0
  for (const i of items) {
    const u = urgencyOf(i, now)
    if (u === "overdue") overdue += 1
    else if (u === "stale") stale += 1
    oldestDays = Math.max(oldestDays, waitingDays(i, now))
  }
  return { total: items.length, overdue, stale, oldestDays }
}

export function needsComment(action: ApprovalAction): boolean {
  return action === "Reject" || action === "RequestChange"
}

export function canAll(items: readonly Approval[], action: ApprovalAction): boolean {
  return items.length > 0 && items.every((i) => i.actions.includes(action))
}
