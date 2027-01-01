import { loadLeaveRecords } from "@/lib/leaveRecords"
import { isAbsence } from "@/lib/selfServiceNames"
import { COUNTED_IN_TOTALS, statusKind } from "@/lib/selfServiceStatus"

export function approvedSpans(leaves) {
  if (!Array.isArray(leaves)) return null
  return leaves
    .filter(
      (r) =>
        r?.start &&
        isAbsence(r) &&
        COUNTED_IN_TOTALS.includes(r.statusKind ?? statusKind(r.status)),
    )
    .map((r) => ({ start: r.start, end: r.end ?? r.start }))
}

export function loadApprovedLeaves(account) {
  return loadLeaveRecords(account).then((leaves) => approvedSpans(leaves))
}
