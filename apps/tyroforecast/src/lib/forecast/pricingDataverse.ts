// ════════════════════════════════════════════════════════════════════════════
// pricingDataverse — Fiyat Yönetimi READ-ONLY veri katmanı (Dataverse)
// ────────────────────────────────────────────────────────────────────────────
// dataverseService.fetchForecastCostPrices'ten gelen ham başlık + satır dizilerini
// alır, (traderId + itemId + forecastYear) anahtarıyla gruplar. UI sadece okur.
//
// Fiyatlar ÜRÜN BAZLI (revizyon madde 5): servis ürün başına tek fiyat kaynağı
// döndürüyor. ERP trader/yıl kolonlarını kaldırınca traderId '' ve forecastYear
// null gelir; anahtar o zaman fiilen yalnızca ürün olur.
//
// ÇAKIŞAN KALEMLER (SOP Faz I madde 3): aynı ürün + maliyet grubu (DAP) + kalem +
// ay için birden fazla ERP kaydı varsa oluşturulma tarihi en yeni olan geçerli;
// süzme dataverseService.fetchForecastCostPrices'te (costLines.js) yapılıyor,
// buraya süzülmüş satırlar gelir.
//
// MARJ FİYATA GİRMEZ (revizyon madde 4): marj Tahmin Listesi'nde satır bazında
// yüzde olarak giriliyor. ERP'de eskiden girilmiş marj kalemleri hâlâ durabilir;
// bunlar maliyet satırlarından AYRILIR (legacyMarginLines) ve hiçbir toplama
// girmez. Tanıma dataverseService.isMarginCostType'tan — tek kaynak.
// ════════════════════════════════════════════════════════════════════════════

// dataverseService plain JS — allowJs ile import edilir, export tipi `any`
import { fetchForecastCostPrices, isMarginCostType } from './dataverseService.js'

export type DvPriceLine = {
  id: string
  traderId: string
  itemId: string
  forecastYear: number | null
  costType: string
  /** Maliyet kalemi grubu (mserp_costtypegroup). ERP kademeli dolduruyor — boş olabilir. */
  costGroup: string
  amount: number
  currency: string
  startDate: string | null
  endDate: string | null
  active: boolean
  /** ERP'de satırın oluşturulma zamanı (ISO) — okunamıyorsa null */
  createdAt?: string | null
  /**
   * Çakışan kayıt ayıklamasında aralığı DARALTILDIYSA ERP'deki gerçek aralık
   * (startDate/endDate artık yalnızca bu kaydın geçerli olduğu ayları gösterir).
   */
  trimmedFrom?: { startDate: string | null; endDate: string | null }
}

export type DvPriceHeader = {
  id: string
  traderId: string
  traderName: string
  itemId: string
  itemName: string
  forecastYear: number | null
  active: boolean
  dataAreaId: string
}

export type DvPriceSheet = DvPriceHeader & {
  /** Yalnızca MALİYET kalemleri — eski marj satırları burada YOK */
  lines: DvPriceLine[]
  /**
   * ERP'de kalmış ESKİ marj satırları ('Marj - Yurt İçi' / 'Marj - Yurt Dışı' /
   * 'Marj'). Gösterilmiyor ve hiçbir toplama girmiyor; ekranda yalnızca sayısı
   * not olarak belirtiliyor.
   */
  legacyMarginLines: DvPriceLine[]
}

function groupKey(traderId: string, itemId: string, year: number | null): string {
  return `${traderId}||${itemId}||${year ?? ''}`
}

// Trader kodlarına göre Dataverse'ten fiyat başlık+satırlarını çek, gruplu döndür.
// ────────────────────────────────────────────────────────────────────────────
// MALİYET GRUBU SEMANTİĞİ
// ────────────────────────────────────────────────────────────────────────────
// ERP kalemleri mserp_costtypegroup ile gruplanıyor ve gruplar ALTERNATİF
// teslim rotaları (DAP = Delivered At Place: "DAPDerince", "DAP Gemlik",
// "DAP Mersin"). Trader bir rota seçer; rotalar toplanmaz.
//
// 'General' grubu rota DEĞİL, ORTAK maliyet kovası: içindeki kalemler (bugün
// yalnızca Satınalma Maliyeti) her rotaya dahildir. Bu yüzden her rotanın
// toplamı = kendi kalemleri + ortak kalemler; 'General' ayrı bir rota olarak
// listelenmez.
//
// Grup adı ERP tarafından belirleniyor; burada tek sabitte tutuluyor ki ad
// değişirse tek yer güncellenmesi yeterli olsun.
export const COMMON_COST_GROUP = 'General'

export function isCommonCostGroup(name: string): boolean {
  return String(name || '').trim().toLocaleLowerCase('tr-TR') === COMMON_COST_GROUP.toLocaleLowerCase('tr-TR')
}

// preferTraders: aynı ürünün birden fazla trader başlığı varsa (ERP geçiş dönemi)
// hangisinin gösterileceği — filtre DEĞİL, tüm ürünler gelir.
export type PriceSheetsMeta = {
  /**
   * ERP'den satırların oluşturulma tarihi okunabildi mi. false ise çakışan
   * (aynı kalem + ay) kayıtlar ayıklanamadı — hangisinin yeni olduğu bilinmiyor.
   */
  createdAtAvailable: boolean
  /** Çakışma ayıklamasında tamamen elenen / aralığı daraltılan kayıt sayısı */
  overlap: { dropped: number; trimmed: number }
}

export async function loadPriceSheets(account: unknown, preferTraders: string[]): Promise<DvPriceSheet[]> {
  return (await loadPriceSheetsWithMeta(account, preferTraders)).sheets
}

export async function loadPriceSheetsWithMeta(
  account: unknown,
  preferTraders: string[],
): Promise<{ sheets: DvPriceSheet[]; meta: PriceSheetsMeta }> {
  const { headers, lines, createdAtAvailable, overlap } = (await fetchForecastCostPrices(account, preferTraders)) as unknown as {
    headers: DvPriceHeader[]
    lines: DvPriceLine[]
    createdAtAvailable: boolean
    overlap: { dropped: number; trimmed: number }
  }

  const byKey = new Map<string, DvPriceSheet>()
  for (const h of headers) {
    byKey.set(groupKey(h.traderId, h.itemId, h.forecastYear), { ...h, lines: [], legacyMarginLines: [] })
  }
  for (const l of lines) {
    const k = groupKey(l.traderId, l.itemId, l.forecastYear)
    let sheet = byKey.get(k)
    if (!sheet) {
      // Başlığı olmayan satır (beklenmez) — savunma amaçlı sentetik başlık
      sheet = {
        id: `synthetic:${k}`,
        traderId: l.traderId,
        traderName: '',
        itemId: l.itemId,
        itemName: '',
        forecastYear: l.forecastYear,
        active: true,
        dataAreaId: '',
        lines: [],
        legacyMarginLines: [],
      }
      byKey.set(k, sheet)
    }
    // Eski marj satırı → ayrı kova (fiyata girmez, yalnızca sayısı gösterilir)
    if (isMarginCostType(l.costType)) sheet.legacyMarginLines.push(l)
    else sheet.lines.push(l)
  }

  const sheets = [...byKey.values()]
  for (const s of sheets) {
    s.lines.sort((a, b) => {
      const d = String(a.startDate || '').localeCompare(String(b.startDate || ''))
      return d !== 0 ? d : a.costType.localeCompare(b.costType, 'tr')
    })
  }
  sheets.sort((a, b) =>
    a.itemId.localeCompare(b.itemId, 'tr') || a.traderId.localeCompare(b.traderId, 'tr'))
  return { sheets, meta: { createdAtAvailable: !!createdAtAvailable, overlap: overlap || { dropped: 0, trimmed: 0 } } }
}

// Aktif MALİYET satırlarının para birimi bazında toplamı (eski marjlar hariç —
// zaten sheet.lines'ta değiller)
export type SheetTotal = { currency: string; amount: number }
export function sheetTotals(sheet: DvPriceSheet): SheetTotal[] {
  const byCur = new Map<string, number>()
  for (const l of sheet.lines) {
    if (!l.active) continue
    byCur.set(l.currency, (byCur.get(l.currency) || 0) + l.amount)
  }
  return [...byCur.entries()].map(([currency, amount]) => ({ currency, amount }))
}
