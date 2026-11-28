// ════════════════════════════════════════════════════════════════════════════
// planRules — Kesinleştirme kuralları (saf fonksiyonlar, Dataverse çağrısı yok)
// ────────────────────────────────────────────────────────────────────────────
// 1) KİLİTLEME (revizyon madde 6)
//    Ay M'de kesinleştirilen tahmin, takip eden 3 ayı (M+1, M+2, M+3) kilitler
//    (SOP Faz I madde 1: 2 aydan 3 aya çıkarıldı — tek sabit LOCK_MONTHS_AHEAD).
//    Kilitli ay bir daha tahmin edilmez ve uygulama tarafından yazılmaz; ERP'deki
//    veri gösterilir. Revize etmenin tek yolu admin'in ERP'de elle güncellemesidir.
//
//    Kilit bilgisi ERP'de ayrı bir alanda TUTULMUYOR (export tablosunda yok). Bu
//    yüzden ERP verisinden türetiliyor:
//
//      Bir trader'ın X ayı, o trader'a ait ERP satırlarından en az biri X'ten
//      EN FAZLA 3 AY ÖNCE oluşturulmuşsa (mserp_trycreateddatetime) kilitlidir.
//
//    Ekim'de oluşturulan Kasım/Aralık/Ocak satırları kilit taşır; Şubat (4 ay
//    sonra) açık kalır. Admin'in ERP'de yaptığı güncelleme oluşturma tarihini
//    değiştirmediği için kilit korunur. ERP'ye kalıcı bir "Kilitli" alanı
//    eklenirse yalnızca isLockingRow değişir.
//
// 2) ANA TRADER (revizyon madde 3)
//    ERP'deki Ana Trader alanının kaynağı: filtrede seçilen ana trader → trader
//    master → trader'ın kendi kodu.
//
// Ayrı modül: dataverseService import.meta.env'e bağlı; bu kurallar node ile
// doğrudan test edilebilsin diye ondan bağımsız tutuluyor.
// ════════════════════════════════════════════════════════════════════════════

import { monthLabel, shiftMonthKey } from './weeklyPlan.js'
import type { Plan, PlanRow } from './weeklyPlan.js'

/** Kesinleştirmenin kilitlediği ay sayısı — içinde bulunulan ayı takip eden */
export const LOCK_MONTHS_AHEAD = 3

/** ERP export satırı — dataverseService.fetchForecastExportRows çıktısının kullanılan kısmı */
export type ErpForecastRow = {
  id: string
  key: string
  forecastDate: string        // 'YYYY-MM-DD'
  itemId: string
  itemName: string
  description: string
  accountNum: string
  qty: number
  amount: number
  mainTraderId: string
  traderId: string
  owner: string
  createdAt: string | null    // ISO — ERP doldurur
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/** 'YYYY-MM-DD' (yalnız tarih) → 'YYYY-MM'. Saat dilimi dönüşümü YOK — tarih alanı. */
export function monthKeyOfDate(v: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})/.exec(String(v || ''))
  return m ? `${m[1]}-${m[2]}` : null
}

/**
 * ISO tarih-saat → YEREL takvimde 'YYYY-MM'. ERP UTC yazıyor; ayın 1'inde
 * 01:00'de (TR) yapılan kesinleştirme UTC'de bir önceki aya düşerdi.
 */
export function monthKeyOfDateTime(v: string | null | undefined): string | null {
  if (!v) return null
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return null
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`
}

/** from → to arası ay farkı (to - from) */
export function monthDiff(from: string, to: string): number {
  const [fy, fm] = from.split('-').map(Number)
  const [ty, tm] = to.split('-').map(Number)
  return (ty * 12 + tm) - (fy * 12 + fm)
}

/** Bir ayın tüm günleri ('YYYY-MM-DD') — ERP'de hafta başı dışındaki tarihler de olabilir */
export function daysOfMonth(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  const out: string[] = []
  for (let d = 1; d <= last; d++) out.push(`${monthKey}-${pad2(d)}`)
  return out
}

/** Tarihin plan haftası: 1–7 → 1, 8–14 → 2, 15–21 → 3, 22+ → 4 */
export function weekNoOfDate(date: string): number {
  const day = Number(String(date).slice(8, 10)) || 1
  return Math.min(4, Math.floor((day - 1) / 7) + 1)
}

/** Bu ay yapılan kesinleştirmenin kilitleyeceği aylar: C+1 … C+LOCK_MONTHS_AHEAD */
export function monthsLockedBy(currentMonth: string): string[] {
  const out: string[] = []
  for (let i = 1; i <= LOCK_MONTHS_AHEAD; i++) out.push(shiftMonthKey(currentMonth, i))
  return out
}

/** Bu satır ayını kilitliyor mu? (oluşturulduğu ay, tahmin ayından en fazla LOCK_MONTHS_AHEAD ay önce) */
export function isLockingRow(row: Pick<ErpForecastRow, 'forecastDate' | 'createdAt'>): boolean {
  const month = monthKeyOfDate(row.forecastDate)
  const created = monthKeyOfDateTime(row.createdAt)
  if (!month || !created) return false
  const d = monthDiff(created, month)
  return d >= 0 && d <= LOCK_MONTHS_AHEAD
}

/**
 * Trader'ın kilitli ayları → o aydaki trader satırları.
 * Kilit trader bazında: başka trader'ın satırı bizim ayımızı kilitlemez.
 */
export function lockedMonthsOf(
  rows: ErpForecastRow[],
  traderCodes: string[],
): Map<string, ErpForecastRow[]> {
  const ours = new Set((traderCodes || []).filter(Boolean).map(String))
  const byMonth = new Map<string, ErpForecastRow[]>()
  for (const r of rows || []) {
    if (!ours.has(String(r.traderId || ''))) continue
    const mk = monthKeyOfDate(r.forecastDate)
    if (!mk) continue
    const arr = byMonth.get(mk) || []
    arr.push(r)
    byMonth.set(mk, arr)
  }
  const out = new Map<string, ErpForecastRow[]>()
  for (const [mk, arr] of byMonth) {
    if (arr.some(isLockingRow)) out.set(mk, arr)
  }
  return out
}

/** Kilit kontrolü yapılacak aylar: plandaki gelecek aylar + bu ayın kilitleyeceği aylar */
export function lockCheckMonths(plan: Plan | null, currentMonth: string): string[] {
  const set = new Set<string>(monthsLockedBy(currentMonth))
  for (const r of plan?.rows || []) {
    if (r.monthKey > currentMonth) set.add(r.monthKey)
  }
  return [...set].sort()
}

/**
 * ERP satırlarını salt-okunur plan satırlarına çevirir. Ürün adı ve grup ERP
 * satırında eksik olabilir (mserp_itemname uygulamanın yazdığı satırlarda boş);
 * plandaki aynı ürünün satırlarından tamamlanır.
 */
export function erpRowsToPlanRows(rows: ErpForecastRow[], plan: Plan | null): PlanRow[] {
  const nameOf = new Map<string, string>()
  const segOf = new Map<string, string>()
  const seg2Of = new Map<string, string>()
  for (const r of plan?.rows || []) {
    if (r.name && !nameOf.has(r.pid)) nameOf.set(r.pid, r.name)
    if (r.seg && !segOf.has(r.pid)) segOf.set(r.pid, r.seg)
    if (r.seg2 && !seg2Of.has(r.pid)) seg2Of.set(r.pid, r.seg2)
  }
  const cariName = new Map<string, string>()
  for (const c of plan?.customers || []) if (c.name) cariName.set(String(c.id), c.name)
  for (const arr of Object.values(plan?.productCustomers || {})) {
    for (const c of arr || []) if (c.name && !cariName.has(String(c.id))) cariName.set(String(c.id), c.name)
  }

  const out: PlanRow[] = []
  for (const r of rows || []) {
    const monthKey = monthKeyOfDate(r.forecastDate)
    const pid = String(r.itemId || '').trim()
    if (!monthKey || !pid) continue
    const weekNo = weekNoOfDate(r.forecastDate)
    const qty = Number(r.qty) || 0
    const amount = Number(r.amount) || 0
    const accountNum = String(r.accountNum || '').trim()
    out.push({
      id: `erp:${r.id}`,
      monthKey,
      weekNo,
      period: `${monthLabel(monthKey)} · Hafta ${weekNo}`,
      pid,
      name: String(r.itemName || '').trim() || nameOf.get(pid) || '',
      seg2: seg2Of.get(pid) || '',
      seg: String(r.description || '').trim() || segOf.get(pid) || '',
      costGroup: '',
      // ERP yalnızca marjlı tutarı saklıyor; marj yüzdesi ve marj öncesi tutar
      // kilitli satırda bilinmez.
      marginPct: null,
      cariId: accountNum,
      cariName: cariName.get(accountNum) || '',
      qty,
      unitPrice: qty > 0 && amount > 0 ? +(amount / qty).toFixed(4) : null,
      amount: amount > 0 ? String(+amount.toFixed(2)) : '',
      // Aynı ürünün farklı carileri ayrı satır örneği olarak dursun
      lineId: `erp-${accountNum}`,
      locked: true,
      erpId: r.id,
    })
  }
  return out
}

export type LockSyncResult = {
  plan: Plan
  /** Satırlarda değişiklik var mı (yazmaya gerek var mı) */
  changed: boolean
  lockedMonths: string[]
  /** İçinde bulunulan/geçmiş aya ait olduğu için çıkarılan satır sayısı */
  pruned: number
  /** Kilitli ayda olduğu için ERP verisiyle değiştirilen tahmin satırı sayısı */
  replaced: number
  /** Kilitsiz aylarda ERP'deki eski tahminden listeye getirilen/güncellenen satır örneği sayısı */
  merged: number
  /** ERP'deki eski tahminin listeye getirildiği (kilitsiz) aylar */
  mergedMonths: string[]
}

// ────────────────────────────────────────────────────────────────────────────
// KİLİTSİZ AYLARDA ERP'DEKİ ESKİ TAHMİNLER (SOP Faz I madde 2)
// ────────────────────────────────────────────────────────────────────────────
// Kilitli aylar ERP verisiyle salt-okunur gösteriliyordu. Aynı okuma kilitsiz
// aylar için de yapılır: o ayda kullanıcının ERP'ye aktardığı tahmin varsa liste
// onu da gösterir; AI'ın önerisi yanında durur.
//
//   • "Aylık Miktar (ton)"  → ERP'ye giden, düzenlenebilir alan. ERP'de veri varsa
//                             ERP'deki (kullanıcının yaptığı) değer.
//   • "Aylık Miktar (AI)"   → AI'ın önerisi (PlanRow.aiQty), salt-okunur.
//   • ERP'de hiç tahmin olmayan ürün+ay → AI aynı değeri ikisine de yazar (zaten
//                             böyle üretiliyor, burada dokunulmaz).
//
// Eşleme anahtarı: ürün + ay + cari (ERP anahtarı da ürün + tarih + cari).
//   - ERP'de de AI'da da var     → ton = ERP, AI = AI önerisi.
//   - Yalnız ERP'de var          → satır ERP'den kurulur, AI sütunu boş.
//   - Yalnız AI'da var, ama o ürün+ayda ERP'de başka cari satırları var
//                                → ton = 0 (kullanıcı bu cariye tahmin yapmamış),
//                                  AI = önerisi; ton girilmezse ERP'ye gitmez.
//
// Yalnızca `plan.erpMergePending` olan (yeni Aktar'dan çıkmış) planlarda ve BİR
// KEZ yapılır: sonraki senkronlar kullanıcının liste üzerindeki düzenlemesini
// ezmesin. ERP yalnızca MARJLI tutarı saklıyor → marj öncesi/yüzde bilinmez,
// birim fiyat tutar/miktardan türetilir (kilitli satırlarla aynı).

const MERGE_NUM = (v: unknown) => Number(v) || 0

function mergeErpIntoRows(
  kept: PlanRow[],
  plan: Plan,
  erpRows: ErpForecastRow[],
  ours: Set<string>,
  skipMonths: Set<string>,
  currentMonth: string,
): { rows: PlanRow[]; merged: number; months: string[] } {
  type Cell = { qty: number; amount: number; id: string }
  // ay → ürün → cari → hafta → hücre
  const erp = new Map<string, Map<string, Map<string, Map<number, Cell>>>>()
  for (const r of erpRows || []) {
    if (!ours.has(String(r.traderId || ''))) continue
    const mk = monthKeyOfDate(r.forecastDate)
    const pid = String(r.itemId || '').trim()
    if (!mk || !pid || mk <= currentMonth || skipMonths.has(mk)) continue
    const qty = MERGE_NUM(r.qty)
    const amount = MERGE_NUM(r.amount)
    if (qty <= 0 && amount <= 0) continue
    const cari = String(r.accountNum || '').trim()
    const wk = weekNoOfDate(r.forecastDate)
    const byPid = erp.get(mk) || new Map<string, Map<string, Map<number, Cell>>>()
    const byCari = byPid.get(pid) || new Map<string, Map<number, Cell>>()
    const byWeek = byCari.get(cari) || new Map<number, Cell>()
    const cell = byWeek.get(wk) || { qty: 0, amount: 0, id: r.id }
    cell.qty += qty
    cell.amount += amount
    byWeek.set(wk, cell)
    byCari.set(cari, byWeek)
    byPid.set(pid, byCari)
    erp.set(mk, byPid)
  }
  if (erp.size === 0) return { rows: kept, merged: 0, months: [] }

  // Ad / grup / cari adı arama tabloları (ERP satırında eksik olabilir)
  const nameOf = new Map<string, string>()
  const segOf = new Map<string, string>()
  const seg2Of = new Map<string, string>()
  const cariName = new Map<string, string>()
  for (const r of plan.rows || []) {
    if (r.name && !nameOf.has(r.pid)) nameOf.set(r.pid, r.name)
    if (r.seg && !segOf.has(r.pid)) segOf.set(r.pid, r.seg)
    if (r.seg2 && !seg2Of.has(r.pid)) seg2Of.set(r.pid, r.seg2)
    if (r.cariId && r.cariName && !cariName.has(r.cariId)) cariName.set(r.cariId, r.cariName)
  }
  for (const c of plan.customers || []) if (c.name) cariName.set(String(c.id), c.name)
  for (const arr of Object.values(plan.productCustomers || {})) {
    for (const c of arr || []) if (c.name && !cariName.has(String(c.id))) cariName.set(String(c.id), c.name)
  }

  const cellToWeek = (c: Cell | undefined) => {
    const qty = c ? +c.qty.toFixed(3) : 0
    const amt = c && c.amount > 0 ? +c.amount.toFixed(2) : 0
    return {
      qty,
      amount: amt > 0 ? String(amt) : '',
      unitPrice: qty > 0 && amt > 0 ? +(amt / qty).toFixed(4) : null,
    }
  }

  // ERP satırındaki ad/açıklama (ürün planda yoksa) — ürün başına ilk dolu değer
  const erpNameOf = new Map<string, string>()
  const erpDescOf = new Map<string, string>()
  for (const r of erpRows || []) {
    const pid = String(r.itemId || '').trim()
    if (!pid) continue
    if (r.itemName && !erpNameOf.has(pid)) erpNameOf.set(pid, String(r.itemName).trim())
    if (r.description && !erpDescOf.has(pid)) erpDescOf.set(pid, String(r.description).trim())
  }

  // Düzenlenecek satırlar: yalnız tahminden gelen (elle eklenmemiş, kilitsiz) satırlar
  const patched = new Map<PlanRow, PlanRow>()
  const created: PlanRow[] = []
  let merged = 0
  const mergedMonths = new Set<string>()

  for (const [mk, byPid] of erp) {
    for (const [pid, byCari] of byPid) {
      // Bu ürün+ayın AI satır örnekleri (lineKey → hafta satırları)
      const aiLines = new Map<string, PlanRow[]>()
      for (const r of kept) {
        if (r.monthKey !== mk || r.pid !== pid || r.manual || r.locked) continue
        const k = r.lineId || ''
        const arr = aiLines.get(k) || []
        arr.push(r)
        aiLines.set(k, arr)
      }
      const matchedLines = new Set<string>()

      for (const [cari, byWeek] of byCari) {
        const hit = [...aiLines.entries()].find(
          ([k, ws]) => !matchedLines.has(k) && String(ws[0].cariId || '').trim() === cari,
        )
        if (hit) {
          const [lineKey, weeks] = hit
          matchedLines.add(lineKey)
          const fallbackPrice = weeks.find((w) => w.unitPrice != null)?.unitPrice ?? null
          for (const w of weeks) {
            const v = cellToWeek(byWeek.get(w.weekNo))
            const c = byWeek.get(w.weekNo)
            const next: PlanRow = {
              ...w,
              qty: v.qty,
              baseAmount: v.amount,
              amount: v.amount,
              marginPct: null,
              unitPrice: v.unitPrice ?? fallbackPrice,
              fromErp: true,
              ...(c ? { erpId: c.id } : {}),
            }
            patched.set(w, next)
          }
          merged++
          mergedMonths.add(mk)
        } else {
          // Yalnız ERP'de var → ERP'den kurulan, düzenlenebilir satır örneği
          const lineId = `erp-${cari || 'x'}`
          for (let w = 1; w <= 4; w++) {
            const v = cellToWeek(byWeek.get(w))
            const c = byWeek.get(w)
            created.push({
              id: `erpm:${pid}__${mk}__${lineId}__W${w}`,
              monthKey: mk,
              weekNo: w,
              period: `${monthLabel(mk)} · Hafta ${w}`,
              pid,
              name: nameOf.get(pid) || erpNameOf.get(pid) || '',
              seg2: seg2Of.get(pid) || '',
              seg: segOf.get(pid) || erpDescOf.get(pid) || '',
              costGroup: '',
              marginPct: null,
              cariId: cari,
              cariName: cariName.get(cari) || '',
              qty: v.qty,
              unitPrice: v.unitPrice,
              baseAmount: v.amount,
              amount: v.amount,
              lineId,
              fromErp: true,
              ...(c ? { erpId: c.id } : {}),
            })
          }
          merged++
          mergedMonths.add(mk)
        }
      }

      // ERP'de bu ürün+ay için kullanıcı verisi var; AI'ın önerdiği ama kullanıcının
      // tahmin yapmadığı cariler → ton 0 (AI sütununda öneri görünür)
      for (const [lineKey, weeks] of aiLines) {
        if (matchedLines.has(lineKey)) continue
        for (const w of weeks) patched.set(w, { ...w, qty: 0, baseAmount: '', amount: '' })
      }
    }
  }

  const rows = [...kept.map((r) => patched.get(r) ?? r), ...created]
  return { rows, merged, months: [...mergedMonths].sort() }
}

/**
 * Planı ERP kilit durumuyla eşitler:
 *  - içinde bulunulan ve geçmiş aylar çıkarılır (tahmin edilemezler),
 *  - kilitli ayların tahmin satırları ERP verisiyle değiştirilir,
 *  - önceki senkrondan kalan kilitli satırlar taze ERP verisiyle yeniden kurulur
 *    (admin ERP'de güncellemiş olabilir).
 */
export function applyLockSync(
  plan: Plan,
  input: {
    currentMonth: string
    locked: Map<string, ErpForecastRow[]>
    /**
     * ERP satırları (kilit kontrolünde okunanlar) — verilirse ve plan
     * `erpMergePending` ise kilitsiz aylardaki eski tahminler listeye getirilir.
     */
    erpRows?: ErpForecastRow[]
  },
): LockSyncResult {
  const { currentMonth } = input
  const lockedMonths = [...input.locked.keys()].filter((m) => m > currentMonth).sort()
  const lockedSet = new Set(lockedMonths)

  const kept: PlanRow[] = []
  let pruned = 0
  let replaced = 0
  for (const r of plan.rows || []) {
    if (r.locked) continue
    if (r.monthKey <= currentMonth) { pruned++; continue }
    if (lockedSet.has(r.monthKey)) { replaced++; continue }
    kept.push(r)
  }
  const lockedRows = lockedMonths.flatMap((mk) => erpRowsToPlanRows(input.locked.get(mk) || [], plan))

  // Kilitsiz aylardaki ERP tahminleri (SOP Faz I madde 2) — yalnızca bir kez
  let keptRows = kept
  let merged = 0
  let mergedMonths: string[] = []
  const mergeNow = !!plan.erpMergePending && Array.isArray(input.erpRows)
  if (mergeNow) {
    const ours = new Set((plan.trader?.codes || []).filter(Boolean).map(String))
    const res = mergeErpIntoRows(kept, plan, input.erpRows!, ours, lockedSet, currentMonth)
    keptRows = res.rows
    merged = res.merged
    mergedMonths = res.months
  }
  const rows = [...keptRows, ...lockedRows]

  const sig = (rs: PlanRow[]) => rs
    .map((r) => `${r.id}|${r.qty}|${r.aiQty ?? ''}|${r.amount}|${r.cariId}|${r.locked ? 1 : 0}`)
    .sort()
    .join('\n')
  const changed = mergeNow || sig(rows) !== sig(plan.rows || [])

  return {
    plan: {
      ...plan,
      rows,
      lockSync: { at: Date.now(), currentMonth, lockedMonths },
      ...(mergeNow ? { erpMergePending: false } : {}),
    },
    changed,
    lockedMonths,
    pruned,
    replaced,
    merged,
    mergedMonths,
  }
}

// ────────────────────────────────────────────────────────────────────────────
// ANA TRADER
// ────────────────────────────────────────────────────────────────────────────
export type MainTraderSource = 'scope' | 'filter' | 'master' | 'self' | 'none'

export const MAIN_TRADER_SOURCE_LABEL: Record<MainTraderSource, string> = {
  scope: 'ana trader kapsamında hesaplandı',
  filter: 'filtrede seçilen',
  master: 'trader master',
  self: 'trader\'ın kendi kodu',
  none: '',
}

/**
 * ERP'deki Ana Trader alanı:
 *  1. Plan ana trader kapsamındaysa (yalnız ana trader seçildi) → o ana trader.
 *  2. Filtrede ana trader seçildiyse → master'daki karşılığı seçilenler
 *     arasındaysa o, değilse ilk seçilen. Kullanıcının açık seçimi esas.
 *  3. Trader master'daki ana trader.
 *  4. Trader'ın kendi kodu (ana trader'ı kendisi olan trader'lar için doğru).
 */
export function resolveMainTrader(
  trader: Plan['trader'] | null | undefined,
  masterMain: Map<string, string> | null | undefined,
): { id: string; source: MainTraderSource } {
  const codes = (trader?.codes || []).filter(Boolean).map(String)
  const own = codes[0] || ''
  if (trader?.scope === 'ana' && own) return { id: own, source: 'scope' }
  const selected = (trader?.mainCodes || []).filter(Boolean).map(String)
  const fromMaster = own ? String(masterMain?.get(own) || '').trim() : ''
  if (selected.length > 0) {
    if (fromMaster && selected.includes(fromMaster)) return { id: fromMaster, source: 'filter' }
    return { id: selected[0], source: 'filter' }
  }
  if (fromMaster) return { id: fromMaster, source: 'master' }
  if (own) return { id: own, source: 'self' }
  return { id: '', source: 'none' }
}
