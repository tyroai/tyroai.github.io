// Demo: Dataverse/Graph çağrıları yerine yerel, kurgusal veri (demoStockData.js).
// Dışa aktarımlar ve dönüş biçimleri gerçek servisle aynı; ağ isteği yok, giriş yok.
import { STOCK_CODE } from './demoSets';
import { DEMO_ACCOUNT, TRADERS, buildRawRecords, projectTraderMap, snapshotDates, stockFactor, rnd } from './demoStockData';

export { DEMO_ACCOUNT };
export const MSAL_ENABLED = true;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const instance = { getAllAccounts: () => [DEMO_ACCOUNT] };

// ── Oturum (sahte) ──
export async function initMsal() { return instance; }
export function getMsalInstance() { return instance; }
export function getActiveAccount() { return DEMO_ACCOUNT; }
export async function loginPopup() { return DEMO_ACCOUNT; }
export async function loginRedirect() {}
/** Çıkış: ana demoya dön. Sayfa değişene kadar bekler; giriş ekranı araya girmez. */
export function logout() { window.location.assign('/'); return new Promise(() => {}); }
export async function getGraphToken() { return 'demo-token'; }
export async function getDataverseToken() { return 'demo-token'; }
export async function fetchUserProfile() { return { displayName: DEMO_ACCOUNT.name, mail: DEMO_ACCOUNT.username, jobTitle: 'Satış Yöneticisi' }; }

// ── Yaşlandırma anlık görüntüsü ──
export async function fetchLatestReportDate() { return buildRawRecords().reportDate; }
export async function fetchEntityByDate(_token, _reportDate, onProgress) {
  const { records } = buildRawRecords();
  onProgress?.(records.length, records.length);
  return records.map((r) => ({ ...r }));
}
export async function fetchProjectTraders(_token, onProgress) { const m = projectTraderMap(); onProgress?.(m.size); return m; }
export async function fetchTraderDirectory(_token, onProgress) { const out = TRADERS.map((t) => ({ ...t })); onProgress?.(out.length); return out; }
export async function fetchTraderNames(token, onProgress) { return new Map((await fetchTraderDirectory(token, onProgress)).map((t) => [t.traderid, t.name])); }

// Kayıt → uygulamanın 38 sütunlu satırı (kaynaktaki eşlemenin aynısı)
const FIELD_MAP = [
  ['mserp_companyid', 'string'], ['mserp_companyname', 'string'], ['mserp_itemid', 'string'], ['mserp_itemname', 'string'],
  ['mserp_inventcolorid', 'string'], ['mserp_sfilotid', 'string'], ['mserp_inventdimension1', 'string'], ['mserp_inventsizeid', 'string'],
  ['mserp_qty', 'decimal2'], ['mserp_inventsiteid', 'string'], ['mserp_inventsitename', 'string'], ['mserp_inventlocationid', 'string'],
  ['mserp_inventlocationname', 'string'], ['mserp_inventbatchid', 'string'], ['mserp_vesselassignmentid', 'string'], ['mserp_extproductlevel01name', 'string'],
  ['_no_l2_code', 'string'], ['mserp_extproductlevel02name', 'string'], ['_no_l3_code', 'string'], ['mserp_extproductlevel03name', 'string'],
  ['_no_l4_code', 'string'], ['mserp_extproductlevel04name', 'string'], ['_no_l5_code', 'string'], ['_no_l5_name', 'string'],
  ['mserp_pricemst', 'decimal2'], ['mserp_pricesec', 'decimal4'], ['mserp_purchweav', 'decimal2'], ['mserp_purchfifo', 'int'],
  ['mserp_purchlifo', 'int'], ['mserp_prodweav', 'int'], ['mserp_prodfifo', 'int'], ['mserp_prodlifo', 'int'], ['mserp_purchfifo', 'int'],
];
const cast = (raw, type) => {
  if (raw == null || raw === '') return type === 'string' ? '' : 0;
  if (type === 'string') return String(raw);
  const k = { int: 1, decimal2: 100, decimal4: 10000 }[type];
  return Math.round((Number(raw) || 0) * k) / k;
};
export function mapToRows(records, traderMap = null, names = null) {
  return records.map((rec) => {
    const proj = String(rec.mserp_inventdimension2 || '').trim(), t = (proj && traderMap?.get(proj)) || { trader: '', mainTrader: '' };
    return [...FIELD_MAP.map(([k, type]) => cast(rec[k], type)), proj, t.trader, t.mainTrader, names?.get(t.trader) || '', names?.get(t.mainTrader) || ''];
  });
}

let first = null;
/** İlk açılış: ekran veriyle dolu gelsin diye eşzamanlı. */
export function demoSnapshot() {
  if (first) return first;
  const { records, reportDate } = buildRawRecords(), rawRecords = records.map((r) => ({ ...r }));
  first = { rows: mapToRows(rawRecords, projectTraderMap(), new Map(TRADERS.map((t) => [t.traderid, t.name]))), rawRecords, reportDate };
  return first;
}

/** "Verileri güncelle": yükleme ekranının dört adımı da gerçekçi sürelerle işler. */
export async function fetchErpData(_account, onStatus, onStep) {
  const { rows, rawRecords, reportDate } = demoSnapshot(), traderMap = projectTraderMap();
  const step = async (key, status, ms, note) => { onStatus?.(status); onStep?.(key, 'busy'); await wait(ms); onStep?.(key, 'ok', note); };
  await step('date', 'Rapor günü okunuyor...', 420, reportDate.slice(0, 10).split('-').reverse().join('.'));
  await Promise.all([
    step('records', 'Stok kayıtları okunuyor...', 1500, rawRecords.length),
    step('projects', 'Projeler okunuyor...', 820, traderMap.size),
    step('names', 'Sorumlular okunuyor...', 560, TRADERS.length),
  ]);
  return { rows: rows.map((r) => [...r]), reportDate, recordCount: rawRecords.length, rawRecords, traderMapSize: traderMap.size, traderNameMapSize: TRADERS.length };
}

// ── Gösterge eğilimi ──
const fold = (s) => String(s || '').replace(/[İIı]/g, 'i').toLowerCase();
const FILTER_FIELD = { comp: 'mserp_companyname', urun: 'mserp_itemname', mense: 'mserp_inventcolorid', tesis: 'mserp_inventsitename', l2: 'mserp_extproductlevel02name', l3: 'mserp_extproductlevel03name' };
const SEARCH_FIELDS = ['mserp_companyname', 'mserp_itemname', 'mserp_inventcolorid', 'mserp_inventsitename', 'mserp_inventlocationname', 'mserp_extproductlevel01name', 'mserp_extproductlevel02name', 'mserp_extproductlevel03name', 'mserp_extproductlevel04name'];
function filterRecords(f = {}) {
  return buildRawRecords().records.filter((r) => {
    if (!STOCK_CODE.test(r.mserp_itemid)) return false;
    const wh = fold(r.mserp_inventlocationname);
    if ((f.incTransit !== true && wh.includes('transit')) || (f.incFark !== true && wh.includes('fark'))) return false;
    if (Object.entries(FILTER_FIELD).some(([k, field]) => f[k] && r[field] !== f[k])) return false;
    if (f.grpCompanies?.length && !f.grpCompanies.includes(r.mserp_companyid)) return false;
    return (f.searchTerms || []).every((t) => SEARCH_FIELDS.some((k) => fold(r[k]).includes(fold(t))));
  });
}
function metricNow(rows, id) {
  const q = (list) => list.reduce((s, r) => s + r.mserp_qty, 0);
  if (id === 'value') return rows.reduce((s, r) => s + r.mserp_qty * r.mserp_pricesec, 0);
  if (id === 'facilities') return new Set(rows.map((r) => r.mserp_inventsiteid)).size;
  if (id === 'products') return new Set(rows.map((r) => r.mserp_itemname)).size;
  if (id === 'avgAge') return q(rows) ? rows.reduce((s, r) => s + r.mserp_qty * r.mserp_purchfifo, 0) / q(rows) : 0;
  if (id === 'criticalStock') return q(rows.filter((r) => r.mserp_purchfifo >= 180));
  return q(rows);
}
export async function fetchKPITrend(_account, gFilter = {}, metricId = 'qty') {
  await wait(380);
  const rows = filterRecords(gFilter), base = metricNow(rows, metricId), dates = snapshotDates(), last = dates.length - 1;
  if (!rows.length) return [];
  return dates.map((date, i) => {
    const f = i === last ? 1 : stockFactor(date, metricId);
    const value = i === last ? base
      : metricId === 'facilities' || metricId === 'products' ? Math.min(base, Math.max(1, Math.round(base * (0.88 + 0.12 * Math.min(1, f)) - (rnd(metricId + date) < 0.3 ? 1 : 0))))
        : metricId === 'avgAge' ? base * Math.max(0.6, 1 - (f - 1) * 0.9)
          : metricId === 'criticalStock' ? base * Math.max(0.4, 1 - (f - 1) * 1.4 + (rnd('c' + date) - 0.5) * 0.06)
            : base * f;
    return { date, value, recordCount: Math.round(rows.length * (i === last ? 1 : Math.min(1.1, f))) };
  });
}
