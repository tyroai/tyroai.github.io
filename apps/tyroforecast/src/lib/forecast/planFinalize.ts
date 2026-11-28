// ════════════════════════════════════════════════════════════════════════════
// Kesinleştirme — Tahmin Listesi satırlarını ERP export tablosuna yazar
// ────────────────────────────────────────────────────────────────────────────
// Trader listeyi onayladığında haftalık plan satırları
// TRYAISalesForecastExportTable'a aktarılır. Aynı dönem tekrar kesinleştirilirse
// ERP'deki satırlar ÜZERİNE YAZILIR (silinip yeniden oluşturulmaz — kayıt
// kimlikleri ve ERP tarafındaki onay bilgisi korunur).
//
// ⚠️ ERP'nin doğal anahtarı: forecastDate | itemId | accountNum
//    Anahtarda TRADER, HAFTA NUMARASI, ROTA ve MARJ TİPİ YOK. Bunun iki sonucu
//    var ve ikisi de burada ele alınıyor:
//
//    1) Plandaki birden fazla satır aynı anahtara düşebilir (trader aynı ürünü
//       aynı cariye aynı hafta için iki satır olarak girmişse). Bunlar ERP'ye
//       gitmeden ÖNCE toplanır — yoksa ikinci POST 400 "record already exists"
//       alır ve miktarın bir kısmı sessizce kaybolurdu.
//
//    2) Başka bir trader aynı anahtarı kullanmış olabilir. O satır EZİLMEZ;
//       çakışma olarak raporlanır. Kesinleştirme başkasının tahminini sessizce
//       değiştirmemeli.
//
// Rota (maliyet grubu), marj tipi, birim fiyat ve hafta numarası ERP şemasında
// karşılığı olmayan alanlar — tutarın İÇİNDE yaşıyorlar ama ayrı saklanmıyorlar.
//
// KİLİTLEME (revizyon madde 6) — kurallar planRules.ts'te:
//   • Kilitli ay   → hiçbir satır oluşturulmaz, güncellenmez, silinmez.
//   • Bu aktarımla kilitlenecek ay (içinde bulunulan ayı takip eden 3 ay) →
//     trader'ın o aydaki eski satırları SİLİNİP yeniden oluşturulur. Kilidin
//     kanıtı satırın oluşturulma tarihi; PATCH onu değiştirmez.
//   • Daha sonraki aylar → eski davranış (oluştur / güncelle / plandan çıkanı sil).
// ════════════════════════════════════════════════════════════════════════════

import {
  fetchForecastExportRows,
  createForecastExportRow,
  updateForecastExportRow,
  deleteForecastExportRow,
  exportRowKey,
  FCE_FALLBACK_COMPANY,
} from './dataverseService.js'
import { WEEKS_PER_MONTH, monthLabel, currentMonthKey } from './weeklyPlan.js'
import type { Plan, PlanRow } from './weeklyPlan.js'
import {
  daysOfMonth, lockedMonthsOf, monthKeyOfDate, monthsLockedBy,
} from './planRules'
import type { ErpForecastRow } from './planRules'

/** ERP'ye gidecek tek satır — plandaki bir veya birkaç haftalık satırın toplamı */
export type FinalizeTarget = {
  /** forecastDate | itemId | accountNum — ERP'nin primaryfield'ıyla aynı biçim */
  key: string
  forecastDate: string      // 'YYYY-MM-DD'
  transDate: string         // ISO — ERP'nin Tarih alanı
  itemId: string
  description: string       // Üst ürün seviyesi (kategori L3)
  accountNum: string
  qty: number
  amount: number
  mainTraderId: string
  traderId: string
  owner: string
  company: string
  // ── Önizleme/teşhis için (ERP'ye gitmez)
  monthKey: string
  weekNo: number
  productName: string
  /** Bu anahtarda kaç plan satırı toplandı (1 → birleştirme olmadı) */
  mergedFrom: number
}

export type FinalizePreview = {
  targets: FinalizeTarget[]
  /** Kesinleştirilecek ay etiketleri, sırayla */
  monthLabels: string[]
  /** Kesinleştirilecek aylar ('YYYY-MM') — ERP'den bu ayların tüm günleri okunur */
  months: string[]
  /** Kesinleştirmenin etki alanı: plandaki ayların tüm hafta tarihleri */
  forecastDates: string[]
  /** ERP'de KİLİTLİ olduğu için dokunulmayacak aylar */
  lockedMonths: string[]
  /** Bu aktarımla kilitlenecek aylar (içinde bulunulan ayı takip eden 3 ay) */
  lockNowMonths: string[]
  /** Kilitli aya ait olduğu için gönderilmeyen plan satırı sayısı */
  skippedLocked: number
  /** İçinde bulunulan veya geçmiş aya ait olduğu için gönderilmeyen satır sayısı */
  skippedPast: number
  productCount: number
  totalQty: number
  totalAmount: number
  /** Aynı anahtara düştüğü için birleştirilen FAZLADAN plan satırı sayısı */
  mergedRows: number
  /** Cari hesabı boş bırakılmış satır sayısı — ERP'ye hesap numarasız gider */
  withoutCari: number
  /** Miktarı veya tutarı boş olduğu için ERP'ye GÖNDERİLMEYEN plan satırı sayısı */
  skippedEmpty: number
  /** Atlanan satırların ürünleri — onay modalinde ilk birkaçını göstermek için */
  skippedProducts: string[]
}

export type FinalizeConflict = {
  key: string
  itemId: string
  accountNum: string
  forecastDate: string
  /** Satırı elinde tutan diğer trader */
  otherTraderId: string
  otherOwner: string
}

export type FinalizeResult = {
  created: number
  updated: number
  deleted: number
  conflicts: FinalizeConflict[]
  errors: Array<{ key: string; message: string }>
  /** Kilitli aylar — dokunulmadı */
  lockedMonths: string[]
  /** Bu aktarımla kilitlenen aylar (en az bir satır yazıldı) */
  newlyLockedMonths: string[]
  /** Onaydan sonra kilitlendiği anlaşıldığı için gönderilmeyen hedef sayısı */
  skippedLocked: number
}

/**
 * Haftanın takvim tarihi. Plan ayı 4 eşit haftaya bölüyor (WEEKS_PER_MONTH),
 * hafta n ayın (n-1)*7+1'inci gününde başlıyor → 1, 8, 15, 22.
 * ERP'nin anahtarı hafta numarası taşımadığı için haftaları AYIRAN tek şey bu
 * tarih; formül değişirse aynı ayın haftaları tek satıra çöker.
 */
export function weekDateOf(monthKey: string, weekNo: number): string {
  const [y, m] = String(monthKey).split('-')
  const w = Math.min(Math.max(Number(weekNo) || 1, 1), WEEKS_PER_MONTH)
  const day = (w - 1) * 7 + 1
  return `${y}-${m}-${String(day).padStart(2, '0')}`
}

/** MSAL kullanıcısından ERP'nin beklediği kısa ad — 'ad.soyad@firma' → 'ad.soyad' */
export function ownerNameOf(account: { username?: string; name?: string } | null | undefined): string {
  const u = String(account?.username || '').trim()
  if (u) return u.split('@')[0]
  return String(account?.name || '').trim()
}

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

/**
 * Plan satırlarını ERP satırlarına dönüştürür ve doğal anahtarda toplar.
 * ERP'ye tek bir istek atmaz — kesinleştirme modalinde özet göstermek için de
 * kullanılıyor.
 */
export function buildFinalizeTargets(
  plan: Plan,
  opts: {
    owner: string
    company: string
    mainTraderId?: string
    /** 'YYYY-MM' — verilmezse bugün. Bu ay ve öncesi gönderilmez. */
    currentMonth?: string
    /** ERP'de kilitli bulunan aylar — bu aylardan satır gönderilmez */
    lockedMonths?: Iterable<string>
  },
): FinalizePreview {
  const codes = (plan.trader?.codes || []).filter(Boolean).map(String)
  const traderId = codes[0] || ''
  // ⚠️ ANA TRADER trader'ın KENDİ kodu DEĞİL. ERP mserp_maintraderid'yi Trader
  // Definitions'a karşı doğruluyor; 247 trader'ın 166'sında ana trader farklı
  // (TRD-CKI → TRD-DNM gibi) ve kendi kodunu yazmak 400 veriyor. Doğru değer
  // filtrede seçilen ana trader'dan ya da trader master'dan geliyor
  // (planRules.resolveMainTrader). Bulunamazsa kendi koduna düşüyoruz — ana
  // trader'ı kendisi olan trader'larda (ör. TRD-TEG) bu doğru.
  const mainTraderId = String(opts.mainTraderId || '').trim() || traderId
  const currentMonth = opts.currentMonth || currentMonthKey()
  const lockedSet = new Set(opts.lockedMonths || [])
  const byKey = new Map<string, FinalizeTarget>()
  let mergedRows = 0
  let withoutCari = 0
  let skippedEmpty = 0
  let skippedLocked = 0
  let skippedPast = 0
  const skippedSet = new Set<string>()
  const lockedInPlan = new Set<string>()

  for (const r of (plan.rows || []) as PlanRow[]) {
    const itemId = String(r.pid || '').trim()
    if (!itemId) continue
    // Kilitli ay: ERP'deki veri nihai, uygulama yazmaz. Kilitli satırlar zaten
    // ERP'den okunmuş kopyalar; ERP'de kilitli bulunan ayın tahmin satırları da
    // (sayfa senkronu henüz çalışmadıysa) gönderilmez.
    if (r.locked || lockedSet.has(r.monthKey)) {
      skippedLocked++
      lockedInPlan.add(r.monthKey)
      continue
    }
    // İçinde bulunulan ay ve geçmiş aylar tahmin edilmez (eski bir listede
    // kalmış olabilirler — ay döndükten sonra açılan plan gibi).
    if (r.monthKey <= currentMonth) {
      skippedPast++
      continue
    }
    const qty = num(r.qty)
    const amount = num(r.amount)
    // Miktarı veya tutarı boş satır ERP'ye GİTMEZ. Tutar, fiyat listesinde o
    // ürün+ay+rota için kayıt olmadığında boş kalıyor; böyle bir satırı 0 tutarla
    // aktarmak ERP'de gerçek bir tahmin gibi görünür ve toplamları bozardı.
    // Sessiz atlama olmasın diye sayılıyor ve onay modalinde gösteriliyor.
    if (qty <= 0 || amount <= 0) {
      skippedEmpty++
      skippedSet.add(`${itemId}${r.name ? ` ${r.name}` : ''}`)
      continue
    }
    const accountNum = String(r.cariId || '').trim()
    if (!accountNum) withoutCari++
    const forecastDate = weekDateOf(r.monthKey, r.weekNo)
    const key = exportRowKey(forecastDate, itemId, accountNum)

    const prev = byKey.get(key)
    if (prev) {
      // Aynı anahtara düşen ikinci satır: ERP tek kayıt kabul ediyor → topla.
      prev.qty = +(prev.qty + qty).toFixed(3)
      prev.amount = +(prev.amount + amount).toFixed(2)
      prev.mergedFrom++
      mergedRows++
      continue
    }
    byKey.set(key, {
      key,
      forecastDate,
      transDate: `${forecastDate}T00:00:00Z`,
      itemId,
      description: String(r.seg || '').trim(),
      accountNum,
      qty: +qty.toFixed(3),
      amount: +amount.toFixed(2),
      mainTraderId,
      traderId,
      owner: opts.owner,
      company: opts.company,
      monthKey: r.monthKey,
      weekNo: r.weekNo,
      productName: String(r.name || ''),
      mergedFrom: 1,
    })
  }

  const targets = [...byKey.values()].sort(
    (a, b) => a.forecastDate.localeCompare(b.forecastDate)
      || a.itemId.localeCompare(b.itemId, 'tr')
      || a.accountNum.localeCompare(b.accountNum, 'tr'),
  )
  const months = [...new Set(targets.map((t) => t.monthKey))].sort()

  // Kesinleştirmenin ETKİ ALANI: hedefi olan tarihler değil, plandaki ayların
  // TÜM haftaları. Aradaki fark silmede ortaya çıkıyor — trader bir ürünün tek
  // bir haftasını listeden sildiyse o hafta targets'ta yer almaz; kapsamı
  // targets'tan türetseydik o tarihi hiç sorgulamaz ve ERP'deki eski satır
  // sonsuza kadar kalırdı.
  const scopeDates: string[] = []
  for (const mk of months) {
    for (let w = 1; w <= WEEKS_PER_MONTH; w++) scopeDates.push(weekDateOf(mk, w))
  }

  const lockNow = new Set(monthsLockedBy(currentMonth))

  return {
    targets,
    monthLabels: months.map(monthLabel),
    months,
    forecastDates: scopeDates.sort(),
    lockedMonths: [...new Set([...lockedSet, ...lockedInPlan])]
      .filter((m) => m > currentMonth)
      .sort(),
    lockNowMonths: months.filter((m) => lockNow.has(m) && !lockedSet.has(m)),
    skippedLocked,
    skippedPast,
    productCount: new Set(targets.map((t) => t.itemId)).size,
    totalQty: +targets.reduce((s, t) => s + t.qty, 0).toFixed(2),
    totalAmount: +targets.reduce((s, t) => s + t.amount, 0).toFixed(2),
    mergedRows,
    withoutCari,
    skippedEmpty,
    skippedProducts: [...skippedSet].sort((a, b) => a.localeCompare(b, 'tr')),
  }
}

/** POST gövdesi — anahtar alanlar + ölçüler. primaryfield ERP'de hesaplanıyor. */
function createBodyOf(t: FinalizeTarget): Record<string, unknown> {
  const body: Record<string, unknown> = {
    // Yazmada mserp_dataareaid (create'e açık tek şirket alanı)
    mserp_dataareaid: t.company,
    mserp_forecastdate: t.forecastDate,
    mserp_transdate: t.transDate,
    mserp_itemid: t.itemId,
    mserp_accountnum: t.accountNum,
    mserp_qty: t.qty,
    mserp_amount: t.amount,
    mserp_maintraderid: t.mainTraderId,
    mserp_traderid: t.traderId,
    mserp_owner: t.owner,
  }
  if (t.description) body.mserp_description = t.description
  // mserp_approver GÖNDERİLMİYOR — ERP'deki onay akışının alanı.
  // mserp_itemname salt-okunur; ERP madde kodundan çözüyor.
  return body
}

/**
 * PATCH gövdesi — yalnızca DEĞİŞEBİLEN alanlar. Anahtar alanlar (forecastdate,
 * itemid, accountnum) gönderilmez: aynı satırı bulduğumuz için zaten eşitler ve
 * ERP'de anahtar değiştirmek satırı taşımak olurdu. Approver'a dokunulmaz.
 */
function updateBodyOf(t: FinalizeTarget): Record<string, unknown> {
  return {
    mserp_transdate: t.transDate,
    mserp_qty: t.qty,
    mserp_amount: t.amount,
    mserp_description: t.description,
    mserp_maintraderid: t.mainTraderId,
    mserp_traderid: t.traderId,
    mserp_owner: t.owner,
  }
}

/**
 * Kesinleştirilecek ayların ERP satırları — ayların TÜM günleri okunur (admin
 * hafta başı dışındaki bir tarihe de satır girmiş olabilir). Trader filtresi
 * YOK: başka trader'ın çakışan satırını da görmek gerekiyor.
 */
export async function fetchErpRowsForMonths(account: unknown, months: string[]): Promise<ErpForecastRow[]> {
  const dates = [...new Set(months)].flatMap(daysOfMonth)
  if (dates.length === 0) return []
  return (await fetchForecastExportRows(account, dates)) as ErpForecastRow[]
}

/**
 * Kesinleştirmeyi uygular: ekle / güncelle / plandan çıkarılanı sil.
 *
 * Silme kapsamı DAR tutuluyor: yalnızca kesinleştirilen aylarda, bizim trader
 * kodlarımıza ait ve artık planda olmayan satırlar silinir. Başka dönemler ve
 * başka trader'lar hiç etkilenmez. KİLİTLİ aylara hiç dokunulmaz.
 *
 * Kilit onaydan SONRA tekrar ERP'den okunur: onay penceresi açıkken başka bir
 * oturum kesinleştirmiş olabilir; o ay da atlanır.
 */
export async function finalizePlan(
  account: unknown,
  preview: FinalizePreview,
  opts: { traderCodes: string[]; onProgress?: (done: number, total: number) => void },
): Promise<FinalizeResult> {
  const ours = new Set((opts.traderCodes || []).filter(Boolean).map(String))
  const result: FinalizeResult = {
    created: 0, updated: 0, deleted: 0, conflicts: [], errors: [],
    lockedMonths: [...preview.lockedMonths], newlyLockedMonths: [], skippedLocked: 0,
  }
  if (preview.targets.length === 0) return result

  const fresh = await fetchErpRowsForMonths(account, preview.months)
  const monthOf = (r: ErpForecastRow) => monthKeyOfDate(r.forecastDate) || ''
  const lockedSet = new Set([
    ...preview.lockedMonths,
    ...lockedMonthsOf(fresh, [...ours]).keys(),
  ])
  result.lockedMonths = [...lockedSet].sort()

  const targets = preview.targets.filter((t) => !lockedSet.has(t.monthKey))
  result.skippedLocked = preview.targets.length - targets.length
  const lockNow = new Set(preview.lockNowMonths.filter((m) => !lockedSet.has(m)))

  const existing = fresh.filter((r) => !lockedSet.has(monthOf(r)))
  const byKey = new Map(existing.map((r) => [r.key, r]))

  // Bu aktarımla kilitlenecek aylarda BİZİM eski satırlarımız silinip yeniden
  // oluşturulur — kilidin kanıtı oluşturulma tarihi (planRules.isLockingRow).
  const recreate = existing.filter((r) => lockNow.has(monthOf(r)) && ours.has(r.traderId))
  const recreateIds = new Set(recreate.map((r) => r.id))
  const failedDelete = new Set<string>()

  // Diğer aylarda BİZE ait olup planda karşılığı kalmayanlar → silinecek
  const targetKeys = new Set(targets.map((t) => t.key))
  const stale = existing.filter(
    (r) => !lockNow.has(monthOf(r)) && !targetKeys.has(r.key) && ours.has(r.traderId),
  )

  const total = recreate.length + targets.length + stale.length
  let done = 0
  const tick = () => { done++; opts.onProgress?.(done, total) }

  // 1) Kilitlenecek ayların eski satırları — oluşturmadan ÖNCE silinmeli,
  //    yoksa aynı anahtarla POST 400 "record already exists" alır.
  for (const r of recreate) {
    try {
      await deleteForecastExportRow(account, r.id)
      result.deleted++
    } catch (e) {
      failedDelete.add(r.id)
      result.errors.push({ key: r.key, message: String((e as Error)?.message || e) })
    }
    tick()
  }

  const lockedWritten = new Set<string>()
  for (const t of targets) {
    const hit = byKey.get(t.key)
    const wasRecreated = !!hit && recreateIds.has(hit.id)
    try {
      if (wasRecreated && failedDelete.has(hit!.id)) {
        // Eski satır silinemedi → yeniden oluşturmak 400 alır; hatası yukarıda
        // raporlandı, burada sessizce ikinci bir hata üretmiyoruz.
      } else if (!hit || wasRecreated) {
        await createForecastExportRow(account, createBodyOf(t))
        result.created++
        if (lockNow.has(t.monthKey)) lockedWritten.add(t.monthKey)
      } else if (hit.traderId && !ours.has(hit.traderId)) {
        // Başka trader'ın satırı — ezmiyoruz, raporluyoruz
        result.conflicts.push({
          key: t.key,
          itemId: t.itemId,
          accountNum: t.accountNum,
          forecastDate: t.forecastDate,
          otherTraderId: hit.traderId,
          otherOwner: hit.owner || '',
        })
      } else {
        await updateForecastExportRow(account, hit.id, updateBodyOf(t))
        result.updated++
      }
    } catch (e) {
      result.errors.push({ key: t.key, message: String((e as Error)?.message || e) })
    }
    tick()
  }

  for (const r of stale) {
    try {
      await deleteForecastExportRow(account, r.id)
      result.deleted++
    } catch (e) {
      result.errors.push({ key: r.key, message: String((e as Error)?.message || e) })
    }
    tick()
  }

  result.newlyLockedMonths = [...lockedWritten].sort()
  return result
}

export { FCE_FALLBACK_COMPANY }
