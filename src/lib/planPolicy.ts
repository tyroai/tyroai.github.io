/**
 * Planlama (`/plan`) — haftanın yükü, günün toplantı ve görevleri, yer bekleyen işler tek sayfada.
 * Herkese açık (ilk sürüm uygulama yöneticilerindeydi; Takvim'in açılışıyla aynı desen). Kapı
 * `lib/pageAccess.js`te (rota, sidebar satırı, arama).
 */
export const PLAN_PAGE = {
  enabled: true,
  /** `"*"` herkese · `"admins"` Entra yönetici grubu · `"appAdmins"` uygulama yöneticileri · `["upn", …]`. */
  audience: "*" as "*" | "admins" | "appAdmins" | readonly string[],
}
