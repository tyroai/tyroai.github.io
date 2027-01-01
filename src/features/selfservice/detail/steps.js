const FLOW = ["draft", "pending", "approved", "completed"]
const STOP = new Set(["returned", "rejected", "cancelled"])

export function statusSteps(recordKind, category) {
  if (recordKind === "leave") return null
  const stopped = STOP.has(category)
  const at = stopped ? 1 : FLOW.indexOf(category)
  if (at < 0) return null
  return FLOW.map((id, i) => {
    const label =
      i === at && stopped
        ? `selfService.status.${category}`
        : id === "draft"
          ? "selfService.steps.draft"
          : id === "completed" && recordKind === "advance"
            ? "selfService.steps.paid"
            : `selfService.status.${id}`
    const state = i < at ? "done" : i === at ? (stopped ? "stopped" : "current") : "upcoming"
    return { id, label, state }
  })
}

const DAY = 864e5

export function leavePhase(record, now = new Date()) {
  if (record?.kind !== "leave" || !record.start) return null
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const start = record.start.getTime()
  const end = (record.end ?? record.start).getTime()
  if (start > today) return "upcoming"
  if (end + DAY <= today) return "past"
  return "ongoing"
}
