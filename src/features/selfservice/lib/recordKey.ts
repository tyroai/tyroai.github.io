const DRAFT_LEAVE = /^v2-leave-(\d+)$/
const GUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/**
 * Kaydın görevliye sorulacak anahtarı. İzinde liste satırı ERP kimliğini (GUID) taşır; listede
 * henüz olmayan izin (yeni gönderilen, geri dönen, iptal edilen) `v2-leave-<RecId>` ile durur ve
 * RecId'siyle sorulur. İkisi de yoksa `null`: sorulacak bir şey yok.
 */
export function recordKey(kind: string, id: string): string | null {
  if (kind !== "leave") return id || null
  return DRAFT_LEAVE.exec(id)?.[1] ?? (GUID.test(id) ? id : null)
}
