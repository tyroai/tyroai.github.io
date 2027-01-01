import { actOn } from "./api"
import { isGone } from "./closed"
import { canQuickApprove } from "./queue"
import { dropApprovals } from "./store"
import type { Approval } from "./types"

export async function quickApprove(item: Approval): Promise<string> {
  if (!canQuickApprove(item)) throw new Error("approve-not-allowed")
  const result = await actOn({
    Action: "Approve",
    WorkItemId: item.id,
    CorrelationId: item.correlationId,
    Comment: "",
  }).catch((err) => {
    if (isGone(err)) dropApprovals([item.id])
    throw err
  })
  dropApprovals([item.id])
  return result
}
