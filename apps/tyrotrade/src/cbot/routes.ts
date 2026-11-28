/**
 * tyroCbot sayfa kaydı — saf veri, hiçbir import'u yok.
 *
 * `@/access` rota izinlerini buradan okuyor ve giriş paketinde duruyor; ikon ya da bileşen
 * çekmemesi bu yüzden şart. Sidebar, arama ve komut paleti de aynı listeden beslenir.
 */

export type CbotGroup = "overview" | "supply" | "trade" | "markets";
export type CbotDomain = "brand" | "wasde" | "crop" | "calendar" | "sales" | "inspections" | "cot";

export interface CbotPage {
  /** `App.jsx` PATH_TO_ID değeri. */
  id: string;
  path: string;
  labelKey: string;
  /** Kenar çubuğu ipucu: tek satır, ≤ 75 karakter (HIG yardım etiketi). */
  helpKey: string;
  /** Sayfa başlığının altındaki sade dil açıklaması (jargonsuz, 1–2 cümle). */
  aboutKey: string;
  /** Renk kodlaması: kenar çubuğu simgesi, başlık karosu, KPI kartı, grafik. */
  domain: CbotDomain;
  group: CbotGroup;
}

export const CBOT_HOME = "/cbot/dashboard";

/**
 * Kenar çubuğu grupları, SORUYA göre: ne oluyor (genel), ne üretiliyor-tüketiliyor (arz-talep),
 * mal nereye akıyor (ticaret), büyük oyuncular ne yapıyor (piyasa). HIG: en çok iki düzey,
 * kısa ve betimleyici grup adı.
 */
export const CBOT_GROUPS: readonly { id: CbotGroup; labelKey: string }[] = [
  { id: "overview", labelKey: "cbot.group.overview" },
  { id: "supply", labelKey: "cbot.group.supply" },
  { id: "trade", labelKey: "cbot.group.trade" },
  { id: "markets", labelKey: "cbot.group.markets" },
];

export const CBOT_PAGES: readonly CbotPage[] = [
  { id: "cbot-dashboard", path: "/cbot/dashboard", labelKey: "cbot.nav.dashboard", helpKey: "cbot.help.dashboard", aboutKey: "cbot.about.dashboard", domain: "brand", group: "overview" },
  { id: "cbot-products", path: "/cbot/products", labelKey: "cbot.nav.products", helpKey: "cbot.help.products", aboutKey: "cbot.about.products", domain: "brand", group: "overview" },
  { id: "cbot-wasde", path: "/cbot/wasde", labelKey: "cbot.nav.wasde", helpKey: "cbot.help.wasde", aboutKey: "cbot.about.wasde", domain: "wasde", group: "supply" },
  { id: "cbot-crop-map", path: "/cbot/crop-map", labelKey: "cbot.nav.cropMap", helpKey: "cbot.help.cropMap", aboutKey: "cbot.about.cropMap", domain: "crop", group: "supply" },
  { id: "cbot-calendar", path: "/cbot/calendar", labelKey: "cbot.nav.calendar", helpKey: "cbot.help.calendar", aboutKey: "cbot.about.calendar", domain: "calendar", group: "supply" },
  { id: "cbot-export-sales", path: "/cbot/export-sales", labelKey: "cbot.nav.exportSales", helpKey: "cbot.help.exportSales", aboutKey: "cbot.about.exportSales", domain: "sales", group: "trade" },
  { id: "cbot-export-inspections", path: "/cbot/export-inspections", labelKey: "cbot.nav.exportInspections", helpKey: "cbot.help.exportInspections", aboutKey: "cbot.about.exportInspections", domain: "inspections", group: "trade" },
  { id: "cbot-cot", path: "/cbot/cot", labelKey: "cbot.nav.cot", helpKey: "cbot.help.cot", aboutKey: "cbot.about.cot", domain: "cot", group: "markets" },
] as const;

export const CBOT_ROUTE_IDS: readonly string[] = CBOT_PAGES.map((p) => p.id);

/** Sayfa kaydı: başlık, açıklama, alan rengi tek yerden okunur. */
export function cbotPage(id: string): CbotPage {
  const page = CBOT_PAGES.find((p) => p.id === id);
  if (!page) throw new Error(`Bilinmeyen CBOT sayfası: ${id}`);
  return page;
}

/** `/cbot` altındaki adres mi — uygulama seçiminin tek kaynağı. */
export function isCbotPath(pathname: string): boolean {
  return pathname === "/cbot" || pathname.startsWith("/cbot/");
}
