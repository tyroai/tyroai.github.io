// ════════════════════════════════════════════════════════════════════════════
// demoData — tyro Forecast demo veri seti (TAMAMEN KURGUSAL)
// ────────────────────────────────────────────────────────────────────────────
// Kişiler, cariler, ürün kodları ve rakamlar uydurmadır. Üretim tohumlu
// (deterministik): aynı ay için her yüklemede aynı sayılar çıkar. Tarihler
// "bugün"e göre kurulur; demo her zaman güncel görünür.
// ════════════════════════════════════════════════════════════════════════════

// ── Tohumlu rastgele ────────────────────────────────────────────────────────
function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
/** Anahtara bağlı [0,1) sayı — aynı anahtar her zaman aynı değer */
export const rnd = (key) => mulberry32(hashStr(key))()
/** Yaklaşık normal gürültü (ortalama 0, sapma ~1) */
const gauss = (key) => {
  const r = mulberry32(hashStr(key))
  return (r() + r() + r() + r() - 2) * 1.7
}

const pad2 = (n) => String(n).padStart(2, '0')

// ── Kişiler / trader'lar ────────────────────────────────────────────────────
export const DEMO_ACCOUNT_USER = {
  oid: '0d3f9a52-6b1e-4c7a-9e21-5a8c3f1b7d01',
  tid: '6f2b8c1d-3a4e-4f5b-8c9d-0e1f2a3b4c5d',
  name: 'Ömer Gümüş',
  upn: 'omer.gumus@tyrotech.example',
}

// ERP'deki gibi büyük harf açıklama; servis Türkçe başlık biçimine çevirir.
// main: ana trader (Ömer kendi ekibinin, Selin Aydın diğer ekibin ana trader'ı)
export const TRADERS = [
  { id: 'TRD-OGM', desc: 'ÖMER GÜMÜŞ', main: 'TRD-OGM', growth: 0.08, scale: 1.0 },
  { id: 'TRD-ZAC', desc: 'ZEYNEP ACAR', main: 'TRD-OGM', growth: 0.11, scale: 0.85 },
  { id: 'TRD-KOZ', desc: 'KAAN ÖZDEMİR', main: 'TRD-OGM', growth: 0.05, scale: 0.7 },
  { id: 'TRD-DCE', desc: 'DERYA ÇELİK', main: 'TRD-OGM', growth: 0.09, scale: 0.6 },
  { id: 'TRD-OPO', desc: 'ONUR POLAT', main: 'TRD-SAY', growth: 0.04, scale: 0.9 },
  { id: 'TRD-GTU', desc: 'GİZEM TUNÇ', main: 'TRD-SAY', growth: 0.13, scale: 0.55 },
  { id: 'TRD-SAY', desc: 'SELİN AYDIN', main: 'TRD-SAY', growth: 0.06, scale: 0.75 },
]

// ── Ürünler ─────────────────────────────────────────────────────────────────
// base: aylık ortalama ton (ölçek 1 trader için) · season: Ocak..Aralık çarpanı
// price: USD/ton satınalma maliyeti (yaklaşık)
const S_HAZEL = [1.05, 0.95, 0.85, 0.75, 0.7, 0.65, 0.7, 0.9, 1.35, 1.45, 1.4, 1.25]
const S_PULSE = [1.1, 1.05, 1.0, 0.9, 0.85, 0.8, 0.85, 1.0, 1.1, 1.15, 1.1, 1.1]
const S_GRAIN = [0.8, 0.75, 0.7, 0.7, 0.75, 0.95, 1.45, 1.5, 1.3, 1.1, 1.0, 0.9]
const S_OILSEED = [0.9, 0.85, 0.8, 0.8, 0.85, 0.9, 1.1, 1.3, 1.35, 1.2, 1.05, 0.95]
const S_OIL = [1.0, 0.95, 1.05, 1.1, 1.0, 0.95, 0.9, 0.95, 1.0, 1.05, 1.0, 1.05]
const S_DRIED = [0.9, 0.85, 0.85, 0.8, 0.8, 0.9, 1.0, 1.25, 1.3, 1.2, 1.1, 1.05]

export const ITEMS = [
  { id: '410110', name: 'Fındık İçi Natürel 11-13 mm', l2: 'Kuruyemiş', l3: 'Fındık', base: 180, season: S_HAZEL, price: 6900 },
  { id: '410120', name: 'Fındık İçi Kavrulmuş 13-15 mm', l2: 'Kuruyemiş', l3: 'Fındık', base: 95, season: S_HAZEL, price: 7900 },
  { id: '410310', name: 'Kuru Kayısı No.4', l2: 'Kuruyemiş', l3: 'Kuru Meyve', base: 70, season: S_DRIED, price: 4300 },
  { id: '420110', name: 'Kırmızı Mercimek Futbol', l2: 'Bakliyat', l3: 'Mercimek', base: 420, season: S_PULSE, price: 780 },
  { id: '420120', name: 'Yeşil Mercimek Iri', l2: 'Bakliyat', l3: 'Mercimek', base: 160, season: S_PULSE, price: 960 },
  { id: '420210', name: 'Nohut 9 mm Koçbaşı', l2: 'Bakliyat', l3: 'Nohut', base: 230, season: S_PULSE, price: 1050 },
  { id: '430110', name: 'Ekmeklik Buğday 12,5 Protein', l2: 'Hububat', l3: 'Buğday', base: 1500, season: S_GRAIN, price: 255 },
  { id: '430210', name: 'Yemlik Arpa', l2: 'Hububat', l3: 'Arpa', base: 900, season: S_GRAIN, price: 215 },
  { id: '430310', name: 'Yemlik Mısır', l2: 'Hububat', l3: 'Mısır', base: 1100, season: S_GRAIN, price: 225 },
  { id: '440110', name: 'Ayçiçeği Tohumu Yağlık', l2: 'Yağlı Tohumlar', l3: 'Ayçiçeği', base: 650, season: S_OILSEED, price: 520 },
  { id: '440210', name: 'Kanola Tohumu', l2: 'Yağlı Tohumlar', l3: 'Kanola', base: 380, season: S_OILSEED, price: 495 },
  { id: '440310', name: 'Soya Fasulyesi GDO\'suz', l2: 'Yağlı Tohumlar', l3: 'Soya', base: 520, season: S_OILSEED, price: 470 },
  { id: '450110', name: 'Ham Ayçiçek Yağı', l2: 'Bitkisel Yağ', l3: 'Ayçiçek Yağı', base: 300, season: S_OIL, price: 1180 },
]
export const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]))

// Trader → ürün portföyü (ağırlık: ürün tabanına çarpan)
const PORTFOLIO = {
  'TRD-OGM': [['410110', 1.0], ['410120', 0.8], ['420110', 0.7], ['430110', 0.6], ['440110', 0.5]],
  'TRD-ZAC': [['410110', 0.9], ['410310', 1.0], ['420120', 0.9], ['450110', 0.8]],
  'TRD-KOZ': [['430110', 1.0], ['430210', 1.0], ['430310', 0.9]],
  'TRD-DCE': [['420110', 1.0], ['420120', 0.8], ['420210', 1.0], ['410310', 0.6]],
  'TRD-OPO': [['440110', 1.0], ['440210', 1.0], ['440310', 0.9], ['450110', 0.7]],
  'TRD-GTU': [['410120', 0.9], ['420210', 0.8], ['430310', 0.6], ['440310', 0.5]],
  'TRD-SAY': [['430110', 0.8], ['440210', 0.7], ['450110', 0.9], ['410110', 0.5]],
}

// ── Şirketler (satış yapan tüzel kişi) ─────────────────────────────────────
export const COMPANIES = [
  { co: 'TITC', name: 'TYRO TECH GIDA TİCARET A.Ş.' },
  { co: 'TIEX', name: 'TYRO TECH EXPORT FZE' },
]

// ── Cariler (hepsi kurgusal) ────────────────────────────────────────────────
// group: müşteri grubu — YI/YD = yurt içi/dışı, GD/GI = grup dışı/içi
export const CUSTOMERS = [
  { id: 'C20101', name: 'Karadere Gıda Sanayi A.Ş.', country: 'Türkiye', group: 'YIGD' },
  { id: 'C20102', name: 'Mavi Liman Unlu Mamuller Ltd.', country: 'Türkiye', group: 'YIGD' },
  { id: 'C20103', name: 'Yeşilvadi Yem Sanayi A.Ş.', country: 'Türkiye', group: 'YIGD' },
  { id: 'C20104', name: 'Boztepe Kuruyemiş Paketleme', country: 'Türkiye', group: 'YIGD' },
  { id: 'C20105', name: 'Ilgazdere Bakliyat Ticaret', country: 'Türkiye', group: 'YIGD' },
  { id: 'C20106', name: 'Sarıçam Yağ Rafineri A.Ş.', country: 'Türkiye', group: 'YIGD' },
  { id: 'C20107', name: 'Akyaka Çikolata Fabrikası', country: 'Türkiye', group: 'YIGD' },
  { id: 'C20108', name: 'Gölbaşı Değirmencilik Ltd.', country: 'Türkiye', group: 'YIGD' },
  { id: 'C20109', name: 'Tuzlakaya Market Zinciri', country: 'Türkiye', group: 'YIGD' },
  { id: 'C30201', name: 'Nordhavn Nuts Trading GmbH', country: 'Almanya', group: 'YDGD' },
  { id: 'C30202', name: 'Polderveld Snacks B.V.', country: 'Hollanda', group: 'YDGD' },
  { id: 'C30203', name: 'Lagoverde Dolciaria S.r.l.', country: 'İtalya', group: 'YDGD' },
  { id: 'C30204', name: 'Cedrona Foodstuff Trading', country: 'Lübnan', group: 'YDGD' },
  { id: 'C30205', name: 'Saffron Dunes General Trading', country: 'BAE', group: 'YDGD' },
  { id: 'C30206', name: 'Balticmill Grain SIA', country: 'Letonya', group: 'YDGD' },
  { id: 'C30207', name: 'Tigrisvale Agro Trading', country: 'Irak', group: 'YDGD' },
  { id: 'C30208', name: 'Atlasmoulin Distribution SARL', country: 'Fas', group: 'YDGD' },
  { id: 'C30209', name: 'Deltagreen Feed Company', country: 'Mısır', group: 'YDGD' },
  { id: 'C30210', name: 'Danubeseed Kereskedelmi Kft.', country: 'Macaristan', group: 'YDGD' },
  { id: 'C30211', name: 'Thamesbrook Confectionery Ltd.', country: 'Birleşik Krallık', group: 'YDGD' },
  { id: 'C30212', name: 'Caspiana Oil Processing LLC', country: 'Azerbaycan', group: 'YDGD' },
  { id: 'C30213', name: 'Iberolivo Alimentación S.L.', country: 'İspanya', group: 'YDGD' },
  { id: 'C30214', name: 'Vistulagrain Sp. z o.o.', country: 'Polonya', group: 'YDGD' },
  // Grup içi cariler — tahmine girmez
  { id: 'C90901', name: 'TYRO Tarım Ürünleri A.Ş.', country: 'Türkiye', group: 'YIGI' },
  { id: 'C90902', name: 'TYRO Trading FZE', country: 'BAE', group: 'YDGI' },
]
export const CUSTOMER_BY_ID = new Map(CUSTOMERS.map((c) => [c.id, c]))

// Ürün grubuna göre olası alıcılar
const BUYERS_BY_L2 = {
  'Kuruyemiş': ['C20104', 'C20107', 'C20109', 'C30201', 'C30202', 'C30203', 'C30211', 'C30204'],
  'Bakliyat': ['C20105', 'C20109', 'C30204', 'C30205', 'C30207', 'C30208', 'C30213'],
  'Hububat': ['C20101', 'C20102', 'C20103', 'C20108', 'C30206', 'C30207', 'C30209', 'C30214'],
  'Yağlı Tohumlar': ['C20103', 'C20106', 'C30209', 'C30210', 'C30212', 'C30214', 'C30206'],
  'Bitkisel Yağ': ['C20101', 'C20106', 'C20109', 'C30205', 'C30212', 'C30213'],
}

// ── Satış satırları ─────────────────────────────────────────────────────────
// Her satır: trader × ürün × cari × şirket × ay. qty kg (ERP gibi).
const HISTORY_MONTHS = 40   // 36 aylık pencere + pay

function monthsBack(now, n) {
  const out = []
  const y0 = now.getUTCFullYear(); const m0 = now.getUTCMonth()
  for (let i = n; i >= 0; i--) {
    const d = new Date(Date.UTC(y0, m0 - i, 1))
    out.push({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 })
  }
  return out
}

/** Trader × ürün için cari payları (sabit) */
function buyersFor(traderId, item) {
  const pool = BUYERS_BY_L2[item.l2] || []
  // Trader başına 3-5 cari, tohuma göre seç
  const ranked = pool
    .map((c) => ({ c, r: rnd(`buyer|${traderId}|${item.id}|${c}`) }))
    .sort((a, b) => a.r - b.r)
  const n = 3 + Math.floor(rnd(`nb|${traderId}|${item.id}`) * 3)
  const pick = ranked.slice(0, n)
  // Zipf benzeri paylar
  const w = pick.map((p, i) => 1 / (i + 1) ** 0.9 * (0.8 + p.r * 0.4))
  const out = pick.map((p, i) => ({ id: p.c, w: w[i] }))
  // Grup içi cari: hacmin ~%8'i
  const ic = CUSTOMER_BY_ID.get(pool.some((c) => c.startsWith('C3')) && rnd(`icx|${traderId}|${item.id}`) > 0.5 ? 'C90902' : 'C90901')
  const sum = out.reduce((s, x) => s + x.w, 0)
  out.push({ id: ic.id, w: sum * 0.09 })
  const total = out.reduce((s, x) => s + x.w, 0)
  return out.map((x) => ({ id: x.id, share: x.w / total }))
}

let SALES_CACHE = null
let SALES_CACHE_KEY = ''

/**
 * Tüm satış satırları. Ay değeri tohuma ve MUTLAK aya bağlı — gün değişse de
 * geçmiş aylar aynı kalır. İçinde bulunulan ay, geçen gün oranında kısmi.
 */
export function salesRows(now = new Date()) {
  const key = `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}`
  if (SALES_CACHE && SALES_CACHE_KEY === key) return SALES_CACHE
  const rows = []
  const months = monthsBack(now, HISTORY_MONTHS)
  const curY = now.getUTCFullYear(); const curM = now.getUTCMonth() + 1
  const daysInCur = new Date(Date.UTC(curY, curM, 0)).getUTCDate()
  const today = now.getUTCDate()
  for (const t of TRADERS) {
    for (const [itemId, weight] of PORTFOLIO[t.id] || []) {
      const item = ITEM_BY_ID.get(itemId)
      const buyers = buyersFor(t.id, item)
      for (const { y, m } of months) {
        // Trend: 2024-01'den itibaren yıllık büyüme
        const tYears = (y - 2024) + (m - 1) / 12
        const trend = (1 + t.growth) ** tYears
        const season = item.season[m - 1]
        const noise = Math.max(0.35, 1 + 0.14 * gauss(`n|${t.id}|${itemId}|${y}-${m}`))
        let monthQty = item.base * weight * t.scale * trend * season * noise
        const isCur = y === curY && m === curM
        if (isCur) monthQty *= Math.max(1, today - 1) / daysInCur
        for (const b of buyers) {
          // Cari bazında ek oynaklık; ara sıra o ay alım yok
          const r = rnd(`b|${t.id}|${itemId}|${b.id}|${y}-${m}`)
          if (r < 0.08) continue
          const qty = monthQty * b.share * (0.75 + r * 0.5)
          if (qty < 0.5) continue
          const cust = CUSTOMER_BY_ID.get(b.id)
          const co = cust.group.startsWith('YD') ? 'TIEX' : 'TITC'
          const day = isCur ? Math.max(1, Math.min(today - 1, 14)) : 5 + Math.floor(r * 20)
          rows.push({
            trader: t.id,
            main: t.main,
            pid: itemId,
            aid: b.id,
            co,
            y, m,
            date: `${y}-${pad2(m)}-${pad2(day)}`,
            qty: Math.round(qty * 1000),   // ERP miktarı kg

          })
        }
      }
    }
  }
  SALES_CACHE = rows
  SALES_CACHE_KEY = key
  return rows
}

// ── Mali yıl yardımcıları ───────────────────────────────────────────────────
export function fiscalYearOf(y, m) {
  const s = m >= 7 ? y : y - 1
  return `${pad2(s % 100)}-${pad2((s + 1) % 100)}`
}

/**
 * Tohum bütçe satırları: geçen yılın aynı aylarının pazar bazlı toplamı × büyüme.
 * Yalnız bazı ürünler (her ürüne bütçe girilmemiş — gerçekçi).
 */
export function seedBudgets(now = new Date()) {
  const rows = salesRows(now)
  const y = now.getUTCFullYear(); const m = now.getUTCMonth() + 1
  const fy = fiscalYearOf(y, m)
  const fyStart = 2000 + Number(fy.slice(0, 2))
  const fys = [fy, `${pad2((fyStart + 1) % 100)}-${pad2((fyStart + 2) % 100)}`]
  // pid|market|ay → son 12 tam ayın tonu
  const last = new Map()
  const cutoff = new Date(Date.UTC(y, m - 13, 1))
  for (const r of rows) {
    const d = new Date(Date.UTC(r.y, r.m - 1, 1))
    if (d < cutoff || (r.y === y && r.m === m)) continue
    if (r.main !== 'TRD-OGM') continue   // bütçe Ömer'in ekibine ait
    const cust = CUSTOMER_BY_ID.get(r.aid)
    if (cust.group.endsWith('GI')) continue
    const market = cust.group.startsWith('YD') ? 'ihr' : 'ic'
    const k = `${r.pid}|${market}|${r.m}`
    last.set(k, (last.get(k) || 0) + r.qty)
  }
  const MONTHS = [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6]
  const picks = ['410110', '410120', '420110', '430110', '440110', '450110', '420210']
  const out = []
  fys.forEach((f, fi) => {
    for (const pid of picks) {
      const item = ITEM_BY_ID.get(pid)
      for (const market of ['ic', 'ihr']) {
        if (fi === 1 && rnd(`bskip|${pid}|${market}`) < 0.5) continue   // gelecek yıl daha seyrek
        const growth = 1.04 + rnd(`bg|${f}|${pid}|${market}`) * 0.08 + fi * 0.05
        const tons = MONTHS.map((mo) => {
          const v = last.get(`${pid}|${market}|${mo}`)
          if (v == null) return null
          return Math.round(v / 1000 * growth / 5) * 5   // kg → ton
        })
        if (tons.every((v) => v == null || v === 0)) continue
        out.push({
          id: `demo-bud-${f}-${pid}-${market}`,
          fiscalYear: f,
          itemCode: pid,
          itemName: item.name,
          itemGroup: item.l3,
          market,
          tons,
          modifiedOn: new Date(Date.UTC(y, m - 1 - (fi ? 0 : 2), 10 + Math.floor(rnd(`bd|${pid}|${market}`) * 10), 9, 30)).toISOString(),
        })
      }
    }
  })
  return out
}

// ── Fiyat (maliyet) kalemleri ───────────────────────────────────────────────
// Rotalar: 'General' ortak kova (satınalma) + alternatif DAP teslim rotaları.
const ROUTES = [
  { group: 'DAP Mersin', costs: [['Navlun', 0.035], ['Liman Hizmetleri', 0.012], ['Gümrük ve Belge', 0.008]] },
  { group: 'DAP Gemlik', costs: [['Navlun', 0.042], ['Liman Hizmetleri', 0.010], ['Sigorta', 0.004]] },
  { group: 'DAP İzmir', costs: [['Navlun', 0.038], ['Depolama', 0.009], ['Sigorta', 0.004]] },
]

/** Fiyat başlık + satırları (ham, servis eşlemesi sonrası biçimde) */
export function priceData(now = new Date()) {
  const y = now.getUTCFullYear(); const m = now.getUTCMonth() + 1
  const headers = []
  const lines = []
  // Dönemler: 3 ay geriden 15 ay ileriye, çeyreklik
  const periods = []
  for (let i = -3; i < 15; i += 3) {
    const s = new Date(Date.UTC(y, m - 1 + i, 1))
    const e = new Date(Date.UTC(y, m - 1 + i + 3, 0))
    periods.push({ start: s.toISOString().slice(0, 10), end: e.toISOString().slice(0, 10), idx: i })
  }
  for (const item of ITEMS) {
    // Ürünün "sahibi" trader — portföyünde en yüksek ağırlıkla olan
    let owner = TRADERS[0]; let best = -1
    for (const t of TRADERS) {
      const w = (PORTFOLIO[t.id] || []).find(([p]) => p === item.id)?.[1] ?? -1
      if (w * t.scale > best) { best = w * t.scale; owner = t }
    }
    headers.push({
      id: `demo-fcp-${item.id}`,
      traderId: owner.id,
      traderName: owner.desc,
      itemId: item.id,
      itemName: item.name,
      forecastYear: y,
      active: true,
      dataAreaId: 'titc',
    })
    const routes = ROUTES.filter((r, i) => rnd(`rt|${item.id}|${i}`) > 0.3 || i === 0)
    periods.forEach((p, pi) => {
      const drift = 1 + 0.012 * pi + 0.03 * gauss(`pp|${item.id}|${pi}`)
      const created = new Date(Date.UTC(y, m - 5 + Math.max(0, pi - 1), 3 + pi, 10, 15)).toISOString()
      const base = {
        traderId: owner.id, itemId: item.id, forecastYear: y,
        currency: 'USD', startDate: `${p.start}T00:00:00Z`, endDate: `${p.end}T00:00:00Z`,
        active: true, createdAt: created,
      }
      lines.push({ ...base, id: `demo-fcl-${item.id}-${pi}-pur`, costType: 'Satınalma Maliyeti', costGroup: 'General', amount: Math.round(item.price * drift) })
      routes.forEach((r, ri) => {
        r.costs.forEach(([ct, pct], ci) => {
          lines.push({
            ...base,
            id: `demo-fcl-${item.id}-${pi}-${ri}-${ci}`,
            costType: ct,
            costGroup: r.group,
            amount: Math.round(Math.max(4, item.price * pct * (0.9 + rnd(`rc|${item.id}|${pi}|${ri}|${ci}`) * 0.2)) * 100) / 100,
          })
        })
      })
    })
    // Bir üründe sonradan girilmiş düzeltme (çakışma ayıklamasını göstermek için)
    if (item.id === '410110') {
      const p = periods[2]
      lines.push({
        traderId: owner.id, itemId: item.id, forecastYear: y,
        id: `demo-fcl-${item.id}-fix`, costType: 'Satınalma Maliyeti', costGroup: 'General',
        amount: Math.round(item.price * 1.06), currency: 'USD',
        startDate: `${p.start}T00:00:00Z`, endDate: `${p.end}T00:00:00Z`, active: true,
        createdAt: new Date(Date.UTC(y, m - 1, 2, 14, 0)).toISOString(),
      })
    }
    // Eski marj kalemi (gösterilmez, yalnızca sayılır)
    if (item.id === '420110') {
      lines.push({
        traderId: owner.id, itemId: item.id, forecastYear: y,
        id: `demo-fcl-${item.id}-mrj`, costType: 'Marj', costGroup: '',
        amount: 40, currency: 'USD',
        startDate: periods[0].start + 'T00:00:00Z', endDate: periods[0].end + 'T00:00:00Z', active: false,
        createdAt: new Date(Date.UTC(y - 1, 10, 4, 9, 0)).toISOString(),
      })
    }
  }
  return { headers, lines }
}

// ── Tahmini döviz kurları ──────────────────────────────────────────────────
// Bu yıl + gelecek yıl, aylık. USD/TRY ~%1,4/ay artış; EUR/USD yatay-hafif yukarı.
export function exchangeRates(now = new Date()) {
  const y = now.getUTCFullYear()
  const out = []
  const editors = ['omer.gumus', 'zeynep.acar', 'can.yildiz']
  for (const year of [y, y + 1]) {
    for (let mo = 1; mo <= 12; mo++) {
      const t = (year - 2026) * 12 + (mo - 1)
      const usdtry = 43.1 * 1.014 ** t * (1 + 0.004 * gauss(`fx|u|${year}|${mo}`))
      const eurusd = (1.155 + 0.002 * t) * (1 + 0.006 * gauss(`fx|e|${year}|${mo}`))
      const pairs = [
        ['USD', 'TRY', usdtry],
        ['EUR', 'TRY', usdtry * eurusd],
        ['EUR', 'USD', eurusd],
      ]
      const created = new Date(Date.UTC(year === y ? y - 1 : y, year === y ? 11 : Math.min(now.getUTCMonth(), 11), 12 + (mo % 10), 9, 0))
      pairs.forEach(([from, to, rate], pi) => {
        const who = editors[(mo + pi) % editors.length]
        const modified = rnd(`fxm|${year}|${mo}|${pi}`) > 0.6
          ? new Date(created.getTime() + (20 + mo) * 86400000) : created
        out.push({
          id: `demo-fxr-${year}-${pad2(mo)}-${from}${to}`,
          company: 'titc',
          year,
          monthPick: 200000000 + mo,
          from, to,
          rate: Math.round(rate * 10000) / 10000,
          createdBy: editors[0],
          createdAt: created.toISOString(),
          modifiedBy: who,
          modifiedAt: (modified > now ? created : modified).toISOString(),
          primaryField: `${year} | ${mo} | ${from} | ${to}`,
        })
      })
    }
  }
  return out
}
