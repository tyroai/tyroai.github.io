// Demo: STOK DURUMU'nun kurgusal ERP'si. Aynı stoktan (demoStockData) herhangi bir günün miktarını üretir:
// bugün yaşlandırma raporuyla aynı satırlar; geçmişte o gün elde olan partiler ve artık tükenmiş eski partiler.
// Rastgelelik kod metninden türer: aynı gün hep aynı raporu verir. Ağ yok.
import { TRADERS, NON_STOCK, PRODUCTS, SEEDS, batchCode, buildRawRecords, hashStr, rnd } from './demoStockData';
import { SECTOR, SPARE_CODE, MEASURE } from './demoSets';
import { COMPANY_LIST, TRY_PER_USD, currencyOf } from './demoWorld';

const DAY = 86_400_000;
const pad = (n, w) => String(n).padStart(w, '0');
const between = (a, b, key) => a + (b - a) * rnd(key);
const pick = (list, key) => list[Math.floor(rnd(key) * list.length)];
const utc = (iso) => Date.parse(`${iso}T00:00:00Z`);
const isoOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`; };
const round = (v, k = 1000) => Math.round(v * k) / k;

export const DEFAULT_COMPANIES = ['TYBO', 'TYYK', 'TYIT', 'TYPL'];
/** Karşılaştırma günü: hazır günlerden en az bir hafta geride olan ilki (ayın ilk günlerinde "geçen ay sonu" dün olurdu) */
export function comparisonDay(today, list) { return (list.find(([, v]) => utc(today) - utc(v) >= 7 * DAY) || list[0])[1]; }

// ── Satıcılar: menşeye göre ──
const MAIN_VENDORS = {
  'Türkiye': [['T-1010', 'Beyazdere Mineral Ltd. Şti.'], ['T-1024', 'Kuzeyışık Kimya A.Ş.'], ['T-1038', 'Onyedi Reçine San. A.Ş.'], ['T-1052', 'Taşkıran Çimento Ürünleri A.Ş.']],
  'İtalya': [['T-2010', 'Colorificio Montelume S.r.l.'], ['T-2024', 'Resine Vallechiara S.p.A.']],
  'İspanya': [['T-2110', 'Minerales Valdeluna S.L.']], Almanya: [['T-2210', 'Rheinblick Feinchemie GmbH'], ['T-2224', 'Nordhafen Pigmente GmbH']],
  Fransa: [['T-2310', 'Résines du Val Clair SAS']], Polonya: [['T-2410', 'Zielony Most Chemia Sp. z o.o.']], 'Güney Kore': [['T-3110', 'Hanbit Polymer Co.'], ['T-3124', 'Saebom Specialty Co.']],
  'Çin': [['T-3210', 'Yunlan Pigment Co. Ltd.']], Japonya: [['T-3310', 'Shirakumo Kasei K.K.']], Hindistan: [['T-3410', 'Suryodaya Cellulose Pvt. Ltd.']], 'Mısır': [['T-4110', 'Wadi Abyad Cement Co.']],
  Fas: [['T-4210', 'Atlas Blanc Mortiers SARL']], 'Özbekistan': [['T-4310', 'Zarkent Qurilish MChJ']],
};
const FIRST_CODE = Object.fromEntries(Object.entries(MAIN_VENDORS).map(([c, list]) => [c, Number(list[0][0].slice(2))]));
/** Sektörün satıcıları: kodun başı menşeyi söyler, sonu ana setinkinden farklıdır */
const VENDORS = SECTOR ? Object.fromEntries(Object.entries(SECTOR.sellers).map(([c, names]) => [c, names.map((name, i) => [`T-${FIRST_CODE[c] + 5 + i * 14}`, name])])) : MAIN_VENDORS;
const SUPPLIERS = Object.fromEntries(Object.values(VENDORS).flat());
const TERMS = { FOB: 'FOB, gemi güvertesinde teslim', CIF: 'CIF, bedel, sigorta ve navlun dahil', CFR: 'CFR, bedel ve navlun dahil', DAP: 'DAP, belirtilen yerde teslim', EXW: 'EXW, işyerinde teslim' };
const MODES = { SEA: 'Denizyolu', ROAD: 'Karayolu', RAIL: 'Demiryolu' };
const SHIPS = ['MV Lacivert', 'MV Boreal Lantern', 'MV Porto Chiaro', 'MV Kuzey Feneri', 'MV Silk Coral', 'MV Nordlys Bay', 'MV Ege Rüzgârı'];

// ── Mal kartı: [ad, birim, l1..l5, emanet] ──
const PIECES = MEASURE.code !== 'KG';
const CARD = new Map([
  ...[...PRODUCTS, ...SEEDS].map((p) => [p[0], [p[1], MEASURE.code, p[2], p[3], p[4], p[5], p[6], 0]]),
  ...NON_STOCK.map((p) => [p[0], [p[1], PIECES ? 'Rulo' : 'Adet', p[2], p[3], p[4], p[5], p[6], 0]]),
]);
/** Emanet mal: depoda durur ama bizim değil; yaşlandırma raporuna girmez */
const MAIN_HELD = [
  ['290110', 'Emanet Seramik Karo 60×60', ['Yapı Kimyasalı', 'Emanet', 'Seramik Karo', '60×60', 'Müşteri malı'], 'TYLJ', 'TR07.D1', 'N1', 214_000],
  ['290210', 'Emanet Taş Yünü Levha', ['Yapı Kimyasalı', 'Emanet', 'Yalıtım Levhası', '5 cm', 'Müşteri malı'], 'TYIZ', 'TR81.01', 'D2', 96_000],
  ['390110', 'Emanet Beyaz Çimento', ['Hammadde', 'Emanet', 'Beyaz Çimento', '52,5 R', 'Müşteri malı'], 'TYYK', 'TR38.01', 'Y2', 380_000],
];
/** Sektörde emanet aynı üç depoda durur: [kod, ad, grup sırası, seviye 3, seviye 4, miktar] */
const HELD = SECTOR ? SECTOR.held.map(([id, name, g, l3, l4, q], i) => [id, name, [SECTOR.l1[g], 'Emanet', l3, l4, 'Müşteri malı'], ...[['TYLJ', 'TR07.D1', 'N1'], ['TYIZ', 'TR81.01', 'D2'], ['TYYK', 'TR38.01', 'Y2']][i], q]) : MAIN_HELD;
HELD.forEach(([id, name, l]) => CARD.set(id, [name, MEASURE.code, ...l, 1]));

// ── Raflar: şirket + depo + ürün; her rafın bugünkü partileri ve geçmişte dönen partileri vardır ──
let SHELVES = null;
function shelves() {
  if (SHELVES) return SHELVES;
  const m = new Map();
  for (const r of buildRawRecords().records) {
    const key = `${r.mserp_companyid}|${r.mserp_inventlocationid}|${r.mserp_itemid}`;
    if (!m.has(key)) m.set(key, { key, co: r.mserp_companyid, item: r.mserp_itemid, site: r.mserp_inventsiteid, siteName: r.mserp_inventsitename, depot: r.mserp_inventlocationid, depotName: r.mserp_inventlocationname, price: r.mserp_pricesec, lots: [] });
    m.get(key).lots.push({ batch: r.mserp_inventbatchid, origin: r.mserp_inventcolorid, size: r.mserp_inventsizeid, pack: r.mserp_inventdimension1, proj: r.mserp_inventdimension2, trader: r.mserp_traderid, q: r.mserp_qty, age: r.mserp_purchfifo, price: r.mserp_pricesec });
  }
  for (const [item, , , co, site, depot, q] of HELD) {
    const like = [...m.values()].find((x) => x.depot === depot), key = `${co}|${depot}|${item}`;
    m.set(key, { key, co, item, site, siteName: like?.siteName || site, depot, depotName: like?.depotName || depot, price: 0.3, lots: [0.62, 0.38].map((k, i) => ({ batch: `EM-${hashStr(key + i) % 9000 + 1000}`, origin: 'Türkiye', size: 'Serbest Dolaşım', pack: 'Palet', proj: '', trader: '', q: Math.round(q * k), age: 20 + i * 46, price: 0.3 })) });
  }
  SHELVES = [...m.values()].map((s) => ({ ...s, now: s.lots.reduce((t, l) => t + l.q, 0) }));
  return SHELVES;
}

/** Yapı sezonu: mamul bahardan önce dolar, hammadde ondan bir ay önce. Sektörde her grubun kendi zirvesi var. */
const PEAK = SECTOR ? Object.fromEntries([...CARD].map(([id, c]) => [id, SECTOR.peak[SECTOR.l1.indexOf(c[2])]])) : { 1: 3.4, 2: 4, 3: 2.3 };
const peakOf = (item) => (SECTOR ? PEAK[item] : PEAK[item[0]]) ?? 3;
const season = (item, ms) => { const d = new Date(ms), m = d.getUTCMonth() + d.getUTCDate() / 31; return 1 + 0.2 * Math.cos(((m - peakOf(item)) / 12) * 2 * Math.PI); };
/** Yumuşak dalga: rafın stoğu haftalar içinde dolup boşalır; bugün sıfırdır ki rakamlar yaşlandırma raporuyla tutsun */
function wave(key, ago) { const x = ago / 38, i = Math.floor(x), t = x - i, k = t * t * (3 - 2 * t), v = (n) => rnd(`${key}:w${n}`) - 0.5; return (v(i) * (1 - k) + v(i + 1) * k) * Math.min(1, ago / 25); }

/** Rafın `ago` gün önceki partileri: [parti, miktar] */
function lotsAt(s, ago, today) {
  if (ago < 0) return [];
  if (ago === 0) return s.lots.map((l) => [l, l.q]);
  const held = s.lots.filter((l) => l.age >= ago).map((l) => [l, l.q * (1 + 0.55 * (ago / Math.max(l.age, 1)) * rnd(l.batch))]);
  const target = s.now * (season(s.item, utc(today) - ago * DAY) / season(s.item, utc(today))) * (1 - Math.min(0.3, ago / 365 * 0.07)) * (1 + 1.1 * wave(s.key, ago));
  const gap = target - held.reduce((t, [, q]) => t + q, 0);
  if (gap < (PIECES ? Math.max(1, s.now * 0.02) : 500)) return held;
  // Tükenmiş partiler: raf boyunca art arda gelir, birbirinin üstüne biner
  const period = between(46, 82, `${s.key}:p`), life = period * between(1.35, 1.9, `${s.key}:l`), shift = between(2, period, `${s.key}:s`);
  const from = Math.max(0, Math.ceil((ago - shift - life) / period)), to = Math.floor((ago - shift) / period), old = [];
  for (let i = from; i <= to; i++) {
    const out = shift + i * period, w = (ago - out) / life; if (w <= 0) continue;
    const like = s.lots[(i + hashStr(s.key)) % s.lots.length];
    old.push([{ ...like, batch: batchCode(out + life, `${s.key}#${i}`), age: Math.round(out + life), q: 0, past: true, proj: like.proj && like.proj.replace(/-(\w+)$/, (_, n) => `-${/^\d+$/.test(n) ? pad((Number(n) + i * 7) % 900 + 100, 3) : n}`) }, w]);
  }
  const sum = old.reduce((t, [, w]) => t + w, 0);
  return sum > 0 ? [...held, ...old.map(([l, w]) => [l, (gap * w) / sum])] : held;
}

const DIMS = new Map();   // satıcı ve fiyat istekleri satırı boyut koduyla sorar
const dimOf = (s, l) => { const id = `DIM-${hashStr(`${s.key}|${l.batch}`).toString(36).toUpperCase()}`; if (!DIMS.has(id)) DIMS.set(id, { s, l }); return id; };
/** Mali tarih, fiili hareketi birkaç gün geriden izler */
const agoOf = (date, today, mali) => Math.round((utc(today) - utc(date)) / DAY) + (mali ? 3 : 0);
const wanted = (idari) => (s) => idari || !SPARE_CODE.test(s.item);

function report({ company, date, compare, mali, idari }) {
  const today = localToday(), at = agoOf(date, today, mali), was = compare ? agoOf(compare, today, mali) : null;
  const out = { company, date, compare: compare || null, rows: [], items: {}, sites: {}, depots: {}, projects: {}, batches: {}, costs: {}, corrected: [], lost: [], traders: {} };
  for (const s of shelves().filter((x) => x.co === company && wanted(idari)(x))) {
    const rows = new Map(), unit = CARD.get(s.item)?.[1] === 'KG' ? 10 : 1, put = (list, i) => list.forEach(([l, q]) => { const v = Math.round(q / unit) * unit; if (!v) return; const o = rows.get(l.batch) || { l, q: [0, 0] }; o.q[i] += v; rows.set(l.batch, o); });
    put(lotsAt(s, at, today), 0); if (was != null) put(lotsAt(s, was, today), 1);
    for (const { l, q } of rows.values()) {
      out.rows.push([s.item, l.batch, l.origin, l.size, s.site, s.depot, l.pack, l.proj, q[0], q[1], dimOf(s, l)]);
      const abroad = l.origin !== 'Türkiye', k = `${s.key}|${l.batch}`, entry = isoOf(utc(today) - l.age * DAY);
      out.batches[`${s.item}|${l.batch}`] = [entry, abroad ? pick(SHIPS, `${k}:ship`) : '', abroad ? `BYN-${entry.slice(2, 4)}-${pad(hashStr(`${k}:b`) % 100000, 5)}` : ''];
      if (l.proj) { out.projects[l.proj] = l.trader; if (abroad) out.costs[l.proj] ||= [round(between(22, 78, `${l.proj}:f`), 100), round(between(0.8, 2.9, `${l.proj}:i`), 100)]; }
    }
    if (rows.size) { out.items[s.item] = CARD.get(s.item); out.sites[s.site] = s.siteName; out.depots[s.depot] = s.depotName; }
  }
  const used = new Set(Object.values(out.projects));
  TRADERS.forEach((t) => { if (used.has(t.traderid) || TRADERS.some((x) => used.has(x.traderid) && x.maintraderid === t.traderid)) out.traders[t.traderid] = [t.name, t.maintraderid]; });
  return out;
}

const vendors = ({ company, rows }) => ({
  company, suppliers: SUPPLIERS, terms: TERMS, modes: MODES,
  rows: rows.map(([, dim]) => {
    const d = DIMS.get(dim); if (!d) return 0;
    const { l } = d, home = l.origin === 'Türkiye', list = VENDORS[l.origin] || VENDORS['Türkiye'], sea = !home && !['Almanya', 'Fransa', 'Polonya', 'Özbekistan'].includes(l.origin);
    return [pick(list, `${dim}:v`)[0], home ? pick(['EXW', 'DAP'], `${dim}:t`) : pick(['CIF', 'CFR', 'FOB'], `${dim}:t`), home ? 'ROAD' : sea ? 'SEA' : pick(['RAIL', 'ROAD'], `${dim}:m`), rnd(`${dim}:n`) < 0.12 ? 1 : 0];
  }),
});
const prices = ({ company, rows }) => {
  const [cur, rate] = currencyOf(company);
  return { company, currency: [cur, 'USD'], closing: null, rows: rows.map(([, dim]) => { const d = DIMS.get(dim); if (!d) return 0; const buy = d.l.price * between(0.9, 0.99, `${dim}:b`), cost = d.l.price * between(1, 1.06, `${dim}:c`); return [round(buy * rate, 1e4), round(buy, 1e4), round(cost * rate, 1e4), round(cost, 1e4)]; }) };
};
const chain = ({ company, rows }) => ({ company, rows: rows.map(([item, dim]) => { const d = DIMS.get(dim); if (!d) return 0; const usd = d.l.price * between(0.82, 0.93, `${dim}:f`); return SPARE_CODE.test(item) ? [round(usd * TRY_PER_USD, 100), 'TRY', PIECES ? 'Rulo' : 'Adet'] : d.l.origin === 'Türkiye' ? [round(usd * TRY_PER_USD, 100), 'TRY', MEASURE.code] : PIECES ? [round(usd, 100), 'USD', MEASURE.code] : [round(usd * 1000, 1), 'USD', 'TON']; }) });

/** Son 12 ay sonu + rapor günü */
function course({ company, date, mali, idari }) {
  const today = localToday(), at = new Date(utc(date)), points = [], items = {}, info = {};
  for (let i = 12; i >= 1; i--) points.push(isoOf(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() - i + 1, 0)));
  points.push(date);
  shelves().filter((x) => x.co === company && wanted(idari)(x)).forEach((s) => {
    const v = (items[s.item] ||= points.map(() => 0)); info[s.item] = CARD.get(s.item);
    points.forEach((p, i) => { v[i] += lotsAt(s, agoOf(p, today, mali), today).reduce((t, [, q]) => t + q, 0); });
  });
  return { company, points, items, info };
}

const OPS = { sirketler: () => ({ companies: COMPANY_LIST, today: localToday() }), rapor: report, satici: vendors, fiyat: prices, zincir: chain, seyir: course };
export const answer = (op, args) => { if (!OPS[op]) throw new Error(`Bilinmeyen işlem: ${op}`); return OPS[op](args); };
