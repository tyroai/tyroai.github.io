// tyro Stock demo veri seti — TAMAMEN KURGUSAL.
// Şirketler, tesisler, trader'lar, müşteriler ve rakamlar uydurmadır. Üretim tohumlu (deterministik):
// her yüklemede aynı stok çıkar; tarihler "bugün"e göre kurulur.

// ── Tohumlu rastgele ──
export function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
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
export const rnd = (key) => mulberry32(hashStr(String(key)))()
const pick = (arr, key) => arr[Math.floor(rnd(key) * arr.length) % arr.length]
const between = (a, b, key) => a + (b - a) * rnd(key)
const iso = (d) => d.toISOString().slice(0, 10)

// ── Oturum (Ömer Gümüş) ──
export const DEMO_ACCOUNT = {
  homeAccountId: 'demo-omer',
  localAccountId: 'demo-omer',
  name: 'Ömer Gümüş',
  username: 'omer.gumus@tyrotech.example',
}

// ── Şirketler (kodlar uygulamanın grup tablosuna oturur) ──
export const COMPANIES = {
  TAND: 'TYRO Anadolu Gıda A.Ş.',
  DNSG: 'TYRO Bakliyat Sanayi A.Ş.',
  TSHY: 'TYRO Tohumculuk A.Ş.',
  SUHO: 'TYRO Trade FZE',
  MESQ: 'TYRO Middle East Trading',
  GANA: 'TYRO Ghana Ltd.',
  SRCA: 'TYRO Organics Canada Inc.',
  SRUS: 'TYRO Organics USA LLC',
  TTEC: 'TYRO Lojistik Hizmetleri A.Ş.',
}

// ── Trader'lar (kişiler demo organizasyonundan) ──
export const TRADERS = [
  { traderid: 'TRD-M01', name: 'Ömer Gümüş', maintraderid: 'TRD-M01' },
  { traderid: 'TRD-M02', name: 'Tuna Erdoğan', maintraderid: 'TRD-M02' },
  { traderid: 'TRD-M03', name: 'Selin Aydın', maintraderid: 'TRD-M03' },
  { traderid: 'TRD-101', name: 'Zeynep Acar', maintraderid: 'TRD-M01' },
  { traderid: 'TRD-102', name: 'Kaan Özdemir', maintraderid: 'TRD-M01' },
  { traderid: 'TRD-103', name: 'Gizem Tunç', maintraderid: 'TRD-M01' },
  { traderid: 'TRD-201', name: 'Derya Çelik', maintraderid: 'TRD-M02' },
  { traderid: 'TRD-202', name: 'Onur Polat', maintraderid: 'TRD-M02' },
  { traderid: 'TRD-203', name: 'Melis Sarıçam', maintraderid: 'TRD-M02' },
  { traderid: 'TRD-301', name: 'Seda Önal', maintraderid: 'TRD-M03' },
  { traderid: 'DNM-401', name: 'Defne Aras', maintraderid: 'TRD-M03' },
]
const TRADER_BY_ID = new Map(TRADERS.map((t) => [t.traderid, t]))
const ACTIVE_TRADERS = TRADERS.filter((t) => !t.traderid.startsWith('TRD-M'))

// ── Ürün kataloğu: [kod, ad, L1, L2, L3, L4, L5, $/kg, menşeler] ──
export const PRODUCTS = [
  ['100110', 'Kırmızı Mercimek Futbol', 'Bakliyat', 'Mercimek', 'Kırmızı Mercimek', 'Futbol', 'Kabuksuz', 0.74, ['Kanada', 'Avustralya', 'Türkiye']],
  ['100120', 'Kırmızı Mercimek Split', 'Bakliyat', 'Mercimek', 'Kırmızı Mercimek', 'Split', 'Kırık', 0.69, ['Kanada', 'Avustralya']],
  ['100210', 'Yeşil Mercimek Laird', 'Bakliyat', 'Mercimek', 'Yeşil Mercimek', 'Laird', 'İri tane', 0.96, ['Kanada']],
  ['100220', 'Yeşil Mercimek Eston', 'Bakliyat', 'Mercimek', 'Yeşil Mercimek', 'Eston', 'Küçük tane', 0.88, ['Kanada', 'ABD']],
  ['100310', 'Nohut 9 mm Kabuli', 'Bakliyat', 'Nohut', 'Kabuli Nohut', '9 mm', 'Elenmiş', 1.06, ['Türkiye', 'Meksika', 'ABD']],
  ['100320', 'Nohut 8 mm Kabuli', 'Bakliyat', 'Nohut', 'Kabuli Nohut', '8 mm', 'Elenmiş', 0.98, ['Türkiye', 'Rusya']],
  ['100330', 'Desi Nohut', 'Bakliyat', 'Nohut', 'Desi Nohut', 'Standart', 'Bütün', 0.71, ['Avustralya']],
  ['100410', 'Kuru Fasulye Dermason', 'Bakliyat', 'Fasulye', 'Kuru Fasulye', 'Dermason', 'Standart', 1.24, ['Türkiye', 'Kırgızistan']],
  ['100420', 'Barbunya Fasulye', 'Bakliyat', 'Fasulye', 'Barbunya', 'Standart', 'Standart', 1.32, ['Türkiye', 'ABD']],
  ['100510', 'Sarı Bezelye', 'Bakliyat', 'Bezelye', 'Sarı Bezelye', 'Bütün', 'Standart', 0.43, ['Kanada', 'Rusya']],
  ['100520', 'Yeşil Bezelye', 'Bakliyat', 'Bezelye', 'Yeşil Bezelye', 'Bütün', 'Standart', 0.49, ['Kanada']],
  ['200110', 'Durum Buğdayı', 'Hububat', 'Buğday', 'Durum Buğdayı', 'Makarnalık', 'Protein 13', 0.34, ['Türkiye', 'Kanada', 'Kazakistan']],
  ['200120', 'Ekmeklik Buğday', 'Hububat', 'Buğday', 'Ekmeklik Buğday', 'Ekmeklik', 'Protein 12,5', 0.29, ['Rusya', 'Türkiye', 'Romanya']],
  ['200210', 'Yemlik Arpa', 'Hububat', 'Arpa', 'Yemlik Arpa', 'Standart', 'Dökme', 0.24, ['Türkiye', 'Romanya']],
  ['200310', 'Baldo Pirinç', 'Hububat', 'Pirinç', 'Baldo Pirinç', 'Kırıksız', '1. sınıf', 1.12, ['Türkiye']],
  ['200320', 'Osmancık Pirinç', 'Hububat', 'Pirinç', 'Osmancık Pirinç', 'Kırıksız', '1. sınıf', 0.93, ['Türkiye']],
  ['200410', 'Yemlik Mısır', 'Hububat', 'Mısır', 'Yemlik Mısır', 'Sarı', 'Dökme', 0.25, ['ABD', 'Romanya', 'Ukrayna']],
  ['200510', 'Pilavlık Bulgur', 'Hububat', 'Bulgur', 'Pilavlık Bulgur', 'İri', 'Standart', 0.63, ['Türkiye']],
  ['300110', 'Yağlık Ayçiçek Tohumu', 'Yağlı Tohum', 'Ayçiçek', 'Yağlık Ayçiçek', 'Standart', 'Dökme', 0.52, ['Romanya', 'Rusya', 'Türkiye']],
  ['300120', 'Çerezlik Ayçiçek', 'Yağlı Tohum', 'Ayçiçek', 'Çerezlik Ayçiçek', 'İri tane', 'Elenmiş', 0.94, ['Türkiye', 'ABD']],
  ['300210', 'Keten Tohumu', 'Yağlı Tohum', 'Keten', 'Keten Tohumu', 'Kahverengi', 'Standart', 0.78, ['Kanada', 'Kazakistan']],
  ['300310', 'Kanola Tohumu', 'Yağlı Tohum', 'Kanola', 'Kanola', 'Standart', 'Dökme', 0.55, ['Kanada', 'Avustralya']],
  ['300410', 'Soya Fasulyesi', 'Yağlı Tohum', 'Soya', 'Soya', "GDO'suz", 'Dökme', 0.47, ['ABD', 'Kanada']],
]
// Yaşlandırma hesabına girmeyen kalemler (yalnız ham veride ve Stok Durumu'nda): idari stok 8, tohumluk T ile başlar.
export const NON_STOCK = [
  ['800010', 'PP Çuval 50 kg', 'Sarf', 'Ambalaj', 'Ambalaj', 'Çuval', '50 kg', 0.11, ['Türkiye']],
  ['800020', 'Big Bag 1000 kg', 'Sarf', 'Ambalaj', 'Ambalaj', 'Big Bag', '1000 kg', 3.4, ['Türkiye']],
]
export const SEEDS = [
  ['T10110', 'Sertifikalı Buğday Tohumu', 'Tohumluk', 'Tohum', 'Buğday Tohumu', 'Sertifikalı', 'Orijinal', 0.61, ['Türkiye']],
  ['T10210', 'Sertifikalı Nohut Tohumu', 'Tohumluk', 'Tohum', 'Nohut Tohumu', 'Sertifikalı', '1. döl', 1.48, ['Türkiye']],
  ['T10310', 'Hibrit Ayçiçek Tohumu', 'Tohumluk', 'Tohum', 'Ayçiçek Tohumu', 'Hibrit', 'F1', 7.9, ['Türkiye', 'Romanya']],
]
export const PRODUCT_NAMES = new Map(PRODUCTS.map((p) => [p[0], p[1]]))

// ── Tesisler: [kod, ad, şirket, ağırlık, yaş eğilimi, ambarlar, ürün grupları] ──
// Ambar: [kod, ad]. Kodlar uygulamanın şehir/ülke tablolarına oturur.
const FACILITIES = [
  ['TRY-MRS', 'Mersin Bakliyat Tesisi', 'DNSG', 1.6, 0.9, [['MRS-01', 'Mersin Ana Ambar'], ['MRS-02', 'Mersin Liman Ambarı'], ['MRS-TR', 'Mersin Transit Ambar']], ['Bakliyat']],
  ['TRY-IST', 'İstanbul Paketleme Tesisi', 'TAND', 0.8, 0.7, [['IST-01', 'Tuzla Paketleme Ambarı'], ['IST-02', 'Tuzla Mamul Ambarı']], ['Bakliyat', 'Hububat']],
  ['TRY-GZT', 'Gaziantep Bulgur Tesisi', 'TAND', 1.0, 1.0, [['GZT-01', 'Gaziantep Hammadde Ambarı'], ['GZT-02', 'Gaziantep Mamul Ambarı'], ['GZT-FK', 'Gaziantep Fark Ambarı']], ['Hububat', 'Bakliyat']],
  ['TRY-BND', 'Bandırma Hububat Tesisi', 'TAND', 1.1, 1.15, [['BND-01', 'Bandırma Silo 1'], ['BND-02', 'Bandırma Silo 2']], ['Hububat', 'Yağlı Tohum']],
  ['TRY-CRM', 'Çorum Nohut Tesisi', 'DNSG', 0.7, 1.2, [['CRM-01', 'Çorum Ana Ambar'], ['CRM-02', 'Çorum Eleme Ambarı']], ['Bakliyat']],
  ['YLD-KON', 'Konya Hububat Tesisi', 'TAND', 1.3, 1.05, [['KON-01', 'Konya Silo Sahası'], ['KON-02', 'Konya Çelik Silo']], ['Hububat']],
  ['YLD-TKD', 'Tekirdağ Ayçiçek Tesisi', 'TSHY', 0.9, 0.85, [['TKD-01', 'Tekirdağ Tohum Ambarı'], ['TKD-02', 'Tekirdağ Kurutma Ambarı']], ['Yağlı Tohum']],
  ['YLD-MUS', 'Muş Mercimek Tesisi', 'DNSG', 0.5, 1.35, [['MUS-01', 'Muş Ana Ambar']], ['Bakliyat']],
  ['IZM-FSN', 'İzmir Fason Paketleme', 'TAND', 0.45, 0.8, [['IZF-01', 'İzmir Fason Ambar']], ['Bakliyat', 'Hububat']],
  ['KON-FSN', 'Konya Fason Değirmen', 'TAND', 0.4, 1.1, [['KNF-01', 'Konya Fason Ambar']], ['Hububat']],
  ['ADN-LIS', 'Adana Lisanslı Depo', 'TAND', 0.7, 1.45, [['ADN-01', 'Adana Lisanslı Depo A'], ['ADN-02', 'Adana Lisanslı Depo B']], ['Hububat', 'Yağlı Tohum']],
  ['SMS-ANT', 'Samsun Antrepo', 'DNSG', 0.45, 1.25, [['SMS-01', 'Samsun Antrepo Ambarı']], ['Bakliyat', 'Hububat']],
  ['DTC', 'Dış Ticaret Liman Stoku', 'TAND', 0.9, 0.75, [['DTC-01', 'Ambarlı Liman Sahası'], ['DTC-TR', 'Dış Ticaret Transit']], ['Bakliyat', 'Hububat', 'Yağlı Tohum']],
  ['NOLA5', 'New Orleans, LA - Gulf Grain Terminal', 'SRUS', 0.9, 0.8, [['NOL-01', 'Gulf Terminal Bay 1'], ['NOL-02', 'Gulf Terminal Bay 2']], ['Hububat', 'Yağlı Tohum']],
  ['LONGB', 'Long Beach, CA - Pacific Bulk Yard', 'SRUS', 0.5, 0.95, [['LGB-01', 'Pacific Bulk Yard']], ['Bakliyat', 'Yağlı Tohum']],
  ['VANC', 'Vancouver, BC - Westport Elevator', 'SRCA', 1.0, 0.7, [['VAN-01', 'Westport Elevator A'], ['VAN-02', 'Westport Elevator B']], ['Bakliyat', 'Yağlı Tohum']],
  ['REG', 'Regina, SK - Prairie Pulse Plant', 'SRCA', 1.1, 0.85, [['REG-01', 'Prairie Plant Bin 1'], ['REG-02', 'Prairie Plant Bin 2']], ['Bakliyat']],
  ['ANTW', 'Antwerp Scheldt Warehouse', 'SUHO', 0.45, 1.0, [['ANT-01', 'Scheldt Warehouse']], ['Bakliyat', 'Yağlı Tohum']],
  ['GBI', 'Galați Bulk Silo Romania', 'SUHO', 0.55, 1.1, [['GBI-01', 'Galați Silo']], ['Hububat', 'Yağlı Tohum']],
  ['ERB', 'Erbil Distribution Center Iraq', 'MESQ', 0.55, 1.5, [['ERB-01', 'Erbil Dağıtım Ambarı']], ['Bakliyat', 'Hububat']],
  ['BSR', 'Basra Port Warehouse Iraq', 'MESQ', 0.4, 1.3, [['BSR-01', 'Basra Liman Ambarı']], ['Hububat']],
  ['GHANA', 'Tema Port Warehouse Ghana', 'GANA', 0.4, 1.6, [['GHA-01', 'Tema Liman Ambarı']], ['Bakliyat', 'Hububat']],
]

const PACKS = ['Big Bag 1000 kg', 'PP Çuval 50 kg', 'Dökme', 'PP Çuval 25 kg']
const CUSTOMS = ['Serbest Dolaşım', 'Antrepo', 'DİR']
const TRY_PER_USD = 41.6

// Yaş (FIFO gün) — çoğu taze, bir kuyruk riskli/kritik; tesis eğilimiyle ölçeklenir
function ageFor(key, bias) {
  const u = rnd(key + ':age')
  let d
  if (u < 0.5) d = between(4, 60, key + ':a1')
  else if (u < 0.8) d = between(60, 180, key + ':a2')
  else if (u < 0.94) d = between(180, 365, key + ':a3')
  else d = between(365, 560, key + ':a4')
  return Math.max(1, Math.round(d * bias))
}

let SNAPSHOT = null

/** Güncel stok anlık görüntüsü: Dataverse kayıt biçiminde (ham alanlar + trader bilgisi). */
export function buildRawRecords() {
  if (SNAPSHOT) return SNAPSHOT
  const today = new Date()
  const reportDate = `${iso(today)}T00:00:00Z`
  const records = []
  let seq = 0
  for (const [site, siteName, comp, weight, bias, whs, groups] of FACILITIES) {
    const prods = PRODUCTS.filter((p) => groups.includes(p[2]))
    for (const [wh, whName] of whs) {
      const isSide = /transit|fark/i.test(whName)
      const n = isSide ? 3 : Math.max(4, Math.round(prods.length * between(0.45, 0.8, wh)))
      const chosen = [...prods].sort((a, b) => rnd(wh + a[0]) - rnd(wh + b[0])).slice(0, n)
      for (const p of chosen) {
        const lots = isSide ? 1 : 1 + Math.floor(rnd(wh + p[0] + ':lots') * 3)
        for (let l = 0; l < lots; l++) {
          const key = `${wh}|${p[0]}|${l}`
          seq++
          const bulk = p[2] === 'Hububat' ? 2.4 : p[2] === 'Yağlı Tohum' ? 1.5 : 1
          const qty = Math.round((isSide ? between(8, 60, key) : between(25, 420, key)) * 1000 * weight * bulk / 10) * 10
          const fifo = ageFor(key, bias)
          const lifo = Math.max(1, Math.round(fifo * between(0.45, 0.85, key + ':l')))
          const weav = Math.round(((fifo + lifo) / 2) * 100) / 100
          const prodFifo = Math.max(1, Math.round(fifo * between(0.6, 0.95, key + ':pf')))
          const usd = Math.round(p[7] * between(0.93, 1.08, key + ':p') * 10000) / 10000
          const origin = pick(p[8], key + ':o')
          const trader = pick(ACTIVE_TRADERS, key + ':t')
          const projid = `PRJ-${String(today.getFullYear()).slice(2)}-${String(100 + (hashStr(trader.traderid + p[0]) % 900)).padStart(3, '0')}`
          records.push(makeRecord({
            comp, item: p, qty, site, siteName, wh, whName, fifo, lifo, weav, prodFifo, usd, origin, projid, trader, reportDate, seq,
            pack: pick(PACKS, key + ':pk'), customs: site.startsWith('TRY-') || site.startsWith('YLD-') ? 'Serbest Dolaşım' : pick(CUSTOMS, key + ':c'),
          }))
        }
      }
    }
  }
  // Ambalaj sarf kalemleri (madde kodu 8 → yaşlandırma panolarına girmez)
  for (const [site, siteName, comp, , , whs] of FACILITIES.slice(0, 6)) {
    for (const p of NON_STOCK) {
      const key = `${site}|${p[0]}`
      seq++
      records.push(makeRecord({
        comp, item: p, qty: Math.round(between(2, 18, key) * 1000), site, siteName, wh: whs[0][0], whName: whs[0][1],
        fifo: Math.round(between(20, 140, key + ':f')), lifo: 10, weav: 40, prodFifo: 30, usd: p[7], origin: 'Türkiye',
        projid: '', trader: null, reportDate, seq, pack: '-', customs: 'Serbest Dolaşım',
      }))
    }
  }
  // Tohumluk (madde kodu T → yaşlandırma panolarına girmez)
  for (const [site, siteName, comp, , , whs] of FACILITIES.filter((f) => ['YLD-TKD', 'YLD-KON'].includes(f[0]))) {
    for (const p of SEEDS) {
      const key = `${site}|${p[0]}`
      const trader = pick(ACTIVE_TRADERS, key + ':t')
      seq++
      records.push(makeRecord({
        comp, item: p, qty: Math.round(between(30, 160, key)) * 1000, site, siteName, wh: whs[0][0], whName: whs[0][1],
        fifo: Math.round(between(15, 110, key + ':f')), lifo: 8, weav: 34, prodFifo: 24, usd: p[7], origin: pick(p[8], key + ':o'),
        projid: `PRJ-${String(today.getFullYear()).slice(2)}-T${String(hashStr(key) % 90 + 10)}`, trader, reportDate, seq, pack: 'PP Çuval 50 kg', customs: 'Serbest Dolaşım',
      }))
    }
  }
  SNAPSHOT = { records, reportDate }
  return SNAPSHOT
}

function makeRecord(o) {
  const { item: p } = o
  const trader = o.trader
  const main = trader ? TRADER_BY_ID.get(trader.maintraderid) : null
  const tryPrice = Math.round(o.usd * TRY_PER_USD * 100) / 100
  return {
    mserp_companyid: o.comp,
    mserp_companyname: COMPANIES[o.comp],
    mserp_itemid: p[0],
    mserp_itemname: p[1],
    mserp_product: `${p[0]} ${p[1]}`,
    mserp_inventcolorid: o.origin,
    mserp_sfilotid: `LOT-${String(o.seq).padStart(5, '0')}`,
    mserp_inventdimension1: o.pack,
    mserp_inventsizeid: o.customs,
    mserp_qty: o.qty,
    mserp_inventsiteid: o.site,
    mserp_inventsitename: o.siteName,
    mserp_inventlocationid: o.wh,
    mserp_inventlocationname: o.whName,
    mserp_inventbatchid: `PRT-${String(hashStr(o.wh + o.seq) % 90000 + 10000)}`,
    mserp_vesselassignmentid: '',
    mserp_etgproductlevel01name: p[2],
    mserp_etgproductlevel02name: p[3],
    mserp_etgproductlevel03name: p[4],
    mserp_etgproductlevel04name: p[5],
    mserp_pricemst: tryPrice,
    mserp_pricesec: o.usd,
    mserp_purchpricemst: Math.round(tryPrice * 0.96 * 100) / 100,
    mserp_purchpricesec: Math.round(o.usd * 0.96 * 10000) / 10000,
    mserp_closingpricemst: tryPrice,
    mserp_closingpricesec: o.usd,
    mserp_amountmst: Math.round(o.qty * tryPrice * 100) / 100,
    mserp_amountsec: Math.round(o.qty * o.usd * 100) / 100,
    mserp_purchweav: o.weav,
    mserp_purchfifo: o.fifo,
    mserp_purchlifo: o.lifo,
    mserp_prodweav: Math.round((o.prodFifo + o.lifo) / 2),
    mserp_prodfifo: o.prodFifo,
    mserp_prodlifo: Math.max(1, Math.round(o.lifo * 0.8)),
    mserp_inventdimension2: o.projid,
    mserp_headerreportdate: o.reportDate,
    versionnumber: 4100000 + o.seq,
    mserp_traderid: trader ? trader.traderid : '',
    mserp_maintraderid: main ? main.traderid : '',
    mserp_tradername: trader ? trader.name : '',
    mserp_maintradername: main ? main.name : '',
  }
}

/** Proje → trader eşlemesi (gerçek akıştaki proje master'ın karşılığı). */
export function projectTraderMap() {
  const m = new Map()
  for (const r of buildRawRecords().records) {
    if (r.mserp_inventdimension2 && !m.has(r.mserp_inventdimension2)) {
      m.set(r.mserp_inventdimension2, { trader: r.mserp_traderid, mainTrader: r.mserp_maintraderid })
    }
  }
  return m
}

// ── KPI trendi: haftalık anlık görüntüler (2025-01-01'den bugüne) ──
// Değer, bugünkü filtreli stoktan geriye doğru yumuşak bir eğriyle türetilir; son nokta bugünle aynı.
export function snapshotDates() {
  const out = []
  const end = new Date(); end.setUTCHours(0, 0, 0, 0)
  const d = new Date(Date.UTC(2025, 0, 1))
  while (d < end) { out.push(iso(d)); d.setUTCDate(d.getUTCDate() + 7) }
  out.push(iso(end))
  return out
}
// Hasat dönemine göre stok mevsimselliği (Ağu-Eki dolu, Mayıs-Haz düşük)
export function stockFactor(dateIso, metric) {
  const d = new Date(dateIso + 'T00:00:00Z')
  const now = new Date()
  const months = (now - d) / (30.44 * 86400000)
  const season = (m) => 1 + 0.14 * Math.cos(((m - 8.5) / 12) * 2 * Math.PI)
  const mNow = now.getUTCMonth() + now.getUTCDate() / 31
  const mD = d.getUTCMonth() + d.getUTCDate() / 31
  const noise = (rnd(metric + dateIso) - 0.5) * 0.05
  const trend = 1 - months * 0.006
  return Math.max(0.5, (season(mD) / season(mNow)) * trend + noise * Math.min(1, months))
}
