/**
 * Rota kimliği → sayfa adının metin anahtarı.
 *
 * `Header.jsx`'in içindeydi; iki tüketici olunca kendi dosyasına çıktı
 * (`DashboardLayout` da rota değişimini ekran okuyucuya duyururken aynı adı
 * söylemek zorunda). Kopyalamak, birinin güncellenip ötekinin sessizce eski
 * adı basması demekti — üstelik bir bileşen dosyasından sabit ihraç etmek
 * fast refresh'i de bozuyor (`react-refresh/only-export-components`).
 *
 * ⚠️ Yeni sayfa eklerken güncellenecek yerlerden BİRİ burasıdır (bkz.
 * CLAUDE.md'deki liste); eskiden `Header.jsx` diye geçiyordu.
 */
import { CBOT_PAGES } from "@/cbot/routes"
import { NONAGRO_PAGES } from "@/nonagro/routes"

export const PAGE_LABEL_KEY = {
  dashboard: "nav.dashboard",
  chat: "nav.chat",
  profile: "profile.title",
  "whats-new": "whatsNew.title",
  notifications: "notif.title",
  security: "nav.security",
  definitions: "nav.definitions",
  help: "nav.help",
  vessels: "nav.vessels",
  "em-overview": "nav.emOverview",
  data: "nav.data",
  "fixed-costs": "nav.fixedCosts",
  ...Object.fromEntries(CBOT_PAGES.map((p) => [p.id, p.labelKey])),
  ...Object.fromEntries(NONAGRO_PAGES.map((p) => [p.id, p.labelKey])),
}
