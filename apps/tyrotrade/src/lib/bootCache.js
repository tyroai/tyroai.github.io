export const BOOT_CACHE_KEY = "tyrotrade-boot-v2"
const MAX_AGE_MS = 7 * 86_400_000

export function readBootCache(upn) {
  try {
    const c = JSON.parse(localStorage.getItem(BOOT_CACHE_KEY) || "null")
    if (!c?.data || Date.now() - c.at >= MAX_AGE_MS) return null
    if (upn !== undefined && c.upn !== String(upn).trim().toLowerCase()) return null
    return c.data
  } catch {
    return null
  }
}

export function writeBootCache(upn, data) {
  try {
    if (upn && data?.row) localStorage.setItem(BOOT_CACHE_KEY, JSON.stringify({ upn, at: Date.now(), data }))
    else localStorage.removeItem(BOOT_CACHE_KEY)
  } catch {
  }
}
