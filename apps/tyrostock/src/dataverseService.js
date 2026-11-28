// Demo: Dataverse/Graph çağrıları yerine yerel, kurgusal veri (demoStockData.js).
// Dışa aktarımlar ve dönüş biçimleri gerçek servisle aynı; ağ isteği yok, giriş yok.
import {
  DEMO_ACCOUNT, TRADERS, CUSTOMERS, COMPANIES, PRODUCT_NAMES,
  buildRawRecords, projectTraderMap, snapshotDates, stockFactor, rnd,
} from './demoStockData';

export { DEMO_ACCOUNT };
export const MSAL_ENABLED = true;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fakeInstance = { getAllAccounts: () => [DEMO_ACCOUNT] };

// ── Oturum (sahte) ──
export async function initMsal() { return fakeInstance; }
export function getMsalInstance() { return fakeInstance; }
export function getActiveAccount() { return DEMO_ACCOUNT; }
export async function loginPopup() { return DEMO_ACCOUNT; }
export async function loginRedirect() {}
// Çıkış: ana demoya dön
export async function logout() { window.location.href = '/'; }
export async function getGraphToken() { return 'demo-token'; }
export async function getDataverseToken() { return 'demo-token'; }
export async function getDataverseTokenFor() { return 'demo-token'; }

export async function fetchUserProfile() {
  return { displayName: DEMO_ACCOUNT.name, mail: DEMO_ACCOUNT.username, jobTitle: 'Satış Yöneticisi' };
}

// ── Stok anlık görüntüsü ──
export async function fetchLatestReportDate() { return buildRawRecords().reportDate; }

export async function fetchEntityByDate(_token, _reportDate, onProgress) {
  const { records } = buildRawRecords();
  onProgress?.(records.length, records.length);
  return records.map((r) => ({ ...r }));
}

export async function fetchProjectTraders(_token, onProgress) {
  const m = projectTraderMap();
  onProgress?.(m.size);
  return m;
}

export async function fetchTraderDirectory(_token, onProgress) {
  const end = new Date(); end.setUTCFullYear(end.getUTCFullYear() + 1);
  const out = TRADERS.map((t) => ({ ...t, ispassive: 200000000, validityenddate: end.toISOString() }));
  onProgress?.(out.length);
  return out;
}

export async function fetchTraderNames(token, onProgress) {
  const dir = await fetchTraderDirectory(token, onProgress);
  return new Map(dir.map((t) => [t.traderid, t.name]));
}

// Dataverse → uygulamanın 38 sütunlu satırı (kaynaktaki eşlemenin aynısı)
const FIELD_MAP = [
  ['mserp_companyid', 'string'], ['mserp_companyname', 'string'], ['mserp_itemid', 'string'], ['mserp_itemname', 'string'],
  ['mserp_inventcolorid', 'string'], ['mserp_sfilotid', 'string'], ['mserp_inventdimension1', 'string'], ['mserp_inventsizeid', 'string'],
  ['mserp_qty', 'decimal2'], ['mserp_inventsiteid', 'string'], ['mserp_inventsitename', 'string'], ['mserp_inventlocationid', 'string'],
  ['mserp_inventlocationname', 'string'], ['mserp_inventbatchid', 'string'], ['mserp_vesselassignmentid', 'string'], ['mserp_etgproductlevel01name', 'string'],
  ['_no_l2_code', 'string'], ['mserp_etgproductlevel02name', 'string'], ['_no_l3_code', 'string'], ['mserp_etgproductlevel03name', 'string'],
  ['_no_l4_code', 'string'], ['mserp_etgproductlevel04name', 'string'], ['_no_l5_code', 'string'], ['_no_l5_name', 'string'],
  ['mserp_pricemst', 'decimal2'], ['mserp_pricesec', 'decimal4'], ['mserp_purchweav', 'decimal2'], ['mserp_purchfifo', 'int'],
  ['mserp_purchlifo', 'int'], ['mserp_prodweav', 'int'], ['mserp_prodfifo', 'int'], ['mserp_prodlifo', 'int'], ['mserp_purchfifo', 'int'],
];
function castValue(raw, type) {
  if (raw == null || raw === '') return type === 'string' ? '' : 0;
  switch (type) {
    case 'string': return String(raw);
    case 'int': return Math.round(Number(raw) || 0);
    case 'decimal2': return Math.round((Number(raw) || 0) * 100) / 100;
    case 'decimal4': return Math.round((Number(raw) || 0) * 10000) / 10000;
    default: return raw;
  }
}

export function mapToRows(records, traderMap = null, traderNameMap = null) {
  return records.map((rec) => {
    const row = FIELD_MAP.map(([k, t]) => castValue(rec[k], t));
    const projid = String(rec.mserp_inventdimension2 || '').trim();
    const tr = traderMap && projid ? traderMap.get(projid) || null : null;
    const traderCode = tr ? tr.trader : '';
    const mainTraderCode = tr ? tr.mainTrader : '';
    row.push(projid, traderCode, mainTraderCode,
      (traderNameMap && traderCode && traderNameMap.get(traderCode)) || '',
      (traderNameMap && mainTraderCode && traderNameMap.get(mainTraderCode)) || '');
    return row;
  });
}

/** Senkron ilk yükleme: uygulama açılırken veri hazır gelsin. */
export function demoSnapshot() {
  const { records, reportDate } = buildRawRecords();
  const traderMap = projectTraderMap();
  const names = new Map(TRADERS.map((t) => [t.traderid, t.name]));
  const rawRecords = records.map((r) => ({ ...r }));
  return { rows: mapToRows(rawRecords, traderMap, names), rawRecords, reportDate };
}

export async function fetchErpData(_account, onStatus) {
  onStatus?.('ERP bağlantısı kuruluyor...');
  await wait(350);
  const { records, reportDate } = buildRawRecords();
  onStatus?.(`Veri çekiliyor (${reportDate.slice(0, 10).split('-').reverse().join('.')})...`);
  await wait(450);
  onStatus?.(`Veri çekiliyor... ${records.length} / ${records.length} kayıt`);
  await wait(250);
  onStatus?.('Proje-trader eşlemesi yükleniyor...');
  const traderMap = projectTraderMap();
  await wait(250);
  const traderNameMap = new Map(TRADERS.map((t) => [t.traderid, t.name]));
  onStatus?.('Veri dönüştürülüyor...');
  const rawRecords = records.map((r) => ({ ...r }));
  const rows = mapToRows(rawRecords, traderMap, traderNameMap);
  onStatus?.(`${rows.length} satır yüklendi`);
  return { rows, reportDate, recordCount: records.length, rawRecords, traderMapSize: traderMap.size, traderNameMapSize: traderNameMap.size };
}

// ── KPI trendi ──
const norm = (s) => String(s || '').replace(/[İIı]/g, 'i').toLowerCase();
function filterRecords(gFilter = {}) {
  const label = (c, n) => (n ? (c ? `${c} — ${n}` : n) : c || '');
  const fields = ['mserp_companyname', 'mserp_itemname', 'mserp_inventcolorid', 'mserp_inventsitename', 'mserp_inventlocationname',
    'mserp_etgproductlevel01name', 'mserp_etgproductlevel02name', 'mserp_etgproductlevel03name', 'mserp_etgproductlevel04name'];
  return buildRawRecords().records.filter((r) => {
    if (!/^[123]/.test(r.mserp_itemid)) return false;
    const wh = norm(r.mserp_inventlocationname);
    if (gFilter.incTransit !== true && wh.includes('transit')) return false;
    if (gFilter.incFark !== true && wh.includes('fark')) return false;
    if (gFilter.comp && r.mserp_companyname !== gFilter.comp) return false;
    if (gFilter.urun && r.mserp_itemname !== gFilter.urun) return false;
    if (gFilter.mense && r.mserp_inventcolorid !== gFilter.mense) return false;
    if (gFilter.tesis && r.mserp_inventsitename !== gFilter.tesis) return false;
    if (gFilter.l2 && r.mserp_etgproductlevel02name !== gFilter.l2) return false;
    if (gFilter.l3 && r.mserp_etgproductlevel03name !== gFilter.l3) return false;
    if (gFilter.trader && label(r.mserp_traderid, r.mserp_tradername) !== gFilter.trader) return false;
    if (gFilter.mtrader && label(r.mserp_maintraderid, r.mserp_maintradername) !== gFilter.mtrader) return false;
    if (gFilter.grpCompanies?.length && !gFilter.grpCompanies.includes(r.mserp_companyid)) return false;
    if (gFilter.searchTerms?.length) {
      for (const t of gFilter.searchTerms) if (!fields.some((f) => String(r[f] || '').toLowerCase().includes(t))) return false;
    }
    return true;
  });
}

function metricNow(rows, metricId) {
  const sumQ = (rs) => rs.reduce((s, r) => s + r.mserp_qty, 0);
  switch (metricId) {
    case 'value': return rows.reduce((s, r) => s + r.mserp_qty * r.mserp_pricesec, 0);
    case 'facilities': return new Set(rows.map((r) => r.mserp_inventsiteid)).size;
    case 'products': return new Set(rows.map((r) => r.mserp_itemname)).size;
    case 'avgAge': { const q = sumQ(rows); return q > 0 ? rows.reduce((s, r) => s + r.mserp_qty * r.mserp_purchfifo, 0) / q : 0; }
    case 'criticalStock': return sumQ(rows.filter((r) => r.mserp_purchfifo >= 180));
    default: return sumQ(rows);
  }
}

export async function fetchKPITrend(_account, gFilter = {}, metricId = 'qty') {
  await wait(300);
  const rows = filterRecords(gFilter);
  const base = metricNow(rows, metricId);
  const dates = snapshotDates();
  const last = dates.length - 1;
  return dates.map((date, i) => {
    const f = i === last ? 1 : stockFactor(date, metricId);
    let value;
    if (metricId === 'facilities' || metricId === 'products') {
      value = i === last ? base : Math.max(1, Math.round(base * (0.88 + 0.12 * Math.min(1, f)) - (rnd(metricId + date) < 0.3 ? 1 : 0)));
    } else if (metricId === 'avgAge') {
      value = base * Math.max(0.6, 1 - (f - 1) * 0.9);
    } else if (metricId === 'criticalStock') {
      value = base * Math.max(0.4, 1 - (f - 1) * 1.4 + (rnd('c' + date) - 0.5) * 0.06);
    } else {
      value = base * f;
    }
    return { date, value, recordCount: Math.round(rows.length * (i === last ? 1 : Math.min(1.1, f))) };
  });
}
export const fetchTrendData = (account, gFilter) => fetchKPITrend(account, gFilter, 'qty');

// ── Satış geçmişi (tahmin kaynağı) ──
const PRODUCT_IDS = [...PRODUCT_NAMES.keys()];
const COMPANY_CODES = Object.keys(COMPANIES);

function traderProfile(code) {
  const k = 'prof:' + code;
  const items = [...PRODUCT_IDS].sort((a, b) => rnd(k + a) - rnd(k + b)).slice(0, 5 + Math.floor(rnd(k + 'n') * 4));
  const itemW = items.map((p, i) => ({ p, w: (1 / (i + 1.3)) * (0.7 + rnd(k + p + 'w') * 0.6) }));
  const custs = [...CUSTOMERS].sort((a, b) => rnd(k + a) - rnd(k + b)).slice(0, 4 + Math.floor(rnd(k + 'c') * 4));
  const comps = [...COMPANY_CODES].sort((a, b) => rnd(k + a) - rnd(k + b)).slice(0, 1 + Math.floor(rnd(k + 'co') * 3));
  return {
    base: (380 + rnd(k + 'b') * 1400) * 1000,      // aylık kg
    growth: -0.02 + rnd(k + 'g') * 0.22,              // yıllık
    amp: 0.15 + rnd(k + 'a') * 0.3,                   // mevsimsellik
    peak: 7 + Math.floor(rnd(k + 'pk') * 5),          // tepe ay
    itemW, custs, comps,
  };
}

function monthList(fromDate, toDate) {
  const out = [];
  const end = new Date(toDate + 'T00:00:00Z');
  // Yalnız tamamlanmış aylar
  const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 1, 1));
  const d = new Date(fromDate + 'T00:00:00Z'); d.setUTCDate(1);
  while (d <= last) { out.push({ yy: d.getUTCFullYear(), ym: d.getUTCMonth() + 1 }); d.setUTCMonth(d.getUTCMonth() + 1); }
  return out;
}

function historyFor(codes, fromDate, toDate) {
  const months = monthList(fromDate, toDate);
  const monthly = new Map(), products = new Map(), accounts = new Map(), companies = new Map(), itemmonth = new Map();
  const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
  for (const code of codes) {
    const p = traderProfile(code);
    const wSum = p.itemW.reduce((s, x) => s + x.w, 0);
    months.forEach(({ yy, ym }, i) => {
      const t = (i - months.length) / 12;
      const season = 1 + p.amp * Math.cos(((ym - p.peak) / 12) * 2 * Math.PI);
      const noise = 0.82 + rnd(`${code}:${yy}-${ym}`) * 0.36;
      const total = Math.max(0, p.base * season * Math.pow(1 + p.growth, t) * noise);
      add(monthly, `${yy}|${ym}`, total);
      for (const { p: pid, w } of p.itemW) {
        const q = Math.round((total * w) / wSum * (0.75 + rnd(`${code}:${pid}:${yy}-${ym}`) * 0.5));
        add(itemmonth, `${pid}|${yy}|${ym}`, q);
        add(products, pid, q);
      }
      // Paylar toplamı 1 olacak şekilde
      const cw = p.custs.map((_, j) => 1 / (j + 1.5)), cs = cw.reduce((x, y) => x + y, 0);
      p.custs.forEach((c, j) => add(accounts, c, (total * cw[j]) / cs));
      const kw = p.comps.map((_, j) => 1 / (j + 1)), ks = kw.reduce((x, y) => x + y, 0);
      p.comps.forEach((c, j) => add(companies, c, (total * kw[j]) / ks));
    });
  }
  return {
    monthly: [...monthly].map(([k, qty]) => { const [yy, ym] = k.split('|').map(Number); return { qty: Math.round(qty), ym, yy }; }),
    itemmonth: [...itemmonth].map(([k, qty]) => { const [pid, yy, ym] = k.split('|'); return { pid, qty, ym: Number(ym), yy: Number(yy) }; }),
    products: [...products].map(([pid, qty]) => ({ pid, qty })),
    accounts: [...accounts].map(([aid, qty]) => ({ aid, qty: Math.round(qty) })),
    companies: [...companies].map(([co, qty]) => ({ co, qty: Math.round(qty) })),
  };
}

function range(opts) {
  const today = new Date();
  const from = new Date(today); from.setUTCMonth(from.getUTCMonth() - 36);
  return { fromDate: opts.fromDate || from.toISOString().slice(0, 10), toDate: opts.toDate || today.toISOString().slice(0, 10) };
}

export async function fetchHistoricalAggregatesByTrader(_account, traderCodes, opts = {}) {
  const codes = Array.isArray(traderCodes) ? traderCodes : [traderCodes];
  if (codes.length === 0) throw new Error('En az bir trader seçilmeli');
  const { fromDate, toDate } = range(opts);
  const years = new Set(monthList(fromDate, toDate).map((m) => m.yy)).size;
  const total = years * 5;
  for (let i = 0; i <= total; i += 5) { opts.onProgress?.(Math.min(i, total), total); await wait(90); }
  const h = historyFor(codes, fromDate, toDate);
  return { ...h, fromDate, toDate, traderCodes: codes, queryCount: total };
}

export async function fetchHistoricalSalesByTrader(_account, traderCodes, opts = {}) {
  const codes = Array.isArray(traderCodes) ? traderCodes : [traderCodes];
  if (codes.length === 0) throw new Error('En az bir trader seçilmeli');
  const { fromDate, toDate } = range(opts);
  const h = historyFor(codes, fromDate, toDate);
  const records = h.itemmonth.map((r, i) => ({
    mserp_trader: codes[i % codes.length],
    mserp_productid: r.pid,
    mserp_quantity: r.qty,
    mserp_shipdate: `${r.yy}-${String(r.ym).padStart(2, '0')}-15T00:00:00Z`,
    mserp_toaccountid: CUSTOMERS[i % CUSTOMERS.length],
    mserp_salesdataareaid: COMPANY_CODES[i % COMPANY_CODES.length],
  }));
  opts.onProgress?.(records.length, records.length);
  return { records, valueFieldsAvailable: [], valueField: null, fromDate, toDate, traderCodes: codes };
}
