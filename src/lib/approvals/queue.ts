import { awaitsMe, urgencyOf } from "./model"
import type { Approval } from "./types"

/**
 * Onay işlerinin sırası ve kısa yolları — metin yok, ilk pakette (çanın rozeti) güvenle durur;
 * metinli anlatım `brief.ts`te, onu kullanan tembel yüzeyle iner.
 */

const RANK = { overdue: 0, stale: 1, fresh: 2 } as const

/**
 * Onayına düşen işler, önem sırasıyla: süresi geçen, uzun bekleyen, taze; aynı kademede en eski
 * önce. Kişiye geri dönenler yok (onlar Onaylarım'da).
 */
export function pendingFirst(items: readonly Approval[], now: Date): Approval[] {
  const at = (i: Approval) => i.assigned?.getTime() ?? 0
  return items
    .filter(awaitsMe)
    .sort((a, b) => RANK[urgencyOf(a, now)] - RANK[urgencyOf(b, now)] || at(a) - at(b))
}

/** Tek dokunuşla onaylanabilir mi: dönmemiş, ERP Onayla'ya izin veriyor. */
export function canQuickApprove(item: Approval): boolean {
  return !item.returned && item.actions.includes("Approve")
}

/** Onaylarım'da görevi açan adres. */
export const approvalHref = (item: Pick<Approval, "id">) =>
  `/approvals?open=${encodeURIComponent(item.id)}`
