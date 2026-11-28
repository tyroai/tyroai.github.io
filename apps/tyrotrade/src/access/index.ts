/**
 * Yetkilendirmenin tek giriş noktası.
 *
 * Bileşenler `@/access` içinden okur. Sebep tek: hiçbir bileşen kişi listesi
 * görmesin. Bir
 * sayfa "Ceyda düzenleyebilir mi" diye değil "bu oturum
 * `vessels.edit` taşıyor mu" diye sorsun — o zaman politikayı bir Entra
 * grubuna taşımak hiçbir bileşene dokunmadan yapılabilir.
 *
 * ⚠️ Kapı yetki TABLOSUNDAN çalışıyor; kodda kişi ya da rol listesi yok (eski `people.ts` /
 * `policy.ts` silindi). Sohbet sunucuları da aynı tabloyu okur.
 */

export {
  PERMISSIONS,
  ROUTE_PERMISSION,
  ROUTE_ALSO,
  ALL_PERMISSIONS,
  PERMISSION_LABEL_KEY,
} from "@/access/permissions";
export type { Permission } from "@/access/permissions";

export {
  resolveAccessFromRow,
  devFullAccess,
  can,
  canEnterApp,
  canOpenRoute,
  canSeeCostCenter,
  scopeRowsByCostCenter,
  scopeProjectsBySegment,
  DENIED,
} from "@/access/resolve";
export type { AccessProfile } from "@/access/resolve";
