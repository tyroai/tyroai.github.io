// tyro Stock demo veri seti — TAMAMEN KURGUSAL (dünyası: demoWorld.js).
// Ürünler, tesisler, sorumlular ve rakamlar uydurmadır. Buradaki ana set boya ve yapı kimyasallarıdır; öteki altı sektörün
// ürün ve tesisleri demoSets.js'ten gelir, aynı üreticiden geçer. Üretim tohumlu (deterministik):
// her yüklemede aynı stok çıkar; tarihler "bugün"e göre kurulur.
import { ME, person } from '@tyro/world/people.js'
import { SECTOR, SET_ID, MEASURE } from './demoSets'
import { COMPANIES, TRY_PER_USD } from './demoWorld'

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

// ── Oturum: demo kullanıcısı ortak kadrodan ──
export const DEMO_ACCOUNT = { homeAccountId: 'demo-omer', localAccountId: 'demo-omer', name: ME.name, username: ME.mail, title: ME.role, photo: ME.photo }

// ── Şirketler ve kur ──
export { COMPANIES };

// ── Sorumlular: kategori müdürü → ürün sorumluları ──
// Kişiler ortak kadrodan (`packages/tyro-world/src/people.js`), bağ oradakiyle aynı: Ömer'e ve Tuna'ya kendi satış
// ekipleri, Mert'e kendi planlama ve satın alma uzmanları bağlı. Kod yalnız ERP alanlarında görünür; kişi değişse de
// kod değişmez, rakamlar koddan türer.
const TEAMS = [
  ['KM-1', ME.name, ['US-11', 'Zeynep Acar'], ['US-12', 'Kaan Özdemir'], ['US-13', 'Derya Çelik']],
  ['KM-2', 'Tuna Erdoğan', ['US-21', 'Umut Keskin'], ['US-22', 'Sinem Varol'], ['US-23', 'Ferit Gökçe']],
  ['KM-3', 'Mert Aksoy', ['US-31', 'Seda Önal'], ['US-32', 'Tülin Erez']],
]
const inTeam = (traderid, name, maintraderid) => ({ traderid, name: person(name)?.name ?? name, maintraderid })
export const TRADERS = [
  ...TEAMS.map(([id, name]) => inTeam(id, name, id)),
  ...TEAMS.flatMap(([id, , ...own]) => own.map(([k, name]) => inTeam(k, name, id))),
]
/** Ürün ailesi → sorumlusu */
const MAIN_OWNER = {
  'İç Cephe': 'US-11', Tavan: 'US-11', 'Dış Cephe': 'US-12', 'Ahşap ve Metal': 'US-13', 'Yapıştırıcı': 'US-21', 'Derz Dolgusu': 'US-21', 'Su Yalıtımı': 'US-22',
  'Isı Yalıtımı': 'US-22', Zemin: 'US-23', Pigment: 'US-31', 'Bağlayıcı': 'US-31', Dolgu: 'US-32', 'Çimento': 'US-32', 'Katkı': 'US-31',
};
/** Sektör setlerinde aileler grubun sorumlularına sırayla dağılır */
const TEAM_OF = [['US-11', 'US-12', 'US-13'], ['US-21', 'US-22', 'US-23'], ['US-31', 'US-32']]
const sectorOwner = () => Object.fromEntries(SECTOR.l1.flatMap((l1, g) => [...new Set(SECTOR.products.filter((p) => p[2] === l1).map((p) => p[3]))].map((l2, i) => [l2, TEAM_OF[g][i % TEAM_OF[g].length]])))
const OWNER = SECTOR ? sectorOwner() : MAIN_OWNER
const TRADER_BY_ID = new Map(TRADERS.map((t) => [t.traderid, t]))
const ACTIVE_TRADERS = TRADERS.filter((t) => t.traderid !== t.maintraderid)
/** Lotların çoğu ailenin sorumlusunda, birkaçı aynı müdürün öteki sorumlusunda */
function ownerOf(p, key) {
  const own = TRADER_BY_ID.get(OWNER[p[3]]) || pick(ACTIVE_TRADERS, p[0])
  return rnd(key + ':own') < 0.86 ? own : pick(ACTIVE_TRADERS.filter((t) => t.maintraderid === own.maintraderid), key + ':t')
}

// ── Ürün kataloğu: [kod, ad, L1, L2, L3, L4, L5, $/kg, menşeler, hacim çarpanı] ──
export const PRODUCTS = SECTOR?.products ?? [
  ['110110', 'İç Cephe Boyası Mat Beyaz', 'Boya', 'İç Cephe', 'Su Bazlı', 'Mat', 'Beyaz', 1.55, ['Türkiye', 'İspanya'], 0.9],
  ['110120', 'İç Cephe Boyası İpek Mat', 'Boya', 'İç Cephe', 'Su Bazlı', 'İpek Mat', 'Renkli', 1.92, ['Türkiye', 'İtalya'], 0.7],
  ['110130', 'Silinebilir İç Cephe Boyası', 'Boya', 'İç Cephe', 'Su Bazlı', 'Yarı Mat', 'Renkli', 2.2, ['Türkiye', 'İtalya'], 0.55],
  ['110210', 'Tavan Boyası', 'Boya', 'Tavan', 'Su Bazlı', 'Mat', 'Beyaz', 0.98, ['Türkiye'], 0.8],
  ['120110', 'Silikonlu Dış Cephe Boyası', 'Boya', 'Dış Cephe', 'Silikonlu', 'Mat', 'Beyaz', 2.35, ['Türkiye', 'İspanya'], 0.65],
  ['120120', 'Akrilik Dış Cephe Boyası', 'Boya', 'Dış Cephe', 'Akrilik', 'Mat', 'Renkli', 2.05, ['Türkiye', 'İspanya'], 0.7],
  ['120210', 'Grenli Dış Cephe Kaplaması', 'Boya', 'Dış Cephe', 'Kaplama', 'Grenli', 'Beyaz', 1.1, ['Türkiye', 'Polonya'], 0.95],
  ['130110', 'Sentetik Parlak Boya', 'Boya', 'Ahşap ve Metal', 'Solvent Bazlı', 'Parlak', 'Beyaz', 2.6, ['Türkiye'], 0.35],
  ['130120', 'Su Bazlı Ahşap Verniği', 'Boya', 'Ahşap ve Metal', 'Vernik', 'Yarı Mat', 'Şeffaf', 3.4, ['İtalya', 'Türkiye'], 0.22],
  ['130210', 'Antipas Astar', 'Boya', 'Ahşap ve Metal', 'Astar', 'Mat', 'Gri', 1.75, ['Türkiye'], 0.4],
  ['210110', 'Seramik Yapıştırıcısı C2TE', 'Yapı Kimyasalı', 'Yapıştırıcı', 'Çimento Esaslı', 'C2TE', 'Gri', 0.24, ['Türkiye', 'Polonya'], 2.4],
  ['210120', 'Esnek Yapıştırıcı C2TE S1', 'Yapı Kimyasalı', 'Yapıştırıcı', 'Çimento Esaslı', 'C2TE S1', 'Beyaz', 0.46, ['Türkiye', 'İtalya'], 1.5],
  ['210130', 'Fayans Yapıştırıcısı C1T', 'Yapı Kimyasalı', 'Yapıştırıcı', 'Çimento Esaslı', 'C1T', 'Gri', 0.16, ['Türkiye', 'Özbekistan'], 2.6],
  ['210210', 'Epoksi Yapıştırıcı R2T', 'Yapı Kimyasalı', 'Yapıştırıcı', 'Reçine Esaslı', 'R2T', 'Beyaz', 4.1, ['İtalya'], 0.12],
  ['220110', 'Silikonlu Derz Dolgusu', 'Yapı Kimyasalı', 'Derz Dolgusu', 'Çimento Esaslı', 'CG2', 'Renkli', 0.72, ['Türkiye', 'İtalya'], 0.7],
  ['230110', 'Çimento Esaslı Su Yalıtımı', 'Yapı Kimyasalı', 'Su Yalıtımı', 'Sürme', 'İki Bileşenli', 'Gri', 0.88, ['Türkiye', 'Fas'], 0.9],
  ['230120', 'Poliüretan Su Yalıtımı', 'Yapı Kimyasalı', 'Su Yalıtımı', 'Sürme', 'Tek Bileşenli', 'Gri', 3.1, ['Türkiye', 'Almanya'], 0.18],
  ['240110', 'Isı Yalıtım Levha Yapıştırıcısı', 'Yapı Kimyasalı', 'Isı Yalıtımı', 'Mantolama Harcı', 'Yapıştırma', 'Gri', 0.15, ['Türkiye', 'Polonya'], 2.1],
  ['240120', 'Isı Yalıtım Levha Sıvası', 'Yapı Kimyasalı', 'Isı Yalıtımı', 'Mantolama Harcı', 'Sıva', 'Beyaz', 0.19, ['Türkiye', 'Polonya'], 1.9],
  ['250110', 'Kendinden Yayılan Şap', 'Yapı Kimyasalı', 'Zemin', 'Şap', '5–30 mm', 'Gri', 0.31, ['Türkiye', 'Polonya'], 1.4],
  ['250210', 'Epoksi Zemin Kaplaması', 'Yapı Kimyasalı', 'Zemin', 'Kaplama', 'İki Bileşenli', 'Gri', 3.7, ['Türkiye', 'İtalya'], 0.16],
  ['310110', 'Titanyum Dioksit Rutil', 'Hammadde', 'Pigment', 'Beyaz Pigment', 'Rutil', 'Toz', 2.65, ['Güney Kore', 'Çin', 'Almanya'], 0.5],
  ['310210', 'Demir Oksit Kırmızı', 'Hammadde', 'Pigment', 'Renk Pigmenti', 'Demir Oksit', 'Toz', 1.35, ['Çin', 'Almanya'], 0.2],
  ['320110', 'Stiren Akrilik Emülsiyon', 'Hammadde', 'Bağlayıcı', 'Emülsiyon', 'Stiren Akrilik', '%50 katı', 1.22, ['Türkiye', 'İspanya', 'İtalya'], 0.8],
  ['320120', 'Saf Akrilik Emülsiyon', 'Hammadde', 'Bağlayıcı', 'Emülsiyon', 'Saf Akrilik', '%50 katı', 1.78, ['Almanya', 'Fransa'], 0.45],
  ['320210', 'Yeniden Dağılabilir Toz Polimer', 'Hammadde', 'Bağlayıcı', 'Toz Polimer', 'VAE', 'Toz', 2.3, ['Güney Kore', 'Almanya'], 0.28],
  ['330110', 'Mikronize Kalsit 5 µm', 'Hammadde', 'Dolgu', 'Kalsit', '5 µm', 'Kaplamasız', 0.075, ['Türkiye'], 3],
  ['330120', 'Kuvars Kumu 0,1–0,4 mm', 'Hammadde', 'Dolgu', 'Kuvars', '0,1–0,4 mm', 'Kurutulmuş', 0.038, ['Türkiye', 'Polonya'], 3.2],
  ['330210', 'Beyaz Çimento 52,5 R', 'Hammadde', 'Çimento', 'Beyaz Çimento', '52,5 R', 'Dökme', 0.16, ['Türkiye', 'Mısır'], 2.5],
  ['340110', 'Selüloz Eteri HPMC', 'Hammadde', 'Katkı', 'Kıvamlaştırıcı', 'HPMC', 'Toz', 5.2, ['Güney Kore', 'Hindistan', 'Japonya'], 0.09],
]
// Yaşlandırma hesabına girmeyen kalemler (yalnız ham veride ve Stok Durumu'nda): sarf 8, numune T ile başlar.
export const NON_STOCK = SECTOR?.spare ?? [
  ['800010', 'Plastik Kova 15 L', 'Sarf', 'Ambalaj', 'Kova', '15 L', 'Kulplu', 0.92, ['Türkiye']],
  ['800020', 'Kraft Torba 25 kg', 'Sarf', 'Ambalaj', 'Torba', '25 kg', 'Üç kat', 0.21, ['Türkiye']],
]
export const SEEDS = SECTOR?.samples ?? [
  ['T10110', 'Renk Numunesi İç Cephe 1 kg', 'Numune', 'Boya Numunesi', 'Renk Numunesi', 'İç Cephe', '1 kg', 2.4, ['Türkiye']],
  ['T10210', 'Deneme Üretimi Esnek Yapıştırıcı', 'Numune', 'Deneme Üretimi', 'Yapıştırıcı', 'C2TE S1', '5 kg', 0.6, ['Türkiye']],
  ['T10310', 'Deneme Üretimi Su Yalıtımı', 'Numune', 'Deneme Üretimi', 'Su Yalıtımı', 'İki Bileşenli', '10 kg', 1.1, ['Türkiye', 'İtalya']],
]
export const PRODUCT_NAMES = new Map(PRODUCTS.map((p) => [p[0], p[1]]))

// ── Tesisler: [kod, ad, şirket, ağırlık, yaş eğilimi, ambarlar, ürün grupları] ── (kodun dili: demoWorld.js)
const MAIN_FACILITIES = [
  ['TR41.01', 'Kocaeli Boya Fabrikası', 'TYBO', 1.6, 0.7, [['K1', 'Kocaeli Mamul Ambarı'], ['K2', 'Kocaeli Hammadde Ambarı'], ['KT', 'Kocaeli Transit Ambar']], ['Boya', 'Hammadde']],
  ['TR41.G1', 'Kocaeli Gümrüklü Saha', 'TYBO', 0.8, 0.8, [['G1', 'Gümrüklü Hammadde Sahası'], ['GT', 'Gümrük Transit']], ['Hammadde']],
  ['TR45.01', 'Manisa Boya Fabrikası', 'TYBO', 1.1, 0.85, [['M1', 'Manisa Mamul Ambarı'], ['M2', 'Manisa Renk Ambarı']], ['Boya']],
  ['TR64.F1', 'Uşak Fason Dolum', 'TYBO', 0.45, 0.95, [['U1', 'Uşak Fason Ambar']], ['Boya']],
  ['TR38.01', 'Kayseri Harç Fabrikası', 'TYYK', 1.5, 0.9, [['Y1', 'Kayseri Torba Ambarı'], ['Y2', 'Kayseri Silo Sahası'], ['YF', 'Kayseri Fark Ambarı']], ['Yapı Kimyasalı', 'Hammadde']],
  ['TR03.01', 'Afyonkarahisar Mineral Tesisi', 'TYYK', 1.2, 1.15, [['A1', 'Afyonkarahisar Mineral Sahası']], ['Hammadde']],
  ['TR17.F1', 'Çanakkale Fason Harç', 'TYYK', 0.55, 1, [['C1', 'Çanakkale Fason Ambar']], ['Yapı Kimyasalı']],
  ['TR81.01', 'Düzce Yalıtım Fabrikası', 'TYIZ', 1, 0.8, [['D1', 'Düzce Ana Ambar'], ['D2', 'Düzce Sevk Ambarı']], ['Yapı Kimyasalı']],
  ['TR20.01', 'Denizli Yalıtım Tesisi', 'TYIZ', 0.7, 1.05, [['Z1', 'Denizli Ana Ambar']], ['Yapı Kimyasalı', 'Hammadde']],
  ['TR07.D1', 'Antalya Bölge Deposu', 'TYLJ', 0.75, 1.1, [['N1', 'Antalya Depo A'], ['N2', 'Antalya Depo B']], ['Boya', 'Yapı Kimyasalı']],
  ['TR58.D1', 'Sivas Bölge Deposu', 'TYLJ', 0.45, 1.35, [['S1', 'Sivas Depo']], ['Boya', 'Yapı Kimyasalı']],
  ['TR23.D1', 'Elazığ Bölge Deposu', 'TYLJ', 0.4, 1.5, [['E1', 'Elazığ Depo']], ['Boya', 'Yapı Kimyasalı']],
  ['TR25.D1', 'Erzurum Bölge Deposu', 'TYLJ', 0.3, 1.8, [['R1', 'Erzurum Depo']], ['Boya', 'Yapı Kimyasalı']],
  ['IT.01', 'Modena Renk Merkezi', 'TYIT', 0.9, 0.75, [['MO1', 'Modena Mamul Ambarı'], ['MO2', 'Modena Reçine Ambarı']], ['Boya', 'Hammadde']],
  ['IT.D1', 'Cenova Liman Deposu', 'TYIT', 0.5, 1.2, [['GE1', 'Cenova Liman Deposu']], ['Hammadde']],
  ['ES.01', 'Valensiya Boya Fabrikası', 'TYES', 0.95, 0.8, [['VA1', 'Valensiya Mamul Ambarı']], ['Boya', 'Hammadde']],
  ['PL.01', 'Łódź Harç Fabrikası', 'TYPL', 1.05, 0.9, [['LO1', 'Łódź Torba Ambarı'], ['LO2', 'Łódź Silo Sahası']], ['Yapı Kimyasalı', 'Hammadde']],
  ['PL.D1', 'Gdańsk Liman Deposu', 'TYPL', 0.4, 1.3, [['GD1', 'Gdańsk Depo']], ['Boya', 'Yapı Kimyasalı']],
  ['MA.01', 'Kazablanka Yalıtım Tesisi', 'TYFA', 0.65, 1.25, [['CA1', 'Kazablanka Ana Ambar']], ['Yapı Kimyasalı']],
  ['UZ.01', 'Taşkent Harç Tesisi', 'TYUZ', 0.7, 1.4, [['TA1', 'Taşkent Ana Ambar']], ['Yapı Kimyasalı', 'Hammadde']],
  ['UZ.D1', 'Semerkant Bölge Deposu', 'TYUZ', 0.35, 1.65, [['SE1', 'Semerkant Depo']], ['Boya', 'Yapı Kimyasalı']],
]

const MAIN_L1 = ['Boya', 'Yapı Kimyasalı', 'Hammadde']
/** Ambarın sektördeki adı; burada yoksa (bölge ve liman depoları) ana setteki adı kalır */
const SECTOR_WH = (raw) => ({
  K1: 'Mamul Ambarı', K2: `${raw} Ambarı`, KT: 'Transit Ambar', G1: `Gümrüklü ${raw} Sahası`, GT: 'Gümrük Transit', M1: 'Mamul Ambarı', M2: 'Sevk Ambarı', U1: 'Fason Ambar', Y1: 'Mamul Ambarı', Y2: `${raw} Sahası`, YF: 'Fark Ambarı',
  A1: `${raw} Ambarı`, C1: 'Fason Ambar', MO1: 'Mamul Ambarı', MO2: `${raw} Ambarı`, LO1: 'Mamul Ambarı', LO2: `${raw} Sahası`, VA1: 'Mamul Ambarı',
})
/** Sektörün tesisleri: aynı yerler, sektörün işi; ağırlık ve yaş eğilimi sete göre oynar. Gümrüklü saha ile depoların adı aynıdır. */
function sectorFacilities() {
  const jobs = [...SECTOR.plants], wh = SECTOR_WH(SECTOR.raw)
  return MAIN_FACILITIES.map(([site, name, co, weight, bias, whs, groups]) => {
    const city = name.split(' ')[0], key = `${SET_ID}|${site}`, plain = /\.[DG]/.test(site)
    return [site, plain ? name : `${city} ${jobs.shift()}`, co, weight * between(0.7, 1.4, `${key}:w`), bias * SECTOR.age * between(0.78, 1.3, `${key}:b`),
      whs.map(([id, n]) => [id, wh[id] ? (id[0] === 'G' ? wh[id] : `${city} ${wh[id]}`) : n]), groups.map((g) => SECTOR.l1[MAIN_L1.indexOf(g)])]
  })
}
const FACILITIES = SECTOR ? sectorFacilities() : MAIN_FACILITIES

const PACKS = SECTOR?.packs ?? { Boya: ['Kova 15 L', 'Kova 7,5 L', 'Teneke 2,5 L'], 'Yapı Kimyasalı': ['Kraft Torba 25 kg', 'Kraft Torba 20 kg'], Hammadde: ['Big Bag 1000 kg', 'IBC 1000 L', 'Varil 200 L'] }
const CUSTOMS = ['Serbest Dolaşım', 'Antrepo', 'DİR']
/** Parti kodu üretim ayını taşır: B2611-4027 */
export function batchCode(daysAgo, key) {
  const d = new Date(Date.now() - daysAgo * 86400000)
  return `B${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}-${hashStr(key) % 9000 + 1000}`
}
/** Partinin geldiği yılın son iki hanesi */
const yearOf = (daysAgo) => String(new Date(Date.now() - daysAgo * 86400000).getUTCFullYear()).slice(2)

// Yaş (FIFO gün) — çoğu taze, bir kuyruk riskli/kritik; tesis eğilimiyle ölçeklenir
function ageFor(key, bias) {
  const u = rnd(key + ':age')
  let d
  if (u < 0.5) d = between(4, 60, key + ':a1')
  else if (u < 0.8) d = between(60, 180, key + ':a2')
  else if (u < 0.94) d = between(180, 365, key + ':a3')
  // Çabuk dönen sektörde de (gıda, ilaç) unutulmuş birkaç parti bulunur: en eski dilim tesis eğilimiyle tamamen gençleşmez
  else d = between(365, 560, key + ':a4') * (SECTOR ? Math.max(bias, 0.8) / bias : 1)
  return Math.max(1, Math.round(d * bias))
}

let SNAPSHOT = null

/** Güncel stok anlık görüntüsü: Dataverse kayıt biçiminde (ham alanlar + sorumlu bilgisi). */
export function buildRawRecords() {
  if (SNAPSHOT) return SNAPSHOT
  const today = new Date()
  const reportDate = `${iso(new Date(today.getTime() - today.getTimezoneOffset() * 60000))}T00:00:00Z` // yerel gün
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
          const raw = (isSide ? between(2, 16, key) : between(6, 118, key)) * 1000 * weight * p[9]
          const qty = MEASURE.code === 'KG' ? Math.max(200, Math.round(raw / 10) * 10) : Math.max(2, Math.round(raw))
          const fifo = ageFor(key, bias)
          const lifo = Math.max(1, Math.round(fifo * between(0.45, 0.85, key + ':l')))
          const weav = Math.round(((fifo + lifo) / 2) * 100) / 100
          const prodFifo = Math.max(1, Math.round(fifo * between(0.6, 0.95, key + ':pf')))
          const usd = Math.round(p[7] * between(0.93, 1.08, key + ':p') * 10000) / 10000
          const origin = pick(p[8], key + ':o')
          const trader = ownerOf(p, key)
          const projid = `P${yearOf(fifo + 20)}-${100 + (hashStr(trader.traderid + p[0] + (l % 2)) % 900)}`
          records.push(makeRecord({
            comp, item: p, qty, site, siteName, wh, whName, fifo, lifo, weav, prodFifo, usd, origin, projid, trader, reportDate, seq,
            pack: pick(PACKS[p[3]] ?? PACKS[p[2]], key + ':pk'), customs: site.includes('.G') ? 'Antrepo' : site.startsWith('TR') ? 'Serbest Dolaşım' : pick(CUSTOMS, key + ':c'),
          }))
        }
      }
    }
  }
  // Sarf: ambalaj kalemleri (madde kodu 8 → yaşlandırma panolarına girmez)
  for (const [site, siteName, comp, , , whs] of FACILITIES.filter((f) => /\.(0|F)/.test(f[0]) && f[0].startsWith('TR')).slice(0, 6)) {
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
  // Numune ve deneme üretimi (madde kodu T → yaşlandırma panolarına girmez)
  for (const [site, siteName, comp, , , whs] of FACILITIES.filter((f) => ['TR41.01', 'TR81.01'].includes(f[0]))) {
    for (const p of SEEDS) {
      const key = `${site}|${p[0]}`
      const trader = pick(ACTIVE_TRADERS, key + ':t')
      seq++
      records.push(makeRecord({
        comp, item: p, qty: Math.round(between(4, 42, key)) * (MEASURE.code === 'KG' ? 100 : 1), site, siteName, wh: whs[0][0], whName: whs[0][1],
        fifo: Math.round(between(15, 110, key + ':f')), lifo: 8, weav: 34, prodFifo: 24, usd: p[7], origin: pick(p[8], key + ':o'),
        projid: `P${yearOf(40)}-N${hashStr(key) % 90 + 10}`, trader, reportDate, seq, pack: 'Numune kutusu', customs: 'Serbest Dolaşım',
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
    mserp_sfilotid: `UE${yearOf(o.fifo)}-${String(o.seq).padStart(4, '0')}`,
    mserp_inventdimension1: o.pack,
    mserp_inventsizeid: o.customs,
    mserp_qty: o.qty,
    mserp_inventsiteid: o.site,
    mserp_inventsitename: o.siteName,
    mserp_inventlocationid: o.wh,
    mserp_inventlocationname: o.whName,
    mserp_inventbatchid: batchCode(o.fifo, o.wh + o.seq),
    mserp_vesselassignmentid: '',
    mserp_extproductlevel01name: p[2],
    mserp_extproductlevel02name: p[3],
    mserp_extproductlevel03name: p[4],
    mserp_extproductlevel04name: p[5],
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
// Mevsim: ana sette yapı sezonu (bahardan önce dolar, yaz sonunda erir), ötekilerde sektörün ilk grubunun zirvesi
export function stockFactor(dateIso, metric) {
  const d = new Date(dateIso + 'T00:00:00Z')
  const now = new Date()
  const months = (now - d) / (30.44 * 86400000)
  const season = (m) => 1 + 0.12 * Math.cos(((m - (SECTOR?.peak[0] ?? 3.4)) / 12) * 2 * Math.PI)
  const mNow = now.getUTCMonth() + now.getUTCDate() / 31
  const mD = d.getUTCMonth() + d.getUTCDate() / 31
  const noise = (rnd(metric + dateIso) - 0.5) * 0.05
  const trend = 1 - months * 0.006
  return Math.max(0.5, (season(mD) / season(mNow)) * trend + noise * Math.min(1, months))
}
