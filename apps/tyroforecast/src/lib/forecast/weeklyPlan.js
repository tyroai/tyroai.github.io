// ════════════════════════════════════════════════════════════════════════════
// weeklyPlan — Tahmin Listesi (haftalık ürün tahmin planı) veri katmanı
// ────────────────────────────────────────────────────────────────────────────
// Satış Tahmini sonucundan (o anki filtre + seçili model) ürün bazlı aylık
// forecast'ı alır, her ayı 4 eşit haftaya böler ve düzenlenebilir satırlar üretir.
// localStorage'da tutulur (tyroforecast_plan_v1). Miktar/Tutar edit, satır sil.
// ════════════════════════════════════════════════════════════════════════════

import { MONTHS_TR_FULL } from './format.js'

// Plan şeması sürümü. v4: satırlara seg2 (kategori L2) eklendi — Tahmin Listesi
// ay → L2 → L3 → ürün şeklinde kırıyor. Daha eski planlarda seg2 yok; o satırlar
// "Grup tanımsız" altında toplanır ve kullanıcı yeniden Aktar yapınca düzelir.
// v7 (SOP Faz I): bir ürün+ay carilere paya göre bölünmüş BİRDEN ÇOK satır olarak
// üretilir; satırlar AI'ın önerdiği miktarı (aiQty — salt-okunur) ayrıca taşır ve
// plan ERP'deki eski tahminlerle birleştirilmeyi bekler (erpMergePending).
export const PLAN_VERSION = 7

// Plan satırının varsayılan teslim rotası. Fiyat, SEÇİLEN rotanın kalemlerinden
// hesaplanıyor; trader satırda değiştirebiliyor. Ürünün o ayında bu rota
// tanımlı değilse mevcut rotalardan ilki (alfabetik) kullanılır.
export const DEFAULT_COST_GROUP = 'DAP Mersin'

export const PLAN_KEY = 'tyroforecast_plan_v1'
export const WEEKS_PER_MONTH = 4

// ────────────────────────────────────────────────────────────────────────────
// Aylık değeri 4 haftaya EŞİT bölme — tek formül
// ────────────────────────────────────────────────────────────────────────────
// Önceden her üretici kendi `+(ay / 4).toFixed(2)` hesabını yapıyordu ve ay
// toplamı kayıyordu (1,3 ton → 4 × 0,33 = 1,32). Bölme tamsayı birimlerde
// (miktar: 1/1000 ton, tutar: kuruş) yapılır, artan birimler ilk haftalara
// dağıtılır → haftaların toplamı girilen aylık değere BİREBİR eşit.
function splitInUnits(total, decimals, parts = WEEKS_PER_MONTH) {
  const n = Math.max(1, Math.floor(parts) || 1)
  const scale = 10 ** decimals
  const units = Math.round(Math.max(0, Number(total) || 0) * scale)
  const base = Math.floor(units / n)
  const rest = units - base * n
  const out = []
  for (let w = 0; w < n; w++) out.push((base + (w < rest ? 1 : 0)) / scale)
  return out
}

/** Aylık miktarı (ton) 4 haftaya böler — 3 ondalık, toplam aylık değere eşit */
export function splitMonthQty(monthQty) {
  return splitInUnits(monthQty, 3)
}

/**
 * Aylık tutarı haftalara böler — 2 ondalık, toplam aylık değere eşit.
 * parts: hafta sayısı (varsayılan 4; trader bir haftayı sildiyse kalan haftalar).
 */
export function splitMonthAmount(monthAmount, parts = WEEKS_PER_MONTH) {
  return splitInUnits(monthAmount, 2, parts)
}

/**
 * Bir toplamı (ton, 3 ondalık) paylara göre böler — SOP Faz I madde 5.
 * Parçaların toplamı girilen toplama BİREBİR eşittir: her parça 1/1000 ton
 * birimine yuvarlanır, yuvarlama farkı EN BÜYÜK paya sahip kaleme eklenir
 * (eşitlikte ilk sıradaki). Paylar toplamı 0 ise tüm miktar ilk kaleme gider.
 * @param {number} total   dağıtılacak miktar (ton)
 * @param {number[]} weights  pay ağırlıkları (ör. carilerin geçmiş satış payı %)
 * @returns {number[]} weights ile aynı uzunlukta miktarlar (ton)
 */
export function distributeByShare(total, weights) {
  const w = (weights || []).map((x) => Math.max(0, Number(x) || 0))
  if (w.length === 0) return []
  const units = Math.round(Math.max(0, Number(total) || 0) * 1000)
  const sum = w.reduce((s, x) => s + x, 0)
  if (sum <= 0) return w.map((_, i) => (i === 0 ? units : 0) / 1000)
  const parts = w.map((x) => Math.round((units * x) / sum))
  const diff = units - parts.reduce((s, x) => s + x, 0)
  if (diff !== 0) {
    let big = 0
    for (let i = 1; i < w.length; i++) if (w[i] > w[big]) big = i
    parts[big] += diff
  }
  return parts.map((u) => u / 1000)
}

// Haftalık MARJ ÖNCESİ tutar = haftalık miktar × birim maliyet. Fiyat yoksa boş
// (elle girilir).
function weekAmountOf(qty, unitPrice) {
  return unitPrice != null && isFinite(unitPrice)
    ? String(+((Number(qty) || 0) * unitPrice).toFixed(2))
    : ''
}

// ────────────────────────────────────────────────────────────────────────────
// MARJ (revizyon madde 4) — satır bazında YÜZDE
// ────────────────────────────────────────────────────────────────────────────
// Satır iki tutar taşır:
//   baseAmount — marj öncesi tutar (miktar × birim maliyet ya da elle girilen)
//   amount     — marjlı tutar = baseAmount × (1 + marginPct / 100)
// ERP'ye, toplamlara ve dışa aktarıma `amount` (marjlı) gider. Eski planlarda
// baseAmount yok; oradaki amount marjsızdır, marj öncesi kabul edilir.
// ────────────────────────────────────────────────────────────────────────────

/** Satırın marj öncesi tutarı (string) — eski planlarda amount */
export function baseAmountOf(row) {
  return row && row.baseAmount != null ? row.baseAmount : (row?.amount ?? '')
}

/** Marj öncesi tutara marj yüzdesini uygular. Marj öncesi boşsa boş döner. */
export function withMargin(base, marginPct) {
  if (base === '' || base == null) return ''
  const b = parseFloat(base)
  if (!isFinite(b)) return ''
  const m = Number(marginPct) || 0
  return String(+(b * (1 + m / 100)).toFixed(2))
}

// 'YYYY-MM' + n ay
function addMonths(key, n) {
  const [yStr, mStr] = String(key).split('-')
  let y = parseInt(yStr, 10)
  let m = parseInt(mStr, 10) - 1 + n
  while (m >= 12) { y++; m -= 12 }
  while (m < 0) { y--; m += 12 }
  return `${y}-${String(m + 1).padStart(2, '0')}`
}

export function monthLabel(key) {
  const [yStr, mStr] = String(key).split('-')
  const mi = parseInt(mStr, 10) - 1
  return `${MONTHS_TR_FULL[mi] || mStr} ${yStr}`
}

// İçinde bulunulan ay ('YYYY-MM'). Plan yalnızca bu aydan SONRAKİ ayları içerir:
// içinde bulunulan ay (ve verisi geride kalmış ürünlerde geçmiş aylar) planlanamaz.
export function currentMonthKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

// ────────────────────────────────────────────────────────────────────────────
// Forecast result → haftalık plan satırları
// ────────────────────────────────────────────────────────────────────────────
// ────────────────────────────────────────────────────────────────────────────
// Fiyat index'i — Dataverse fiyat satırlarından (fetchForecastCostPrices) ürün +
// dönem bazlı TOPLAM BİRİM MALİYETİ çıkarır. Aktar sırasında satırların marj
// öncesi tutarı bu birim fiyat ile miktarın çarpımından hesaplanır.
//   get(itemId, monthKey, costGroup) → o ürünün, monthKey'i ('YYYY-MM') kapsayan
//   döneminde AKTİF maliyet kalemlerinin toplamı (ör. Satınalma + Depolama +
//   Ara Taşıma), yoksa null.
//
// MARJ FİYATA GİRMEZ (revizyon madde 4): marj artık Tahmin Listesi'nde satır
// bazında YÜZDE olarak giriliyor. ERP'de eskiden girilmiş marj kalemleri
// ('Marj', 'Marj - Yurt İçi', 'Marj - Yurt Dışı') hâlâ durabilir; bunlar
// atlanır, yoksa marj iki kez uygulanırdı.
// ────────────────────────────────────────────────────────────────────────────
// Maliyet grubu 'General' → ORTAK kova (rota değil). pricingDataverse.ts'teki
// COMMON_COST_GROUP ile AYNI olmalı; burada tekrar tanımlı çünkü weeklyPlan
// plain JS ve o modül TS.
const COMMON_GROUP_LC = 'general'

// Eski marj maliyet kalemleri — dataverseService'teki isMarginCostType ile AYNI
// küme; burada tekrar tanımlı çünkü o modül import.meta.env'e bağlı ve
// weeklyPlan plain JS olarak test edilebilir kalmalı.
const LEGACY_MARGIN_TYPES = new Set(['Marj - Yurt İçi', 'Marj - Yurt Dışı', 'Marj'])
const isMarginType = (t) => LEGACY_MARGIN_TYPES.has(String(t || '').trim())

export function buildPriceAmountIndex(data) {
  const lines = (data && data.lines) || []
  // (itemId||startYm||endYm) → dönem kovası
  //   common  : 'General' grubundaki kalemler (Satınalma) — her rotaya
  //   flat    : grubu tanımsız kalemler — her rotaya
  //   routes  : rota → kendi kalemlerinin toplamı
  const periodMap = new Map()
  for (const l of lines) {
    if (!l || !l.active) continue                       // sadece aktif kalemler
    if (isMarginType(l.costType)) continue              // marj fiyata girmez (madde 4)
    const itemId = String(l.itemId || '').trim()
    const startYm = String(l.startDate || '').slice(0, 7)
    if (!itemId || !startYm) continue
    const endYm = String(l.endDate || '').slice(0, 7) || startYm
    const key = `${itemId}||${startYm}||${endYm}`
    const cur = periodMap.get(key)
      || { itemId, startYm, endYm, common: 0, flat: 0, routes: new Map() }
    const amt = Number(l.amount) || 0
    const grp = String(l.costGroup || '').trim()
    if (!grp) {
      cur.flat += amt
    } else if (grp.toLocaleLowerCase('tr-TR') === COMMON_GROUP_LC) {
      cur.common += amt
    } else {
      cur.routes.set(grp, (cur.routes.get(grp) || 0) + amt)
    }
    periodMap.set(key, cur)
  }

  const byItem = new Map()
  for (const p of periodMap.values()) {
    const arr = byItem.get(p.itemId) || []
    arr.push(p)
    byItem.set(p.itemId, arr)
  }

  // Bir ayı kapsayan TÜM dönemler toplanır. Önceki sürüm .find() ile yalnızca
  // İLK eşleşeni alıyordu; kalemler farklı geçerlilik pencerelerinde
  // tanımlanabildiği için bu sessiz veri kaybıydı (ölçüldü: ürün 323105 /
  // Eylül 2026'da 21,78'lik gümrük+müşavir penceresi tamamen düşüyordu).
  // Dönemler alternatif değil, farklı vadelere yazılmış ayrı kalemler.
  // (Rota alternatifi dönem İÇİNDE çözülüyor — aşağıya bakın.)
  // AYNI kalem + rota + ay için çakışan kayıtlar burada toplanmaz: data.lines
  // fetchForecastCostPrices'ten süzülmüş gelir (costLines.js — en yeni kayıt).
  const hitsOf = (itemId, monthKey) => {
    const arr = byItem.get(String(itemId))
    if (!arr) return []
    return arr.filter((p) => p.startYm <= monthKey && monthKey <= p.endYm)
  }

  // Dönemin rota maliyeti: seçilen rota; verilmemişse/o dönemde yoksa en ucuz rota.
  const routeOwn = (p, route) => {
    if (p.routes.size === 0) return 0
    if (route != null && p.routes.has(route)) return p.routes.get(route)
    return Math.min(...p.routes.values())
  }

  return {
    /**
     * Ürün+ay için ton başına birim maliyet (marj HARİÇ).
     * @param {string} itemId
     * @param {string} monthKey 'YYYY-MM'
     * @param {string} [costGroup]  Teslim rotası; yoksa en uygun rota.
     */
    get(itemId, monthKey, costGroup) {
      const hits = hitsOf(itemId, monthKey)
      if (hits.length === 0) return null
      const route = costGroup ? String(costGroup).trim() : null
      return hits.reduce((s, p) => s + routeOwn(p, route) + p.common + p.flat, 0)
    },

    /** O ürün+ayda tanımlı teslim rotaları (alfabetik). Yoksa boş dizi. */
    routesOf(itemId, monthKey) {
      const names = new Set()
      for (const p of hitsOf(itemId, monthKey)) {
        for (const r of p.routes.keys()) names.add(r)
      }
      return [...names].sort((a, b) => a.localeCompare(b, 'tr'))
    },
  }
}

/**
 * Ürün+ay tahminini (ton) carilere paya göre böler — SOP Faz I madde 5.
 * cands: ürünün geçmiş cari adayları [{ id, name, pct, qty }] (payı büyükten küçüğe).
 * Pay ağırlığı mevcut "cari payı %" (pct); yoksa geçmiş miktar (qty). Ağırlıklar
 * ADAYLAR ARASINDA yeniden normalize edilir (aday sayısı sınırlı olduğundan %
 * toplamı 100 olmayabilir) → toplam aylık tahmine birebir eşit çıkar.
 * Miktarı 0'a yuvarlanan cari satırı açılmaz. Hiç aday yoksa veya tahmin 0 ise tek
 * satır: en büyük paylı cari (yoksa boş) — eski davranış.
 * @returns {Array<{cariId:string,cariName:string,qty:number}>} en büyük paydan küçüğe
 */
export function splitMonthAcrossCaris(monthTon, cands) {
  const list = Array.isArray(cands) ? cands.filter((c) => c && c.id != null && String(c.id) !== '') : []
  const top = list[0] || null
  const single = [{
    cariId: top ? String(top.id) : '',
    cariName: top ? (top.name || '') : '',
    qty: Math.round(Math.max(0, Number(monthTon) || 0) * 1000) / 1000,
  }]
  if (list.length <= 1) return single
  const weights = list.map((c) => {
    const pct = Number(c.pct)
    return pct > 0 ? pct : Math.max(0, Number(c.qty) || 0)
  })
  if (!(weights.reduce((s, x) => s + x, 0) > 0)) return single
  const qtys = distributeByShare(monthTon, weights)
  const out = []
  list.forEach((c, i) => {
    if (qtys[i] > 0) out.push({ cariId: String(c.id), cariName: c.name || '', qty: qtys[i] })
  })
  return out.length > 0 ? out : single
}

/**
 * Ürün+ay tahminini BÜTÇEYE göre carilere dağıtır — SOP Faz I madde 4/5.
 *
 *   • Bütçesi girilmiş pazar (İç Piyasa / İhracat): o pazarın bütçesi kadar
 *     tahmin yapılır ve YALNIZCA o pazarın carilerine (İç Piyasa → yurt içi,
 *     İhracat → yurt dışı) geçmiş satış payına göre bölünür. Pazarda geçmiş
 *     cari yoksa bütçe carisi boş tek satıra yazılır (toplam bütçeye eşit kalsın).
 *   • Bütçesi girilmemiş pazar ve pazarı bilinmeyen cariler: AI'ın kendi
 *     tahmini (monthTon) o carilerin geçmiş payı oranında kullanılır.
 *   • Hiçbir pazarda bütçe yoksa splitMonthAcrossCaris (eski davranış).
 * Her kova kendi içinde birebir korunur; yuvarlama farkı kovadaki en büyük
 * paylı cariye gider.
 *
 * @param {number} monthTon  AI'ın ürün+ay tahmini (ton)
 * @param {Array} cands      geçmiş cari adayları [{ id, name, pct, qty }]
 * @param {{ic:number|null, ihr:number|null}|null} cell  ürün+ay bütçesi
 * @param {(cariId:string)=>('ic'|'ihr'|null)} marketOf
 * @returns {Array<{cariId:string,cariName:string,qty:number,basis:'budget'|'model'}>}
 */
export function splitMonthWithBudget(monthTon, cands, cell, marketOf) {
  if (!cell || (cell.ic == null && cell.ihr == null)) {
    return splitMonthAcrossCaris(monthTon, cands).map((l) => ({ ...l, basis: 'model' }))
  }
  const list = Array.isArray(cands) ? cands.filter((c) => c && c.id != null && String(c.id) !== '') : []
  const weightOf = (c) => {
    const pct = Number(c.pct)
    return pct > 0 ? pct : Math.max(0, Number(c.qty) || 0)
  }
  const buckets = { ic: [], ihr: [], other: [] }
  for (const c of list) {
    const m = (marketOf && marketOf(String(c.id))) || null
    buckets[m === 'ic' || m === 'ihr' ? m : 'other'].push(c)
  }
  const totalW = list.reduce((s, c) => s + weightOf(c), 0)
  const shareOf = (arr) => (totalW > 0 ? arr.reduce((s, c) => s + weightOf(c), 0) / totalW : 0)

  const out = []
  const spread = (amount, arr, basis) => {
    const units = Math.round(Math.max(0, Number(amount) || 0) * 1000) / 1000
    if (arr.length === 0) {
      if (units > 0) out.push({ cariId: '', cariName: '', qty: units, basis })
      return
    }
    const qtys = distributeByShare(units, arr.map(weightOf))
    arr.forEach((c, i) => out.push({ cariId: String(c.id), cariName: c.name || '', qty: qtys[i], basis }))
  }
  for (const m of ['ic', 'ihr']) {
    if (cell[m] != null) spread(cell[m], buckets[m], 'budget')
    else if (buckets[m].length > 0) spread(monthTon * shareOf(buckets[m]), buckets[m], 'model')
  }
  if (buckets.other.length > 0) spread(monthTon * shareOf(buckets.other), buckets.other, 'model')

  // Carisi boş satırlar tek satırda toplanır (ürün + ay + cari tekrarı yasak)
  const merged = []
  let blank = null
  for (const l of out) {
    if (l.cariId) { merged.push(l); continue }
    if (!blank) { blank = { ...l }; merged.push(blank) } else {
      blank.qty = Math.round((blank.qty + l.qty) * 1000) / 1000
      if (l.basis === 'budget') blank.basis = 'budget'
    }
  }
  const nonZero = merged.filter((l) => l.qty > 0).sort((a, b) => b.qty - a.qty)
  if (nonZero.length > 0) return nonZero
  // Bütçe 0 girilmiş → tek satır, en büyük paylı cari, 0 ton
  const top = list[0] || null
  return [{ cariId: top ? String(top.id) : '', cariName: top ? (top.name || '') : '', qty: 0, basis: 'budget' }]
}

export function buildWeeklyPlan(result, opts = {}) {
  if (!result) return null
  const profile = result.profile || {}
  const items = result.itemForecasts || []
  // Fiyat index'i (opsiyonel) — verilmişse satırların Tutar alanı otomatik dolar
  const priceIndex = opts.priceIndex || null
  // Senaryo (simülasyon) aktifse aylık oran dizisi: adjusted[i]/baseline[i].
  // Her ürünün ay-i tahmini bu oranla ölçeklenir → simülasyon değerleri listeye akar.
  const scenarioRatios = Array.isArray(opts.scenarioRatios) ? opts.scenarioRatios : null
  // Bütçe Tahmini (SOP madde 4): ürün+ay bütçesi varsa AI o miktar kadar tahmin
  // yapar ve pazara göre carilere dağıtır. marketOf: cari → 'ic' | 'ihr' | null.
  const budgetIndex = opts.budgetIndex || null
  const marketOf = typeof opts.marketOf === 'function' ? opts.marketOf : () => null

  // pid → ürün grubu hiyerarşisi (profile.allProducts'tan)
  //   seg2 = kategori L2 (ör. "Yem Katkı Maddeleri") — Tahmin Listesi'nin üst kırılımı
  //   seg  = kategori L3 (ör. "Amino Asit")         — L2'nin altındaki kırılım
  const segMap = new Map()
  const seg2Map = new Map()
  for (const p of profile.allProducts || []) {
    if (p?.id == null) continue
    if (p.seg) segMap.set(String(p.id), p.seg)
    if (p.seg2) seg2Map.set(String(p.id), p.seg2)
  }

  // Cari seçim listesi: trader'ın tüm müşterileri (picker'da aranır)
  const customers = (profile.allDestinations || profile.topDestinations || profile.topAccounts || [])
    .map((d) => ({ id: String(d.id), name: d.name || null }))

  // Ürün bazlı cari adayları (geçmiş ürün × müşteri satışlarından, paya göre sıralı).
  // Varsayılan cari = ürünün geçmişte en çok satıldığı müşteri. Ürünün geçmiş cari
  // verisi yoksa alan BOŞ kalır — trader'ın tümüne aynı cariyi yazmaktan iyidir.
  const productAccounts = profile.productAccounts || {}

  // Trader-total son geçmiş ay anahtarı (fallback)
  const traderLastKey = (result.series?.keys || []).slice(-1)[0] || ''

  // Plan penceresi bu aydan sonra başlar — içinde bulunulan ay listelenmez.
  const nowKey = currentMonthKey()

  const rows = []
  // Planda geçen ürünlerin cari adayları (Tahmin Listesi picker'ında gösterilir)
  const productCustomers = {}
  for (const it of items) {
    const best = it.fit?.results?.find((r) => r.id === it.fit?.bestId)
    const pts = best?.forecast?.point || []
    if (pts.length === 0) continue
    const sf = it.scalingFactor || 1

    // Bu ürünün forecast ay anahtarları. Tahmin içinde bulunulan aydan SONRA
    // başlıyor (it.fcStartKey — salesForecast.forecastSkipMonths); eski
    // sonuçlarda kendi geçmişinin son ayı + 1.
    const itemLastKey = (it.keys || []).slice(-1)[0] || traderLastKey
    if (!itemLastKey && !it.fcStartKey) continue
    const firstKey = it.fcStartKey || addMonths(itemLastKey, 1)

    const seg = segMap.get(String(it.pid)) || null
    const seg2 = seg2Map.get(String(it.pid)) || null

    // Ürünün geçmiş cari adayları — ilki (en yüksek paylı) varsayılan cari olur
    const cands = productAccounts[String(it.pid)] || []
    if (cands.length > 0) {
      productCustomers[String(it.pid)] = cands.map((c) => ({
        id: String(c.id), name: c.name || null, pct: c.pct ?? null,
        // Geçmiş miktar (kg → ton). Seçicide yüzdenin yanında gösteriliyor —
        // %17'nin 5 ton mu 5.000 ton mu olduğu trader için ayrı bir bilgi.
        qty: c.qty != null && isFinite(Number(c.qty)) ? +(Number(c.qty) / 1000).toFixed(3) : null,
      }))
    }
    pts.forEach((rawPt, mi) => {
      const monthKey = addMonths(firstKey, mi)
      // Savunma: içinde bulunulan ay ve geçmiş aylar planlanmaz (eski bir
      // sonuçtan aktarılırsa düşebilir).
      if (monthKey <= nowKey) return
      const ratio = scenarioRatios && scenarioRatios[mi] != null ? scenarioRatios[mi] : 1
      const monthTon = (Number(rawPt) || 0) * sf * ratio / 1000  // kg → ton (ölçekli + senaryo)
      // Aylık tahmin carilere son 3 yıldaki satış payına göre BÖLÜNÜR (SOP Faz I
      // madde 5): aynı ürün+ay için her cari ayrı satır; satırların toplamı aylık
      // tahmine birebir eşit, yuvarlama farkı en büyük paylı cariye gider.
      // Cari verisi yoksa tek, carisi boş satır (trader doldurur).
      // Bütçesi girilmiş ürün+ayda dağıtım bütçeye göre (SOP madde 4/5).
      const budgetCell = budgetIndex ? budgetIndex.get(String(it.pid), monthKey) : null
      const lines = splitMonthWithBudget(monthTon, cands, budgetCell, marketOf)
      // Birim fiyat: bu ürünün monthKey'i kapsayan dönemindeki aktif kalemlerin toplamı
      // (ton başına). Tutar = miktar × birim fiyat → ay tutarı = Σ hafta tutarı.
      // Teslim rotası: varsayılan DAPDerince; o ürün+ayda tanımlı değilse
      // mevcut rotalardan ilki. Rota hiç yoksa boş kalır (fiyat rotasız hesap).
      const routes = priceIndex?.routesOf ? priceIndex.routesOf(String(it.pid), monthKey) : []
      const costGroup = routes.includes(DEFAULT_COST_GROUP)
        ? DEFAULT_COST_GROUP
        : (routes[0] || '')
      // Birim maliyet MARJ HARİÇ — marj yüzdesi listede satıra girilir (madde 4)
      const unitPrice = priceIndex
        ? priceIndex.get(String(it.pid), monthKey, costGroup)
        : null
      lines.forEach((line, li) => {
        const weekTons = splitMonthQty(line.qty)
        // İlk satır (en büyük paylı cari) ESKİ düzendeki varsayılan örnek — lineId'siz,
        // eski id biçimiyle; diğer cariler kendi lineId'leriyle ayrı satır örneği.
        const lineId = li === 0 ? undefined : `c-${line.cariId || li}`
        for (let w = 1; w <= WEEKS_PER_MONTH; w++) {
          const weekTon = weekTons[w - 1]
          const baseAmount = weekAmountOf(weekTon, unitPrice)
          rows.push({
            id: lineId
              ? `${it.pid}__${monthKey}__${lineId}__W${w}`
              : `${it.pid}__${monthKey}__W${w}`,
            monthKey,
            weekNo: w,
            period: `${monthLabel(monthKey)} · Hafta ${w}`,
            pid: String(it.pid),
            name: it.name || '',
            seg2: seg2 || '',      // kategori L2 — üst kırılım
            seg: seg || '',        // kategori L3 — L2'nin altındaki kırılım
            costGroup,             // teslim rotası — birim fiyat buradan geliyor
            marginPct: null,       // marj % — listede girilir (madde 4)
            cariId: line.cariId,   // geçmiş satış payına göre bölünen cari ('' → belirlenmedi)
            cariName: line.cariName,
            qty: weekTon,          // ton — ekranda aylık girilir, haftalara bölünür
            // AI'ın önerdiği miktar — "Aylık Miktar (AI)" sütunu, salt-okunur. Kullanıcı
            // qty'yi değiştirse de bu değişmez; ERP'ye YALNIZCA qty gider (SOP madde 2).
            aiQty: weekTon,
            // AI önerisinin dayanağı: Bütçe Tahmini ('budget') ya da model ('model')
            aiBasis: line.basis || 'model',
            unitPrice,            // ton başına birim maliyet (fiyat listesi, marj hariç) — yoksa null
            baseAmount,            // marj öncesi tutar = miktar × birim maliyet
            amount: baseAmount,    // marjlı tutar — marj girilene kadar marj öncesiyle aynı
            ...(lineId ? { lineId } : {}),
          })
        }
      })
    })
  }

  return {
    // v2: satırlarda unitPrice → tutar = miktar × birim fiyat
    // v3: cari ürün bazlı tahmin edilir (productCustomers) + boş bırakılabilir
    version: PLAN_VERSION,
    generatedAt: Date.now(),
    trader: {
      codes: result.displayCodes || [result.traderCode],
      names: (result.displayNames || []).filter(Boolean),
      scope: result.filterScope || 'trader',
      // Filtrede seçilen ANA TRADER(lar). Trader de seçiliyse tahmin alt
      // trader'ın verisiyle yapılır ama ERP'deki Ana Trader alanı bu seçimden
      // gelmeli — önceden bu bilgi burada kayboluyordu (revizyon madde 3).
      mainCodes: Array.isArray(result.anaTraderCodes)
        ? result.anaTraderCodes.filter(Boolean).map(String)
        : [],
    },
    modelLabel: opts.modelLabel || '—',
    scenarioLabel: opts.scenarioLabel || null,   // simülasyon aktifse etiket
    horizon: result.horizon || 12,
    baselineLabel: result.baselineLabel || 'Tüm geçmiş',
    customers,
    productCustomers,   // { pid: [{ id, name, pct }] } — ürünün geçmiş cari payları
    rows,
    // ERP'deki eski tahminlerle henüz birleştirilmedi: Tahmin Listesi ilk ERP
    // okumasında kilitsiz aylardaki ERP satırlarını getirip bu bayrağı kaldırır
    // (SOP madde 2). Elle başlatılan / eski planlarda yok → birleştirme yapılmaz.
    erpMergePending: true,
  }
}

// ────────────────────────────────────────────────────────────────────────────
// localStorage I/O
// ────────────────────────────────────────────────────────────────────────────
/**
 * Kayıtlı plandaki GRUP İÇİ carileri temizler.
 *
 * Plan localStorage'da duruyor ve readPlan sürüm kontrolü yapmıyor — tahmin
 * önbelleğini tazelemek elde duran listeyi DEĞİŞTİRMİYOR. Filtre eklenmeden önce
 * oluşturulmuş listelerde grup içi cari kalmış olabilir ve Kesinleştir onu
 * ERP'ye yazardı.
 *
 * Satır SİLİNMİYOR, yalnızca carisi boşaltılıyor: miktar ve tutar trader'ın
 * emeği, atılmamalı. Boş cari zaten destekleniyor; trader yerine gerçek
 * müşteriyi seçer.
 *
 * @returns {{ plan: object, cleared: number, names: string[] }} cleared=0 ise plan aynen döner
 */
export function stripInternalCustomers(plan, internalAccounts) {
  if (!plan || !internalAccounts || internalAccounts.size === 0) {
    return { plan, cleared: 0, names: [] }
  }
  const isInternal = (id) => !!id && internalAccounts.has(String(id).trim().toUpperCase())

  const names = new Set()
  let cleared = 0
  const rows = (plan.rows || []).map((r) => {
    if (!isInternal(r.cariId)) return r
    cleared++
    if (r.cariName) names.add(r.cariName)
    return { ...r, cariId: '', cariName: '' }
  })
  // Seçim listesi ve ürün bazlı adaylar da temizlenir — yoksa trader az önce
  // boşalttığımız cariyi picker'dan tekrar seçebilirdi.
  const customers = (plan.customers || []).filter((c) => !isInternal(c.id))
  const productCustomers = {}
  for (const [pid, arr] of Object.entries(plan.productCustomers || {})) {
    const kept = (arr || []).filter((c) => !isInternal(c.id))
    if (kept.length > 0) productCustomers[pid] = kept
  }
  if (cleared === 0
    && customers.length === (plan.customers || []).length
    && Object.keys(productCustomers).length === Object.keys(plan.productCustomers || {}).length) {
    return { plan, cleared: 0, names: [] }
  }
  return {
    plan: { ...plan, rows, customers, productCustomers },
    cleared,
    names: [...names],
  }
}

export function readPlan() {
  try {
    const raw = localStorage.getItem(PLAN_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (_) {
    return null
  }
}

export function writePlan(plan) {
  try {
    localStorage.setItem(PLAN_KEY, JSON.stringify(plan))
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tyroforecast:plan-changed'))
    }
    return true
  } catch (e) {
    console.warn('[weeklyPlan] write failed', e)
    return false
  }
}

export function clearPlan() {
  try {
    localStorage.removeItem(PLAN_KEY)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tyroforecast:plan-changed'))
    }
  } catch (_) { /* silent */ }
}

// ════════════════════════════════════════════════════════════════════════════
// MANUEL KAYIT — trader'ın elle eklediği satırlar
// ────────────────────────────────────────────────────────────────────────────
// Tahmin satırlarıyla AYNI modeli kullanır: aylık miktar 4 eşit haftaya bölünür,
// tutar = haftalık miktar × birim fiyat. Formülü burada tutuyoruz ki ekran
// tarafında kopyalanmasın ve buildWeeklyPlan ile ayrışmasın.
// ════════════════════════════════════════════════════════════════════════════

// 'YYYY-MM' + n ay → aynı addMonths, dışa açık (ay seçenekleri için)
export function shiftMonthKey(key, n) { return addMonths(key, n) }

// Manuel eklemede seçilebilecek aylar: içinde bulunulan aydan SONRAKİ `count` ay.
// Plan yalnızca gelecek ayları içerdiği için aynı kural burada da geçerli.
export function futureMonthKeys(count = 12) {
  const now = currentMonthKey()
  const out = []
  for (let i = 1; i <= count; i++) out.push(addMonths(now, i))
  return out
}

// Bir ürün+ay için 4 haftalık manuel satır üretir.
// input: { pid, name, seg, seg2, costGroup, marginPct, cariId, cariName,
//          monthKey, monthQty, unitPrice }
export function buildManualRows(input) {
  const pid = String(input.pid || '').trim()
  const monthKey = String(input.monthKey || '').trim()
  if (!pid || !/^\d{4}-\d{2}$/.test(monthKey)) {
    throw new Error('Manuel kayıt için ürün ve ay zorunlu.')
  }
  const weekTons = splitMonthQty(input.monthQty)
  const unitPrice = input.unitPrice == null ? null : Number(input.unitPrice)
  const marginPct = input.marginPct == null || input.marginPct === '' ? null : Number(input.marginPct)
  const rows = []
  for (let w = 1; w <= WEEKS_PER_MONTH; w++) {
    const weekTon = weekTons[w - 1]
    const baseAmount = weekAmountOf(weekTon, unitPrice)
    rows.push({
      // Manuel satır id'si 'manual:' ile başlar → aynı ürün+ay tahminden de gelse
      // id çakışması olmaz (updateCell/deleteRow id bazlı çalışıyor).
      id: `manual:${pid}__${monthKey}__W${w}`,
      monthKey,
      weekNo: w,
      period: `${monthLabel(monthKey)} · Hafta ${w}`,
      pid,
      name: input.name || '',
      seg2: input.seg2 || '',
      seg: input.seg || '',
      costGroup: input.costGroup || '',
      marginPct,
      cariId: input.cariId || '',
      cariName: input.cariName || '',
      qty: weekTon,
      unitPrice: unitPrice != null && isFinite(unitPrice) ? unitPrice : null,
      baseAmount,
      amount: withMargin(baseAmount, marginPct),
      manual: true,
    })
  }
  return rows
}

// Hiç tahmin aktarılmamışken manuel listeye başlamak için boş plan dokümanı.
// input: { traderCodes, traderNames, scope, customers }
export function emptyManualPlan(input = {}) {
  return {
    version: PLAN_VERSION,
    generatedAt: Date.now(),
    trader: {
      codes: Array.isArray(input.traderCodes) ? input.traderCodes.filter(Boolean) : [],
      names: Array.isArray(input.traderNames) ? input.traderNames.filter(Boolean) : [],
      scope: input.scope || 'trader',
    },
    modelLabel: 'Manuel giriş',
    scenarioLabel: null,
    horizon: 0,
    baselineLabel: '—',
    customers: Array.isArray(input.customers) ? input.customers : [],
    productCustomers: {},
    rows: [],
  }
}

// ════════════════════════════════════════════════════════════════════════════
// SATIR KOPYALAMA — aynı ürün+ay, farklı cari
// ────────────────────────────────────────────────────────────────────────────
// Aynı ürünü aynı ay içinde İKİ FARKLI cariye satma ihtimali var. Gruplama
// (ay, ürün) ile yapıldığı için ikinci satır aynı gruba düşüp miktarları
// TOPLAR — bu yüzden her satır örneğine ayrı bir kimlik (lineId) veriyoruz.
// Gruplama artık (ay, ürün, lineId) üçlüsüyle yapılır.
//
// Orijinal satırların lineId'si yoktur (undefined) → varsayılan örnek sayılır;
// eski planlar bozulmadan çalışmaya devam eder.
// ════════════════════════════════════════════════════════════════════════════

// Kısa, çakışmayan örnek kimliği
function newLineId() {
  try {
    return crypto.randomUUID().slice(0, 8)
  } catch (_) {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  }
}

/** Bir satır örneğinin gruplama anahtarı — lineId yoksa varsayılan örnek */
export function lineKeyOf(row) {
  return `${row.pid}##${row.lineId || ''}`
}

/**
 * Aynı ürün + ay için bu cari başka bir satırda var mı? (SOP Faz I madde 5 —
 * ürün + ay + cari tekrarına izin verilmez.) Boş cari ('belirlenmedi') kontrol
 * edilmez. excludeIds: değiştirilen satırın kendi hafta satırları.
 */
export function hasCariDuplicate(rows, pid, monthKey, cariId, excludeIds) {
  const id = String(cariId || '').trim()
  if (!id) return false
  const skip = excludeIds instanceof Set ? excludeIds : new Set(excludeIds || [])
  return (rows || []).some((r) =>
    !skip.has(r.id) && r.pid === pid && r.monthKey === monthKey && String(r.cariId || '').trim() === id)
}

// Bir ürün+ayın haftalarını KOPYALAR: yeni cari (ve istenirse yeni aylık miktar)
// ile yeni bir satır örneği üretir. Kaynak satırlar DEĞİŞMEZ.
//
// sourceWeeks: o ürün+ayın mevcut hafta satırları
// patch: { cariId, cariName, monthQty }
export function duplicateProductRows(sourceWeeks, patch = {}) {
  const weeks = Array.isArray(sourceWeeks) ? sourceWeeks : []
  const src = weeks[0]
  if (!src) throw new Error('Kopyalanacak satır bulunamadı.')

  const lineId = newLineId()
  // Miktar verilmezse kaynağın aylık toplamı korunur
  const monthTon = patch.monthQty != null
    ? Number(patch.monthQty) || 0
    : weeks.reduce((s, w) => s + (Number(w.qty) || 0), 0)
  const weekTons = splitMonthQty(monthTon)
  // Birim fiyat ürün+ay bazında sabit → kaynaktan taşınır (ay değişmiyor);
  // marj yüzdesi de kaynaktan gelir, listeden değiştirilebilir.
  const unitPrice = weeks.find((w) => w.unitPrice != null)?.unitPrice ?? null
  const marginPct = src.marginPct ?? null

  const rows = []
  for (let w = 1; w <= WEEKS_PER_MONTH; w++) {
    const weekTon = weekTons[w - 1]
    const baseAmount = weekAmountOf(weekTon, unitPrice)
    rows.push({
      id: `manual:${src.pid}__${src.monthKey}__${lineId}__W${w}`,
      monthKey: src.monthKey,
      weekNo: w,
      period: `${monthLabel(src.monthKey)} · Hafta ${w}`,
      pid: src.pid,
      name: src.name || '',
      seg2: src.seg2 || '',
      seg: src.seg || '',
      costGroup: src.costGroup || '',
      marginPct,
      cariId: patch.cariId || '',
      cariName: patch.cariName || '',
      qty: weekTon,
      unitPrice,
      baseAmount,
      amount: withMargin(baseAmount, marginPct),
      // Kopya, tahminden gelmedi — kullanıcı oluşturdu
      manual: true,
      lineId,
    })
  }
  return rows
}

// ════════════════════════════════════════════════════════════════════════════
// AYLIK GİRİŞ — miktar ve tutar aylık girilir, haftalara otomatik bölünür
// (revizyon madde 1)
// ────────────────────────────────────────────────────────────────────────────
// Haftalık giriş YOK: trader ürün satırında aylık miktarı ve/veya aylık tutarı
// girer, ikisi de 4 haftaya eşit bölünür. Hafta eksikse (eski planda tek hafta
// silinmiş olabilir) yeniden oluşturulur — kural her zaman 4 eşit hafta.
//
// Tutar kuralı (aylık tutar = MARJ ÖNCESİ tutar; marjlı tutar ondan hesaplanır):
//   • Aylık tutar girildiyse → girilen değer bölünür (fiyat listesinin üstüne yazar).
//   • Yalnızca miktar değiştiyse ve birim fiyat varsa → tutar = miktar × birim fiyat.
//   • Birim fiyat yoksa → mevcut aylık tutar korunur, yeniden bölünür.
//   • Marjlı tutar = marj öncesi × (1 + satırın marj yüzdesi).
// ════════════════════════════════════════════════════════════════════════════

// Eksik haftanın kimliği: şablon id'si '...W<n>' ile bitiyor (tahmin, manuel ve
// kopya satırlarının hepsi). Bitmiyorsa sona eklenir.
function weekIdOf(templateId, weekNo) {
  const id = String(templateId || '')
  return /W\d+$/.test(id) ? id.replace(/W\d+$/, `W${weekNo}`) : `${id}__W${weekNo}`
}

/**
 * Bir ürün örneğinin (rowIds = o ürün+ay+örneğin hafta satırları) haftalarını
 * aylık değerlerden yeniden yazar.
 *   patch.monthQty    — yeni aylık miktar (ton); verilmezse mevcut toplam korunur
 *   patch.monthAmount — yeni aylık MARJ ÖNCESİ tutar; '' → tutar boşaltılır
 * Dönen dizi planın TÜM satırlarıdır (ürünün haftaları değiştirilmiş olarak).
 */
export function rewriteProductMonth(rows, rowIds, patch = {}) {
  const all = Array.isArray(rows) ? rows : []
  const idset = new Set(rowIds || [])
  const weeks = all.filter((r) => idset.has(r.id)).sort((a, b) => a.weekNo - b.weekNo)
  if (weeks.length === 0) return all
  const tpl = weeks[0]

  const monthQty = patch.monthQty != null
    ? Math.max(0, Number(patch.monthQty) || 0)
    : weeks.reduce((s, w) => s + (Number(w.qty) || 0), 0)
  const qtys = splitMonthQty(monthQty)
  const unitPrice = weeks.find((w) => w.unitPrice != null)?.unitPrice ?? null

  let amounts
  if (patch.monthAmount === undefined && unitPrice != null) {
    amounts = qtys.map((q) => weekAmountOf(q, unitPrice))
  } else {
    const raw = patch.monthAmount !== undefined
      ? patch.monthAmount
      : weeks.reduce((s, w) => s + (parseFloat(baseAmountOf(w)) || 0), 0)
    const monthAmount = raw === '' || raw == null ? 0 : Math.max(0, Number(raw) || 0)
    amounts = monthAmount > 0 ? splitMonthAmount(monthAmount).map(String) : qtys.map(() => '')
  }
  const marginPct = tpl.marginPct ?? null
  // AI'ın önerisi (salt-okunur) kullanıcı miktarı değişse de AYNI kalır; eksik hafta
  // yeniden oluşturulurken şablondan kopyalanmasın diye aylık toplam yeniden bölünür.
  const hasAi = weeks.some((x) => x.aiQty != null)
  const aiSplit = hasAi ? splitMonthQty(weeks.reduce((s, x) => s + (Number(x.aiQty) || 0), 0)) : null

  const takenIds = new Set(all.map((r) => r.id))
  const next = []
  for (let w = 1; w <= WEEKS_PER_MONTH; w++) {
    const existing = weeks.find((x) => x.weekNo === w)
    let id = existing?.id
    if (!id) {
      id = weekIdOf(tpl.id, w)
      while (takenIds.has(id)) id = `${id}_`
      takenIds.add(id)
    }
    next.push({
      ...tpl,
      ...(existing || {}),
      id,
      weekNo: w,
      period: `${monthLabel(tpl.monthKey)} · Hafta ${w}`,
      qty: qtys[w - 1],
      ...(aiSplit ? { aiQty: aiSplit[w - 1] } : {}),
      baseAmount: amounts[w - 1],
      amount: withMargin(amounts[w - 1], marginPct),
    })
  }
  return [...all.filter((r) => !idset.has(r.id)), ...next]
}

/**
 * Bir ürün örneğinin marj yüzdesini değiştirir: marjlı tutar marj öncesinden
 * yeniden hesaplanır (pct null → marjsız). Miktara ve marj öncesine dokunmaz.
 */
export function setProductMargin(rows, rowIds, marginPct) {
  const idset = new Set(rowIds || [])
  const pct = marginPct == null || marginPct === '' ? null : Math.max(0, Number(marginPct) || 0)
  return (rows || []).map((r) => {
    if (!idset.has(r.id)) return r
    const base = baseAmountOf(r)
    return { ...r, marginPct: pct, baseAmount: base, amount: withMargin(base, pct) }
  })
}

/**
 * Teslim rotası (maliyet grubu) değişince birim maliyet de değişir: marj öncesi
 * tutar = miktar × yeni birim maliyet, marjlı tutar ondan. Fiyat listesinde o
 * rota için kayıt yoksa (unitPrice null) tutar boşalır, trader elle girer.
 */
export function repriceProduct(rows, rowIds, { costGroup, unitPrice }) {
  const idset = new Set(rowIds || [])
  const price = unitPrice == null ? null : Number(unitPrice)
  return (rows || []).map((r) => {
    if (!idset.has(r.id)) return r
    const base = weekAmountOf(r.qty, price)
    return { ...r, costGroup, unitPrice: price, baseAmount: base, amount: withMargin(base, r.marginPct) }
  })
}
