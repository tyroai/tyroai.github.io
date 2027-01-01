export function meetingTenantId(joinUrl: string | null | undefined): string | null {
  if (!joinUrl) return null
  try {
    const context = new URL(joinUrl).searchParams.get("context")
    if (!context) return null
    const tid = (JSON.parse(context) as { Tid?: unknown } | null)?.Tid
    return typeof tid === "string" && tid.trim() ? tid.trim().toLowerCase() : null
  } catch {
    return null
  }
}

export function isExternalMeeting(
  joinUrl: string | null | undefined,
  tenantId: string | null | undefined,
): boolean {
  const organizer = meetingTenantId(joinUrl)
  const own = tenantId?.trim().toLowerCase()
  return Boolean(organizer && own && organizer !== own)
}
