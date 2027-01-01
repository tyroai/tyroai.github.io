const DAY = 86400000

export function spanDays(start, end) {
  if (!start) return null
  const e = end ?? start
  const a = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())
  const b = Date.UTC(e.getFullYear(), e.getMonth(), e.getDate())
  return Math.round((b - a) / DAY) + 1
}

export function leaveIssue(leave) {
  const { start, end, days, hours } = leave ?? {}
  if ((days ?? 0) < 0 || (hours ?? 0) < 0) return "negative"
  const span = spanDays(start, end)
  if (span == null) return null
  if (span < 1) return "endBeforeStart"
  if ((days ?? 0) > span) return "daysOverSpan"
  if ((hours ?? 0) > span * 24) return "hoursOverSpan"
  return null
}

export function splitLeaves(leaves) {
  const ok = []
  const suspect = []
  for (const leave of leaves ?? []) {
    const issue = leaveIssue(leave)
    if (issue) suspect.push({ ...leave, issue, span: spanDays(leave.start, leave.end) })
    else ok.push(leave)
  }
  return { ok, suspect }
}
