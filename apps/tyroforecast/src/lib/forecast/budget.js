// ════════════════════════════════════════════════════════════════════════════
// budget — Bütçe Tahmini (SOP Faz I madde 4) saf yardımcıları
// ────────────────────────────────────────────────────────────────────────────
// Bütçe Dataverse'te tyro_ForecastBudget tablosunda (TyroForecast çözümü)
// tutuluyor: satır = mali yıl + ürün + pazar (İç Piyasa / İhracat), kolonlar =
// Temmuz … Haziran aylık miktar (ton). Tekil anahtar: mali yıl + ürün + pazar —
// aynı ürün için en fazla bir İç Piyasa ve bir İhracat satırı olur.
//
// Mali yıl Temmuz–Haziran; Trade tablolarıyla aynı biçimde "26-27" (= Temmuz
// 2026 – Haziran 2027).
//
// Bu modül Dataverse'e ve env'e bağlı değil — node ile doğrudan test edilir.
// ════════════════════════════════════════════════════════════════════════════

/** Pazar seçenek değerleri (tyro_market picklist — publisher öneki 49215) */
export const BUDGET_MARKET_VALUE = { ic: 492150000, ihr: 492150001 }
export const BUDGET_MARKET_LABEL = { ic: 'İç Piyasa', ihr: 'İhracat' }

/** Option set değeri → 'ic' | 'ihr' | null */
export function marketKeyOfValue(v) {
  const n = Number(v)
  if (n === BUDGET_MARKET_VALUE.ic) return 'ic'
  if (n === BUDGET_MARKET_VALUE.ihr) return 'ihr'
  return null
}

/** Mali yılın ayları, Temmuz'dan Haziran'a: [kolon adı, ay no, Türkçe ad] */
export const BUDGET_MONTHS = [
  ['tyro_tonjul', 7, 'Temmuz'], ['tyro_tonaug', 8, 'Ağustos'], ['tyro_tonsep', 9, 'Eylül'],
  ['tyro_tonoct', 10, 'Ekim'], ['tyro_tonnov', 11, 'Kasım'], ['tyro_tondec', 12, 'Aralık'],
  ['tyro_tonjan', 1, 'Ocak'], ['tyro_tonfeb', 2, 'Şubat'], ['tyro_tonmar', 3, 'Mart'],
  ['tyro_tonapr', 4, 'Nisan'], ['tyro_tonmay', 5, 'Mayıs'], ['tyro_tonjun', 6, 'Haziran'],
]

const pad2 = (n) => String(n).padStart(2, '0')

/** 'YYYY-MM' → mali yıl '26-27' (Temmuz ve sonrası yeni mali yıl) */
export function fiscalYearOfMonth(monthKey) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(monthKey || ''))
  if (!m) return ''
  const y = Number(m[1])
  const mo = Number(m[2])
  const start = mo >= 7 ? y : y - 1
  return `${pad2(start % 100)}-${pad2((start + 1) % 100)}`
}

/** Mali yılın başlangıç yılı: '26-27' → 2026 */
export function fiscalYearStart(fy) {
  const m = /^(\d{2})-(\d{2})$/.exec(String(fy || ''))
  return m ? 2000 + Number(m[1]) : NaN
}

/** Mali yılın 12 ay anahtarı, BUDGET_MONTHS sırasıyla: '26-27' → ['2026-07', …, '2027-06'] */
export function fiscalYearMonthKeys(fy) {
  const start = fiscalYearStart(fy)
  if (!Number.isFinite(start)) return []
  return BUDGET_MONTHS.map(([, mo]) => `${mo >= 7 ? start : start + 1}-${pad2(mo)}`)
}

/** Bugünün mali yılı */
export function currentFiscalYear(now = new Date()) {
  return fiscalYearOfMonth(`${now.getFullYear()}-${pad2(now.getMonth() + 1)}`)
}

/** Bir sonraki/önceki mali yıl: shiftFiscalYear('26-27', 1) → '27-28' */
export function shiftFiscalYear(fy, n) {
  const start = fiscalYearStart(fy) + n
  return Number.isFinite(start) ? `${pad2(start % 100)}-${pad2((start + 1) % 100)}` : ''
}

/** Kayıt adı (tyro_name) — okunur ve tekil: '26-27 · 323056 · İç Piyasa' */
export function budgetRecordName(fy, itemCode, market) {
  return `${fy} · ${String(itemCode || '').trim()} · ${BUDGET_MARKET_LABEL[market] || market}`
}

/**
 * Müşteri grubu → pazar. D365 müşteri grubu kodlaması: YI… = Yurt İçi,
 * YD… = Yurt Dışı (YIGD, YIGI, YIGD-C, 329-YIGD, YDGD, 320-YDGD …). Diğer
 * şirketlerin grupları (EU, DMGO …) bilinmiyor → null.
 */
export function marketOfCustGroup(group) {
  const g = String(group || '').trim().toUpperCase()
  if (/(?:^|-)YI/.test(g)) return 'ic'
  if (/(?:^|-)YD/.test(g)) return 'ihr'
  return null
}

/**
 * Bütçe satırlarından ürün + ay → { ic, ihr } indeksi. Değer null = o pazar
 * için o ayda bütçe girilmemiş (AI kendi tahminini yapar); 0 = bütçe sıfır.
 * @param {Array<{itemCode:string, market:'ic'|'ihr', fiscalYear:string, tons:(number|null)[]}>} records
 *   tons: BUDGET_MONTHS sırasıyla 12 değer
 */
export function buildBudgetIndex(records) {
  const map = new Map()   // `${pid}|${monthKey}` → { ic, ihr }
  for (const r of records || []) {
    const pid = String(r.itemCode || '').trim()
    const market = r.market
    if (!pid || (market !== 'ic' && market !== 'ihr')) continue
    const keys = fiscalYearMonthKeys(r.fiscalYear)
    keys.forEach((mk, i) => {
      const v = r.tons?.[i]
      if (v == null || v === '' || !Number.isFinite(Number(v))) return
      const k = `${pid}|${mk}`
      const cell = map.get(k) || { ic: null, ihr: null }
      cell[market] = Math.max(0, Number(v))
      map.set(k, cell)
    })
  }
  return {
    size: map.size,
    /** Ürün+ay bütçesi; hiçbir pazarda bütçe yoksa null */
    get(pid, monthKey) {
      return map.get(`${String(pid || '').trim()}|${monthKey}`) || null
    },
  }
}
