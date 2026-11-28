// ════════════════════════════════════════════════════════════════════════════
// weeklyPlan.js tip bildirimleri — modül plain JS (repo deseni: .d.ts sidecar)
// Plan şeması burada tek kaynaktan tanımlı; TahminListesiPage ve planExport
// buradan import eder.
// ════════════════════════════════════════════════════════════════════════════

/**
 * Ürünün geçmiş cari adayı — pct: o müşterinin ürün toplamındaki payı (%),
 * qty: aynı dönemdeki satış miktarı (ton). qty eski planlarda yok.
 */
export type PlanCariCandidate = { id: string; name: string | null; pct: number | null; qty?: number | null }

/** Plan satırı — bir ürünün bir ayının bir haftası */
export type PlanRow = {
  id: string
  monthKey: string            // 'YYYY-MM'
  weekNo: number
  period: string              // 'Eylül 2026 · Hafta 2'
  pid: string
  name: string
  /** Kategori L2 — Tahmin Listesi'nin üst kırılımı (ör. "Yem Katkı Maddeleri"). v4+ */
  seg2?: string
  /** Kategori L3 — L2'nin altındaki kırılım (ör. "Amino Asit") */
  seg: string
  /** Teslim rotası (maliyet grubu) — birim fiyat bu rotanın kalemlerinden. v5+ */
  costGroup?: string
  /** @deprecated Eski marj tipi (Yurt İçi/Dışı) — marj artık marginPct (madde 4) */
  marginType?: string
  /** Marj yüzdesi — maliyet grubunun sağında girilir; null → marjsız (madde 4) */
  marginPct?: number | null
  cariId: string              // '' → cari belirlenmedi (boş bırakılabilir)
  cariName: string
  qty: number                 // ton — ERP'ye giden miktar ("Aylık Miktar (ton)"), düzenlenebilir
  /**
   * AI'ın önerdiği haftalık miktar (ton) — "Aylık Miktar (AI)" sütunu. SALT-OKUNUR:
   * kullanıcı qty'yi değiştirse de değişmez ve ERP'ye GİTMEZ (SOP Faz I madde 2).
   * Elle eklenen satırlarda ve kilitli (ERP) satırlarda yok. v7+
   */
  aiQty?: number
  /** AI önerisinin dayanağı: Bütçe Tahmini ('budget') ya da modelin kendi tahmini ('model') */
  aiBasis?: 'budget' | 'model'
  /**
   * Satır ERP'deki daha önce yapılmış bir tahminden geldi (kilitsiz ay, düzenlenebilir).
   * qty/amount ERP'deki değerdir; marj yüzdesi ERP'de saklanmadığı için bilinmez.
   */
  fromErp?: boolean
  unitPrice?: number | null   // ton başına birim maliyet (fiyat listesi, marj hariç) — v2+
  /** Marj öncesi tutar = qty × unitPrice (elle de girilebilir). Eski planlarda yok → amount */
  baseAmount?: string
  amount: string              // MARJLI tutar = baseAmount × (1 + marginPct/100) — ERP'ye giden
  manual?: boolean            // trader'ın elle eklediği satır (tahminden gelmedi)
  /**
   * Satır ÖRNEĞİ kimliği. Aynı ürün+ay için birden fazla satır olabilir (ör. iki
   * farklı cariye satış); gruplama (ay, ürün, lineId) ile yapılır. Orijinal
   * satırlarda tanımsızdır → varsayılan örnek.
   */
  lineId?: string
  /**
   * KİLİTLİ ay satırı — ERP'deki kesinleşmiş veriden üretildi, salt-okunur.
   * Kesinleştirme bu satırları hiç göndermez; ay yalnızca ERP'de admin
   * tarafından revize edilebilir (revizyon madde 6).
   */
  locked?: boolean
  /** Kilitli satırın ERP kaydı kimliği (mserp_tryaisalesforecastexporttableid) */
  erpId?: string
}

export type Plan = {
  version: number
  generatedAt: number
  trader: {
    codes: string[]
    names: string[]
    scope: string
    /** Filtrede seçilen ana trader(lar) — ERP'deki Ana Trader alanının kaynağı */
    mainCodes?: string[]
  }
  /** Son ERP kilit senkronu — hangi ay için, hangi aylar kilitli bulundu */
  lockSync?: { at: number; currentMonth: string; lockedMonths: string[] } | null
  /**
   * Plan ERP'deki eski tahminlerle henüz birleştirilmedi (yalnızca yeni Aktar'dan
   * çıkan planlarda). İlk başarılı ERP okumasında kilitsiz aylardaki ERP satırları
   * getirilir ve bayrak kaldırılır — kullanıcının sonradan yaptığı düzenlemeler
   * bir daha ezilmez.
   */
  erpMergePending?: boolean
  modelLabel: string
  scenarioLabel?: string | null
  horizon: number
  baselineLabel: string
  customers: Array<{ id: string; name: string | null }>
  productCustomers?: Record<string, PlanCariCandidate[]>   // v3+
  rows: PlanRow[]
}

export const PLAN_KEY: string
export const PLAN_VERSION: number
export const DEFAULT_COST_GROUP: string

/**
 * Ürün+ay → ton başına birim MALİYET (marj hariç — marj listede yüzde olarak girilir).
 * Maliyet grupları alternatif teslim rotası olduğu için toplanmaz: her rotanın
 * maliyeti kendi kalemleri + ortak kalemler (Satınalma). ERP'deki eski marj
 * kalemleri atlanır.
 */
export function buildPriceAmountIndex(data: unknown): {
  /** costGroup verilmezse EN UYGUN (en ucuz) rota */
  get(itemId: string, monthKey: string, costGroup?: string): number | null
  /** O ürün+ayda tanımlı teslim rotaları (alfabetik) */
  routesOf(itemId: string, monthKey: string): string[]
}

export function buildWeeklyPlan(result: unknown, opts?: Record<string, unknown>): Plan | null

/**
 * Toplamı (ton) paylara böler; parçaların toplamı girilen toplama birebir eşit,
 * yuvarlama farkı en büyük paylı kaleme eklenir (SOP Faz I madde 5).
 */
export function distributeByShare(total: number, weights: number[]): number[]

/**
 * Ürün+ay tahminini carilere geçmiş satış payına göre böler. Toplam birebir
 * korunur; miktarı 0 olan cari için satır açılmaz; aday yoksa tek boş-cari satırı.
 */
export function splitMonthAcrossCaris(
  monthTon: number,
  cands: Array<{ id: string; name?: string | null; pct?: number | null; qty?: number | null }> | null | undefined,
): Array<{ cariId: string; cariName: string; qty: number }>

/**
 * Ürün+ay tahminini bütçeye göre dağıtır: bütçeli pazar o pazarın carilerine
 * bütçe kadar, bütçesiz pazar/pazarı bilinmeyen cariler AI tahmininin payı kadar.
 */
export function splitMonthWithBudget(
  monthTon: number,
  cands: Array<{ id: string; name?: string | null; pct?: number | null; qty?: number | null }> | null | undefined,
  cell: { ic: number | null; ihr: number | null } | null,
  marketOf: ((cariId: string) => 'ic' | 'ihr' | null) | null | undefined,
): Array<{ cariId: string; cariName: string; qty: number; basis: 'budget' | 'model' }>

export const WEEKS_PER_MONTH: number

/** Aylık miktarı (ton) 4 haftaya böler — 3 ondalık, toplam aylık değere eşit */
export function splitMonthQty(monthQty: number): number[]
/** Aylık tutarı haftalara böler (varsayılan 4) — 2 ondalık, toplam aylık değere eşit */
export function splitMonthAmount(monthAmount: number, parts?: number): number[]

/** Satırın marj öncesi tutarı — eski planlarda amount */
export function baseAmountOf(row: PlanRow): string
/** Marj öncesi tutara marj yüzdesini uygular; marj öncesi boşsa '' */
export function withMargin(base: string | number | null | undefined, marginPct: number | null | undefined): string

/** Ürün örneğinin marj yüzdesini değiştirir; marjlı tutar marj öncesinden hesaplanır */
export function setProductMargin(rows: PlanRow[], rowIds: string[], marginPct: number | null | ''): PlanRow[]

/** Rota değişince birim maliyet ve tutarlar yeniden hesaplanır (unitPrice null → tutar boş) */
export function repriceProduct(
  rows: PlanRow[],
  rowIds: string[],
  patch: { costGroup: string; unitPrice: number | null },
): PlanRow[]

/**
 * Bir ürün örneğinin haftalarını aylık değerlerden yeniden yazar (her zaman 4 hafta).
 * monthAmount = MARJ ÖNCESİ aylık tutar ('' → boşaltır); verilmezse birim fiyat
 * varsa marj öncesi = miktar × birim fiyat. Marjlı tutar satırın marj yüzdesiyle
 * hesaplanır. Planın tüm satırlarını döndürür.
 */
export function rewriteProductMonth(
  rows: PlanRow[],
  rowIds: string[],
  patch?: { monthQty?: number; monthAmount?: number | '' },
): PlanRow[]

export function monthLabel(key: string): string
export function currentMonthKey(): string
export function shiftMonthKey(key: string, n: number): string
/** İçinde bulunulan aydan sonraki `count` ayın anahtarları ('YYYY-MM') */
export function futureMonthKeys(count?: number): string[]

/** Bir ürün+ay için 4 haftalık manuel satır üretir (tutar = haftalık miktar × birim fiyat) */
export function buildManualRows(input: {
  pid: string
  name?: string
  seg?: string
  seg2?: string
  costGroup?: string
  marginPct?: number | null
  cariId?: string
  cariName?: string
  monthKey: string
  monthQty: number
  unitPrice?: number | null
}): PlanRow[]

/** Hiç tahmin aktarılmamışken manuel listeye başlamak için boş plan dokümanı */
export function emptyManualPlan(input?: {
  traderCodes?: string[]
  traderNames?: string[]
  scope?: string
  customers?: Array<{ id: string; name: string | null }>
}): Plan

/** Bir satır örneğinin gruplama anahtarı — `pid##lineId` */
export function lineKeyOf(row: PlanRow): string

/**
 * Aynı ürün + ay için bu cari başka bir satırda var mı? (ürün + ay + cari tekrarı
 * yasak — SOP Faz I madde 5). Boş cari kontrol edilmez.
 */
export function hasCariDuplicate(
  rows: PlanRow[],
  pid: string,
  monthKey: string,
  cariId: string,
  excludeIds?: Set<string> | string[],
): boolean

/**
 * Bir ürün+ayın haftalarını kopyalar: yeni cari (ve istenirse yeni aylık miktar)
 * ile yeni bir satır örneği üretir. Kaynak satırlar değişmez.
 */
export function duplicateProductRows(
  sourceWeeks: PlanRow[],
  patch?: { cariId?: string; cariName?: string; monthQty?: number },
): PlanRow[]

/**
 * Kayıtlı plandaki grup içi carileri boşaltır (satırı silmez).
 * cleared = carisi boşaltılan satır sayısı; 0 ise plan aynı referansla döner.
 */
export function stripInternalCustomers(
  plan: Plan | null,
  internalAccounts: Set<string> | null | undefined,
): { plan: Plan | null; cleared: number; names: string[] }

export function readPlan(): Plan | null
export function writePlan(plan: Plan): boolean
export function clearPlan(): void
