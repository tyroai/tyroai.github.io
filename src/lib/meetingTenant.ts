/**
 * Teams toplantısını düzenleyen kurum. Klasik katılma bağlantısı (`/l/meetup-join/…?context=…`)
 * düzenleyenin kiracı kimliğini (`Tid`) taşır; Graph başka kiracının toplantısını vermez (403),
 * bu yüzden özet hiç sorulmaz. Yeni kısa bağlantılarda (`/meet/…`) kimlik yok: bilinmiyor = `null`.
 */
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

/** Başka kurumun toplantısı mı; iki kimlikten biri bilinmiyorsa `false` (bugünkü gibi sorulur). */
export function isExternalMeeting(
  joinUrl: string | null | undefined,
  tenantId: string | null | undefined,
): boolean {
  const organizer = meetingTenantId(joinUrl)
  const own = tenantId?.trim().toLowerCase()
  return Boolean(organizer && own && organizer !== own)
}
