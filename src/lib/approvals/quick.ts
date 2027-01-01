import { actOn } from "./api"
import { isGone } from "./closed"
import { canQuickApprove } from "./queue"
import { dropApprovals } from "./store"
import type { Approval } from "./types"

/**
 * Sayfanın dışından tek görev onayı (Kadran): Onaylarım'ın işlemiyle aynı yol — kişinin kendi
 * kimliğiyle ERP'ye (`actOn`), başarılıysa görev her yüzeyden düşer. Reddetme gerekçe ister,
 * o yüzden yalnız Onaylarım'da. Hata `LeaveServiceError` olarak yukarı çıkar.
 */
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
