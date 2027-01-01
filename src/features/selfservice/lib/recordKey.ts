const DRAFT_LEAVE = /^v2-leave-(\d+)$/
const GUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function recordKey(kind: string, id: string): string | null {
  if (kind !== "leave") return id || null
  return DRAFT_LEAVE.exec(id)?.[1] ?? (GUID.test(id) ? id : null)
}
