import { PERMISSIONS, type Permission } from "@/access/permissions";

/**
 * `tyro_TradeUserSecurity` tablosunun (Dataverse tyro ortamı, `TyroTrade` çözümü) şeması ve
 * satır ↔ nesne çevirisi. Saf modül: ağ yok, React yok.
 *
 * Kişi başına TEK satır, anahtar `tyro_useremail` (UPN, küçük harf; alternate key sunucuda).
 * Dört bayrak bir kısıtı kaldırır; bayrak kapalıysa yanındaki liste karar verir:
 *
 *   tyro_isfulladmin        her şey + Güvenlik sayfasından düzenleme
 *   tyro_isscreenadmin      bütün ekranlar (yalnız-açıkça-verilen tyroCbot/tyroEnergy hariç)
 *   tyro_iscostcenteradmin  Sabit Giderler'de bütün merkezler
 *   tyro_issegmentadmin     Sefer Takibi'nde bütün segmentler
 *
 * `tyro_isautomationadmin` da bir YETKİ DEĞİL: otomasyonların (haftalık uyarı postası) gönderildiği
 * hesap. Bayraklar listesinde (`FLAG_KEYS`) değil, çünkü tam yönetici onu kapsamaz.
 *
 * `tyro_ownedcostcenters` bir YETKİ DEĞİL: kişinin SORUMLU olduğu maliyet merkezleri
 * (bildirimlerde merkezin altındaki ad, haftalık uyarı postasının alıcısı). Bir merkezin bir
 * ya da iki sorumlusu olabilir; seçenekleri `COST_CENTER_OPTIONS` ile birebir aynı sırada.
 *
 * ⚠️ Çoklu seçim kolonlarının SEÇENEK DEĞERLERİ bu dosyadaki dizilerin SIRASIDIR
 * (`VALUE_BASE + indeks`). Dataverse'teki seçenekler aynı sırayla açıldı; diziye ortadan
 * eleman eklemek bütün değerleri kaydırır ve kişilerin yetkisini SESSİZCE değiştirir.
 * Yeni seçenek her zaman SONA eklenir — hem burada hem Dataverse'te.
 */

export const SECURITY_SET = "tyro_tradeusersecurities";
export const VALUE_BASE = 492150000;

/** Ekran seçenekleri — sıra Dataverse'teki `tyro_screens` değerleridir. */
export const SCREEN_OPTIONS: readonly Permission[] = [
  PERMISSIONS.EM_OVERVIEW_VIEW,
  PERMISSIONS.VESSELS_VIEW,
  PERMISSIONS.VESSELS_EDIT,
  PERMISSIONS.FIXED_COSTS_VIEW,
  PERMISSIONS.DATA_VIEW,
  PERMISSIONS.CBOT_VIEW,
  PERMISSIONS.NONAGRO_VIEW,
];

/** Segment seçenekleri — ERP yazımı (`mserp_tryprojectsegment`), TAM eşleşir. */
export const SEGMENT_OPTIONS: readonly string[] = [
  "Arasa-Trabzon", "CF", "Central America", "DIGER", "Djibouti", "East Africa",
  "Eritrea", "Ghana", "International", "Iran", "Iran payment", "Iraq", "Iraq Wheat",
  "Nigeria", "Paper Trade", "SBPP", "Trading Co", "Wheat",
];

/**
 * Maliyet merkezi seçenekleri — KANONİK adlar (`costCenterLabel` çıktısı). Eski ERP adları
 * çözümleyicide kanoniğe göre genişletilir (`resolve.ts` → `expandRenames`), yani yetki
 * yeniden adlandırmada daralmaz.
 */
export const COST_CENTER_OPTIONS: readonly string[] = [
  "BRAZIL - PAPER TRADING", "BUSINESS DEVELOPMENT", "CBOT/HEDGE",
  "DJIBOUTI - INVESTMENT", "DJIBOUTI - OPERATIONS", "ERITREA - OPERATIONS",
  "GHANA - OPERATIONS", "HQ - EXECUTION / OPERATION", "HQ - EXECUTIVE MANAGEMENT",
  "HQ - FINANCE", "HQ - SHARED COSTS", "IRAN - OPERATIONS", "IRAQ - INVESTMENT",
  "IRAQ - OPERATIONS", "NIGERIA - OPERATIONS", "VENEZ - INDUSTRIAL TRADING",
  "VENEZ - NON-AGRO BUSINESS", "VENEZ - PRODUCTION", "VENEZ - TRADING",
  "VENEZ - TRAVEL & HOSPITALITY", "VENEZ - CAMPOS VALLE VERDE",
];

/** E.M Bakış kartları — boş liste = hepsi. Kimlikler kartların kendi kapısında (`useEmCard`). */
export const EM_CARD_OPTIONS: readonly string[] = ["period", "pnl", "realized", "demurrage", "pending"];

/** P&L segmentleri (aktarımın yazımı, `pnlExports.ts`) — boş liste = konsolide. */
export const PNL_SEGMENT_OPTIONS: readonly string[] = [
  "CBOT Hedge Desk", "Djibouti", "EM Operations", "Emerging Markets HQ", "Eritrea", "Ghana",
  "International HQ", "Iran", "Iraq", "Iraq (Excl. Wheat)", "Iraq Operations", "Iraq Wheat",
  "Nigeria", "Papertrade", "Trabzon (SBPP)", "Trading Co.", "Venezuela",
];

export const SECURITY_COLUMNS = [
  "tyro_tradeusersecurityid",
  "tyro_useremail",
  "tyro_isfulladmin",
  "tyro_iscostcenteradmin",
  "tyro_issegmentadmin",
  "tyro_isscreenadmin",
  "tyro_isautomationadmin",
  "tyro_screens",
  "tyro_segments",
  "tyro_costcenters",
  "tyro_emcards",
  "tyro_pnlsegments",
  "tyro_ownedcostcenters",
  "modifiedon",
] as const;

/** Uygulamanın gördüğü satır. */
export interface SecurityRow {
  /** Dataverse kayıt kimliği; henüz kaydedilmemişse boş. */
  id: string;
  /** Giriş adresi (UPN), küçük harf. */
  upn: string;
  isFullAdmin: boolean;
  isCostCenterAdmin: boolean;
  isSegmentAdmin: boolean;
  isScreenAdmin: boolean;
  /** Otomasyonların gönderildiği hesap (yetki değil). */
  isAutomationAdmin: boolean;
  screens: Permission[];
  segments: string[];
  costCenters: string[];
  /** E.M Bakış'ta açık kartlar; boş = hepsi. */
  emCards: string[];
  /** P&L kartlarının segmentleri; boş = konsolide. */
  pnlSegments: string[];
  /** Sorumlu olduğu maliyet merkezleri (kanonik ad) — yetki değil, bkz. dosya başı. */
  ownedCostCenters: string[];
  modifiedOn: string | null;
}

export type SecurityFlag = "isFullAdmin" | "isScreenAdmin" | "isCostCenterAdmin" | "isSegmentAdmin";

/** Profilde "rol" yerine görünen bayrak adları (sıra: geniş → dar). */
export const FLAG_KEYS: readonly SecurityFlag[] = [
  "isFullAdmin",
  "isScreenAdmin",
  "isCostCenterAdmin",
  "isSegmentAdmin",
];

/** Otomasyon hesabının rol kimliği (Güvenlik raporunda ve profilde "erişim türü" olarak görünür). */
export const AUTOMATION_ROLE = "isAutomationAdmin";

export function normalizeUpn(value: string | null | undefined): string {
  return String(value ?? "").trim().toLowerCase();
}

/** "492150000,492150003" → seçenek adları. Tanınmayan değer DÜŞER (fail-closed). */
function decode<T>(raw: unknown, options: readonly T[]): T[] {
  if (raw === null || raw === undefined || raw === "") return [];
  const out: T[] = [];
  for (const part of String(raw).split(",")) {
    const option = options[Number(part.trim()) - VALUE_BASE];
    if (option !== undefined && !out.includes(option)) out.push(option);
  }
  return out;
}

/** Seçenek adları → "492150000,492150003"; boş liste `null` (Dataverse boş çoklu seçimi böyle ister). */
function encode<T>(items: readonly T[], options: readonly T[]): string | null {
  const values = items
    .map((x) => options.indexOf(x))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b)
    .map((i) => String(VALUE_BASE + i));
  return values.length ? values.join(",") : null;
}

export function parseSecurityRow(raw: Record<string, unknown>): SecurityRow {
  return {
    id: String(raw.tyro_tradeusersecurityid ?? ""),
    upn: normalizeUpn(raw.tyro_useremail as string),
    isFullAdmin: raw.tyro_isfulladmin === true,
    isCostCenterAdmin: raw.tyro_iscostcenteradmin === true,
    isSegmentAdmin: raw.tyro_issegmentadmin === true,
    isScreenAdmin: raw.tyro_isscreenadmin === true,
    isAutomationAdmin: raw.tyro_isautomationadmin === true,
    screens: decode(raw.tyro_screens, SCREEN_OPTIONS),
    segments: decode(raw.tyro_segments, SEGMENT_OPTIONS),
    costCenters: decode(raw.tyro_costcenters, COST_CENTER_OPTIONS),
    emCards: decode(raw.tyro_emcards, EM_CARD_OPTIONS),
    pnlSegments: decode(raw.tyro_pnlsegments, PNL_SEGMENT_OPTIONS),
    ownedCostCenters: decode(raw.tyro_ownedcostcenters, COST_CENTER_OPTIONS),
    modifiedOn: (raw.modifiedon as string) ?? null,
  };
}

/** Yazılacak gövde. UPN ayrı yazılır (yalnız oluştururken), kimlik bir kez verilir. */
export function securityBody(row: Omit<SecurityRow, "id" | "upn" | "modifiedOn">): Record<string, unknown> {
  return {
    tyro_isfulladmin: row.isFullAdmin,
    tyro_iscostcenteradmin: row.isCostCenterAdmin,
    tyro_issegmentadmin: row.isSegmentAdmin,
    tyro_isscreenadmin: row.isScreenAdmin,
    tyro_isautomationadmin: row.isAutomationAdmin,
    tyro_screens: encode(row.screens, SCREEN_OPTIONS),
    tyro_segments: encode(row.segments, SEGMENT_OPTIONS),
    tyro_costcenters: encode(row.costCenters, COST_CENTER_OPTIONS),
    tyro_emcards: encode(row.emCards, EM_CARD_OPTIONS),
    tyro_pnlsegments: encode(row.pnlSegments, PNL_SEGMENT_OPTIONS),
    tyro_ownedcostcenters: encode(row.ownedCostCenters, COST_CENTER_OPTIONS),
  };
}

/** Yeni kişinin satırı: her şey kapalı. Ekranları yönetici Güvenlik sayfasından seçer. */
export function emptySecurityRow(upn: string): SecurityRow {
  return {
    id: "",
    upn: normalizeUpn(upn),
    isFullAdmin: false,
    isCostCenterAdmin: false,
    isSegmentAdmin: false,
    isScreenAdmin: false,
    isAutomationAdmin: false,
    screens: [],
    segments: [],
    costCenters: [],
    emCards: [],
    pnlSegments: [],
    ownedCostCenters: [],
    modifiedOn: null,
  };
}
