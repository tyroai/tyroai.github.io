/**
 * Saklı açılış verisi (`bootstrapClient.js`): son `{ row, definitions }` kişi başına. Ayrı ve bağımlılıksız
 * dosya, çünkü yetki deposu girişte onu eşzamanlı okur (giriş paketi büyümesin).
 */
// Sürüm, saklanan alan adlarının biçimi değişince artar (takma ad açık/kapalı).
export const BOOT_CACHE_KEY = "tyrotrade-boot-v2"
const MAX_AGE_MS = 7 * 86_400_000

/** `upn` verilirse yalnız o kişinin kaydı; verilmezse (tanımlar herkese aynı) son kayıt. */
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
    /* kota / gizli kip */
  }
}
