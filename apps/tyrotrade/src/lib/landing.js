import { PERMISSIONS, can, canOpenRoute } from "@/access"
import { CBOT_HOME } from "@/cbot/routes"
import { NONAGRO_HOME, NONAGRO_PAGES } from "@/nonagro/routes"

/** Trade'in yetkiye bağlı sayfaları: biri bile açıksa kişinin evi Trade'in Anasayfa'sıdır. */
const TRADE_PAGES = [
  PERMISSIONS.EM_OVERVIEW_VIEW,
  PERMISSIONS.VESSELS_VIEW,
  PERMISSIONS.FIXED_COSTS_VIEW,
  PERMISSIONS.DATA_VIEW,
]

/**
 * tyroEnergy'ye girilen sayfa: kenar çubuğundaki sırayla kişinin açabildiği ilk sayfa (Overview).
 */
export function energyHomeFor(access) {
  return NONAGRO_PAGES.find((page) => canOpenRoute(access, page.id))?.path ?? NONAGRO_HOME
}

/**
 * Girişte açılacak sayfa. Tam yönetici ya da Trade sayfalarından birine yetkili kişi Anasayfa'ya
 * (`/dashboard`) gider; Trade sayfası olmayıp yalnız bir bölüme yetkili kişi doğrudan o bölüme:
 * önce tyroEnergy, sonra tyroCbot. Hiçbiri yoksa Anasayfa (katalog ve sohbet herkese açık).
 */
export function homePathFor(access) {
  if (access.isAdmin || TRADE_PAGES.some((p) => can(access, p))) return "/dashboard"
  if (can(access, PERMISSIONS.NONAGRO_VIEW)) return energyHomeFor(access)
  if (can(access, PERMISSIONS.CBOT_VIEW)) return CBOT_HOME
  return "/dashboard"
}

// Sayfa yüklemesi başına bir kez: girişten (ya da yeni sekmeden) gelen ilk Anasayfa ziyareti kişinin
// evine yönlenir; sonra Anasayfa'ya bilerek gelen (geçiş menüsü, bağlantı) orada kalır.
let landed = false
export const hasLanded = () => landed
export const markLanded = () => {
  landed = true
}
