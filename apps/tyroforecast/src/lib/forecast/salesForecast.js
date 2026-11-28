// ═══════════════════════════════════════════════════════════════
// TYRO STOCK — Satış Tahmini Modülü
// Pure JS, dependency yok. Tarayıcıda 36 aylık seri için <100ms.
//
// Modeller:
//   - Holt-Winters Triple Exponential Smoothing (multiplicative seasonal)
//   - STL+ETS (basit klasik dekompozisyon + ETS extrapolation)
//   - Seasonal Naive
//   - Croston / TSB (intermittent demand)
//   - Moving Average (3 aylık)
// Yardımcılar:
//   - aggregateMonthly, buildTraderProfile, backtestMAPE, selectBestFit
// ═══════════════════════════════════════════════════════════════

// ──────────────── Utility ─────────────────────────────────────

export const sum = a => a.reduce((s, x) => s + x, 0);
const mean = a => (a.length ? sum(a) / a.length : 0);
const std = a => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(sum(a.map(x => (x - m) ** 2)) / (a.length - 1));
};

// 'YYYY-MM' formatlı ay anahtarı, JS Date'ten
function ymKey(date) {
  const d = (date instanceof Date) ? date : new Date(date);
  if (isNaN(d)) return null;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

// 'YYYY-MM' → JS Date (UTC, ayın ilk günü)
function keyToDate(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1));
}

// 'YYYY-MM' anahtarına n ay ekle, yeni anahtar döndür
function addMonths(key, n) {
  const d = keyToDate(key);
  d.setUTCMonth(d.getUTCMonth() + n);
  return ymKey(d);
}

// İki YM key arasındaki ay farkı
function monthsBetween(fromKey, toKey) {
  const a = keyToDate(fromKey), b = keyToDate(toKey);
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
}

// ──────────────── Aggregate ───────────────────────────────────

// Raw historical-sales rows → aylık aggregate map
// rows: [{mserp_quantity, mserp_amountmst, mserp_shipdate, ...}, ...]
// Tutar alanı yoksa value: null
export function aggregateMonthly(rows, opts = {}) {
  const valueField = opts.valueField || null;  // 'mserp_amountmst' vb. veya null
  const dateField = opts.dateField || 'mserp_shipdate';
  const qtyField = opts.qtyField || 'mserp_quantity';

  const m = {};
  for (const r of rows) {
    const key = ymKey(r[dateField]);
    if (!key) continue;
    if (!m[key]) m[key] = { qty: 0, value: 0, count: 0, hasValue: false };
    const q = Number(r[qtyField]) || 0;
    m[key].qty += q;
    m[key].count += 1;
    if (valueField && r[valueField] != null && r[valueField] !== '') {
      m[key].value += Number(r[valueField]) || 0;
      m[key].hasValue = true;
    }
  }
  return m;
}

// Server-side FetchXML aggregate response → aggMap formatı
// monthly: [{ym: 1-12, yy: 2024, qty: number}, ...] beklenen şema
// Dataverse bazen alias'ları farklı isimle veya FormattedValue'lu döndürebilir — esnek parse
export function aggregateFromServer(monthly) {
  const map = {};
  if (!Array.isArray(monthly) || monthly.length === 0) return map;

  // Diagnostic: ilk satırın anahtarlarını logla (tek seferlik debug)
  if (typeof window !== 'undefined' && !window.__aggSchemaLogged) {
    console.log('[aggregateFromServer] First row schema:', JSON.stringify(monthly[0]));
    console.log('[aggregateFromServer] Total rows:', monthly.length);
    window.__aggSchemaLogged = true;
  }

  for (const r of monthly) {
    if (!r || typeof r !== 'object') continue;
    // Esnek alan okuma — Dataverse alias'ı bazen '@FormattedValue' suffix'iyle döner
    const yyRaw = r.yy ?? r['yy@OData.Community.Display.V1.FormattedValue'];
    const ymRaw = r.ym ?? r['ym@OData.Community.Display.V1.FormattedValue'];
    const qtyrow = r.qty ?? r['qty@OData.Community.Display.V1.FormattedValue'];
    let y = null, m = null;
    // Önce sayısal yyRaw + ymRaw kombinasyonu (beklenen şema: yy=2024, ym=5)
    if (yyRaw != null && ymRaw != null) {
      const yNum = Number(yyRaw);
      const mNum = Number(ymRaw);
      if (Number.isFinite(yNum) && Number.isFinite(mNum) && mNum >= 1 && mNum <= 12 && yNum >= 1900 && yNum <= 2200) {
        y = String(Math.floor(yNum)).padStart(4, '0');
        m = String(Math.floor(mNum)).padStart(2, '0');
      }
    }
    // Alternatif: ymRaw bir tarih string'i ise (örn. "2024-05-01" veya "2024-05")
    if (!y && typeof ymRaw === 'string') {
      const dt = ymRaw.match(/^(\d{4})-(\d{2})/);
      if (dt) { y = dt[1]; m = dt[2]; }
    }
    // Alternatif: yyRaw'da tarih + ymRaw boş senaryosu
    if (!y && typeof yyRaw === 'string') {
      const dt = yyRaw.match(/^(\d{4})-(\d{2})/);
      if (dt) { y = dt[1]; m = dt[2]; }
    }
    if (!y || !m) continue;
    const key = `${y}-${m}`;
    const qty = Number(qtyrow) || 0;
    if (!map[key]) map[key] = { qty: 0, value: 0, count: 0, hasValue: false };
    map[key].qty += qty;  // toplam (paranoia: birden fazla satır olursa)
  }
  return map;
}

// Şirket kodu alias mapping (kullanıcı tanımlı birleştirmeler)
// DTHY → DANE: DTHY satışlarını DANE altında değerlendir (kullanıcı kararı)
export const COMPANY_ALIAS = {
  'DTHY': 'DANE',
};
export function aliasCompany(code) {
  const k = String(code || '').toUpperCase().trim();
  return COMPANY_ALIAS[k] || k;
}
// ── İstatistiklerde GİZLENEN cari ve şirketler ──────────────────────────────
// Bu kayıtların gerçek bir satış karşılığı yok; trader'ın "Top Müşteriler" /
// "Top Şirketler" kartlarında yer almaları tabloyu yanıltıyor:
//   · B ile başlayan cariler → BELGE CARİSİ (evrak amaçlı açılmış hesaplar).
//     Gerçek müşteriler C ile başlıyor.
//   · TGFZ (TYRO GRAIN FZE) → grup içi şirket; trader'ların görmesi istenmiyor.
//
// Filtre yalnızca LİSTELERE uygulanıyor, toplamlara DEĞİL: toplam miktar ve
// aylık seriler ham veriden geliyor, onlardan da düşseydi tahmin sayıları
// sessizce değişirdi. Yüzdeler bu yüzden "toplam hacimdeki pay" olarak kalıyor.
const HIDDEN_COMPANY_CODES = new Set(['TGFZ']);
const DOC_ACCOUNT_PREFIX = 'B';

/**
 * Grup içi cari mi? Liste dataverseService.fetchIntercompanyAccounts'tan gelir
 * (D365 müşteri grubu sonu 'GI'). Küme verilmezse filtre uygulanmaz — yetki
 * yokken tahmin ekranını hiç açamamaktansa filtresiz göstermek yeğdir.
 */
export function isInternalAccountId(id, internalAccounts) {
  if (!internalAccounts || internalAccounts.size === 0) return false;
  return internalAccounts.has(String(id || '').trim().toUpperCase());
}

/** Belge carisi mi? (B ile başlayan hesap kodları) */
export function isHiddenAccountId(id) {
  return String(id || '').trim().toUpperCase().startsWith(DOC_ACCOUNT_PREFIX);
}
/** İstatistiklerde gizlenecek şirket mi? Alias çözüldükten sonra bakılır. */
export function isHiddenCompanyCode(code) {
  return HIDDEN_COMPANY_CODES.has(aliasCompany(code));
}

// companies array'inde alias'ları birleştirir (DTHY+DANE → DANE).
// Entity'den gelen `name` alanını (mserp_trycompanyname) koru — ilk gördüğümüz
// boş-olmayan değer kazanır.
export function mergeCompanyAliases(companies) {
  const m = new Map();
  for (const r of companies || []) {
    const k = aliasCompany(r.co);
    if (!m.has(k)) m.set(k, { co: k, qty: 0, name: null });
    const entry = m.get(k);
    entry.qty += Number(r.qty) || 0;
    if (!entry.name && r.name) entry.name = r.name;
  }
  return [...m.values()];
}

// Ürün bazlı müşteri kırılımı — Tahmin Listesi'nde "bu ürün hangi cariye satılır"
// tahmini için. Girdi: [{ pid, aid, name, qty }] (ürün × müşteri geçmiş toplamı).
// Çıktı: { [pid]: [{ id, name, qty, pct }] } — ürün içinde qty'ye göre azalan,
// pct = o müşterinin ürün toplamındaki payı. Ürün başına en fazla PER_PRODUCT_CAP aday.
const PER_PRODUCT_ACCOUNT_CAP = 8;
function buildProductAccounts(itemAccounts, internalAccounts) {
  const byPid = new Map();
  for (const r of itemAccounts || []) {
    const pid = String(r?.pid || '').trim();
    const id = String(r?.aid || '').trim();
    if (!pid || !id) continue;
    // Belge carisi ve GRUP İÇİ cari, ürün için cari ÖNERİSİ olarak çıkmamalı —
    // Tahmin Listesi ürünün en büyük carisini otomatik seçiyor, oraya düşerse
    // ERP'ye o gider. Tahmin dışarıya yapılan satışlar üzerinden kuruluyor.
    if (isHiddenAccountId(id) || isInternalAccountId(id, internalAccounts)) continue;
    const arr = byPid.get(pid) || [];
    arr.push({ id, name: r.name || null, qty: Number(r.qty) || 0 });
    byPid.set(pid, arr);
  }
  const out = {};
  for (const [pid, arr] of byPid) {
    const total = arr.reduce((s, x) => s + x.qty, 0);
    out[pid] = arr
      .sort((a, b) => b.qty - a.qty)
      .slice(0, PER_PRODUCT_ACCOUNT_CAP)
      .map((x) => ({ ...x, pct: total > 0 ? (x.qty / total * 100) : 0 }));
  }
  return out;
}

// Server-side aggregate'lerden trader profili kur (raw rows iterate etmek yok)
// products/accounts/companies: [{pid|aid|co: '...', qty: number}, ...]
// itemAccounts (opsiyonel): [{pid, aid, name, qty}] — ürün bazlı cari tahmini için
export function buildTraderProfileFromAggregates(monthlyMap, products, accounts, companies, gGrpFn, itemAccounts, opts) {
  const internal = opts && opts.internalAccounts;
  // Şirket alias birleştirmesi (DTHY → DANE)
  companies = mergeCompanyAliases(companies);
  const grpCounts = {};
  let totalQty = 0;
  for (const c of companies || []) {
    const co = String(c.co || '').toUpperCase().trim();
    const q = Number(c.qty) || 0;
    const grp = gGrpFn ? gGrpFn(co) : 'Diğer';
    grpCounts[grp] = (grpCounts[grp] || 0) + q;
    totalQty += q;
  }
  const mainGroup = Object.entries(grpCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Diğer';
  // Gizlenenler yalnızca listelerden düşer; totalQty yukarıda ham haliyle hesaplandı.
  const sortedCompanies = [...(companies || [])]
    .filter((c) => !isHiddenCompanyCode(c.co))
    .sort((a, b) => (Number(b.qty) || 0) - (Number(a.qty) || 0));
  const sortedProducts = [...(products || [])].sort((a, b) => (Number(b.qty) || 0) - (Number(a.qty) || 0));
  const sortedAccounts = [...(accounts || [])]
    .filter((a) => !isHiddenAccountId(a.aid) && !isInternalAccountId(a.aid, internal))
    .sort((a, b) => (Number(b.qty) || 0) - (Number(a.qty) || 0));
  // { id, name, qty, pct } şeması — name yoksa null kalır, UI sadece id gösterir.
  // allX: detay panelinde gösterilecek tam liste (cache'lenir; products/accounts
  // top 200 ile sınırlı tutulur, companies tam — quota güvenliği için).
  const mapFull = (arr, idKey, cap) => arr.slice(0, cap).map(x => ({
    id: x[idKey],
    name: x.name || null,
    qty: Number(x.qty) || 0,
    pct: totalQty > 0 ? (Number(x.qty) / totalQty * 100) : 0,
    // Ürün grubu hiyerarşisi (Tahmin Listesi: ay → L2 → L3 → ürün)
    ...(x.seg2 ? { seg2: x.seg2 } : {}),  // kategori L2 (ör. "Yem Katkı Maddeleri")
    ...(x.seg ? { seg: x.seg } : {}),     // kategori L3 (ör. "Amino Asit")
  }));
  const allCompanies = mapFull(sortedCompanies, 'co', Infinity);
  const allProducts = mapFull(sortedProducts, 'pid', 200);
  const allDestinations = mapFull(sortedAccounts, 'aid', 200);
  const topCompanies = allCompanies.slice(0, 3);
  const topProducts = allProducts.slice(0, 5);
  const topDestinations = allDestinations.slice(0, 5);
  const keys = Object.keys(monthlyMap).sort();
  const last12Keys = keys.slice(-12);
  const prev12Keys = keys.slice(-24, -12);
  const last12Qty = last12Keys.reduce((s, k) => s + (monthlyMap[k]?.qty || 0), 0);
  const prev12Qty = prev12Keys.reduce((s, k) => s + (monthlyMap[k]?.qty || 0), 0);
  const yoy = prev12Qty > 0 ? ((last12Qty - prev12Qty) / prev12Qty * 100) : null;
  const monthsWithSales = keys.filter(k => (monthlyMap[k]?.qty || 0) > 0).length;
  const intermittenceIndex = keys.length > 0 ? (monthsWithSales / keys.length) : 0;
  const character = intermittenceIndex >= 0.85 ? 'Stabil aylık akış'
    : intermittenceIndex >= 0.6 ? 'Düzensiz akış'
    : 'Lumpy / opportunistic';
  return {
    mainGroup, topCompanies, topProducts, topDestinations,
    allCompanies, allProducts, allDestinations,
    productAccounts: buildProductAccounts(itemAccounts, internal),
    totals: { qty: totalQty, value: 0, count: 0 },
    lastYearTotals: { qty: last12Qty, value: 0 },
    yoy, intermittenceIndex, character,
  };
}

// Aggregate map'i sıralı seri'ye çevir (ay arasındaki boşlukları sıfırla doldurur)
// Returns: { keys: ['2022-01',...], qty: [n,n,...], value: [n,n,...] | null, valueAvailable: bool }
// İçinde bulunulan ayın anahtarı ('YYYY-MM', yerel takvim).
export function currentPartialMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// Cari ay HENÜZ TAMAMLANMADI: ERP sorgusu bugüne kadar geldiği için o ay
// yalnızca geçen günlerin hacmiyle, tam bir ay gibi seriye giriyor. Son
// gözlemin yapay olarak düşük olması modellerin seviyesini ve trendini aşağı
// çekiyor — ayın 10'unda ölçtüğümüzde Theta -%45, Moving Avg -%21, HW -%9.4
// düşük tahmin veriyordu. Bu yüzden cari ay eğitim serisinden çıkarılır;
// tahmin ufku onun yerine cari aydan başlar (zaten tahmin edilmesi gereken ay).
// Yalnızca son anahtar cari aya EŞİTSE düşülür — satışı aylar önce durmuş bir
// trader'ın son gerçek ayı korunur.
function dropCurrentPartialMonth(keys) {
  const cur = currentPartialMonthKey();
  return keys.length && keys[keys.length - 1] === cur ? keys.slice(0, -1) : keys;
}

// ── Tahmin penceresi: içinde bulunulan ayı TAKİP EDEN h ay ─────────────────
// Kural (kullanıcı, 09.10.2026): "6 aylık tahmin" = içinde bulunulan ay HARİÇ
// sonraki 6 ay — Ekim'de hesaplanırsa Kasım–Nisan.
// Seri tamamlanmamış cari ay düşüldüğü için genellikle C-1'de biter; modelin
// ilk noktası C'ye (içinde bulunulan aya) düşüyordu. Tahmin Listesi o ayı
// atladığı için 6 aylık tahmin 5 ay geliyordu, ekran da cari ayı tahmin
// gibi gösteriyordu.
// Çözüm: model ufku `skip` kadar uzatılır, ilk `skip` nokta atılır → tahmin
// tam olarak C+1 … C+h. Model seçimi (geri test) ufuktan bağımsız; atlanan
// noktalar seçimi etkilemez.

/** Son geçmiş aydan içinde bulunulan aya kadar atlanacak tahmin noktası sayısı */
export function forecastSkipMonths(lastKey, currentKey = currentPartialMonthKey()) {
  if (!lastKey) return 0;
  const [ly, lm] = String(lastKey).split('-').map(Number);
  const [cy, cm] = String(currentKey).split('-').map(Number);
  return Math.max(0, (cy * 12 + cm) - (ly * 12 + lm));
}

/** Kırpılmış tahminin ilk ayı ('YYYY-MM') — normalde içinde bulunulan ay + 1 */
export function forecastStartKeyOf(lastKey, skip) {
  return lastKey ? addMonths(lastKey, (skip || 0) + 1) : null;
}

// Yalnızca UFUK uzunluğundaki diziler kırpılır; fitted geçmiş uzunluğunda.
function trimForecast(fc, skip) {
  if (!fc || !skip) return fc;
  const out = { ...fc };
  for (const k of ['point', 'lower', 'upper']) {
    if (Array.isArray(fc[k])) out[k] = fc[k].slice(skip);
  }
  return out;
}

/** selectBestFit sonucundaki tüm modellerin tahminlerinden ilk `skip` noktayı atar */
export function trimFit(fit, skip) {
  if (!fit || !skip) return fit;
  return {
    ...fit,
    results: (fit.results || []).map((r) => (r.forecast ? { ...r, forecast: trimForecast(r.forecast, skip) } : r)),
  };
}

export function mapToSeries(aggMap, opts = {}) {
  const keys = Object.keys(aggMap).sort();
  if (keys.length === 0) return { keys: [], qty: [], value: null, valueAvailable: false };

  // Boşlukları doldur — ilk aydan son aya kadar her ay için varsa al, yoksa 0
  const filled = [];
  let cur = keys[0];
  const last = keys[keys.length - 1];
  while (cur && cur <= last) {
    filled.push(cur);
    cur = addMonths(cur, 1);
  }
  const kept = opts.keepPartialMonth ? filled : dropCurrentPartialMonth(filled);
  if (kept.length === 0) return { keys: [], qty: [], value: null, valueAvailable: false };

  const qty = kept.map(k => (aggMap[k]?.qty ?? 0));
  const valueAvailable = Object.values(aggMap).some(v => v.hasValue);
  const value = valueAvailable ? kept.map(k => (aggMap[k]?.value ?? 0)) : null;

  return {
    keys: kept, qty, value, valueAvailable,
    partialMonthDropped: kept.length !== filled.length ? filled[filled.length - 1] : null,
  };
}

// ──────────────── Holt-Winters Triple Exponential Smoothing ──

// Damped Holt-Winters — additive ve multiplicative iki varyantı dener, en iyi SSE'liyi seçer.
// Period = 12 (yıllık mevsim). Trend damping φ ile uzun vadede şişmeyi önler.
// Sıfır içeren serilerde additive variant otomatik tercih edilir (multiplicative bozulur).

function fitHWAdditive(y, m = 12) {
  if (y.length < m * 2) return null;
  const initLevel = mean(y.slice(0, m));
  const initTrend = (mean(y.slice(m, 2 * m)) - initLevel) / m;
  const initSeas = [];
  for (let i = 0; i < m; i++) initSeas.push(y[i] - initLevel);
  // Mevsim indekslerini sıfır toplamına normalize et
  const seasMean = mean(initSeas);
  for (let i = 0; i < m; i++) initSeas[i] -= seasMean;
  const grid = [0.05, 0.1, 0.2, 0.3];
  const phiGrid = [0.92, 0.96, 1.0];
  let best = null;
  for (const alpha of grid) for (const beta of grid) for (const gamma of grid) for (const phi of phiGrid) {
    const fit = applyHWAdd(y, m, initLevel, initTrend, initSeas, alpha, beta, gamma, phi);
    if (!best || fit.sse < best.sse) best = fit;
  }
  return best;
}
function applyHWAdd(y, m, L0, T0, S0, alpha, beta, gamma, phi) {
  let L = L0, T = T0;
  const S = [...S0];
  const fitted = new Array(y.length);
  let sse = 0;
  for (let t = 0; t < y.length; t++) {
    const sIdx = t % m;
    const sPrev = S[sIdx];
    const yhat = L + phi * T + sPrev;
    fitted[t] = yhat;
    sse += (y[t] - yhat) ** 2;
    const newL = alpha * (y[t] - sPrev) + (1 - alpha) * (L + phi * T);
    const newT = beta * (newL - L) + (1 - beta) * phi * T;
    const newS = gamma * (y[t] - newL) + (1 - gamma) * sPrev;
    L = newL; T = newT; S[sIdx] = newS;
  }
  return { L, T, S, fitted, sse, alpha, beta, gamma, phi, m, kind: 'add' };
}

function fitHWMultiplicative(y, m = 12) {
  if (y.length < m * 2) return null;
  // Multiplicative sadece tüm değerler pozitifse anlamlı — sıfır ay varsa skip
  const allPositive = y.every(v => v > 0);
  if (!allPositive) return null;
  const initLevel = mean(y.slice(0, m));
  if (initLevel <= 0) return null;
  const initTrend = (mean(y.slice(m, 2 * m)) - initLevel) / m;
  const initSeas = [];
  for (let i = 0; i < m; i++) initSeas.push(y[i] / initLevel);
  const grid = [0.05, 0.1, 0.2, 0.3];
  const phiGrid = [0.92, 0.96, 1.0];
  let best = null;
  for (const alpha of grid) for (const beta of grid) for (const gamma of grid) for (const phi of phiGrid) {
    const fit = applyHWMul(y, m, initLevel, initTrend, initSeas, alpha, beta, gamma, phi);
    if (!best || fit.sse < best.sse) best = fit;
  }
  return best;
}
function applyHWMul(y, m, L0, T0, S0, alpha, beta, gamma, phi) {
  let L = L0, T = T0;
  const S = [...S0];
  const fitted = new Array(y.length);
  let sse = 0;
  for (let t = 0; t < y.length; t++) {
    const sIdx = t % m;
    const sPrev = S[sIdx];
    const yhat = (L + phi * T) * sPrev;
    fitted[t] = yhat;
    sse += (y[t] - yhat) ** 2;
    const newL = sPrev > 0 ? alpha * (y[t] / sPrev) + (1 - alpha) * (L + phi * T) : (L + phi * T);
    const newT = beta * (newL - L) + (1 - beta) * phi * T;
    const newS = newL > 0 ? gamma * (y[t] / newL) + (1 - gamma) * sPrev : sPrev;
    L = newL; T = newT; S[sIdx] = newS;
  }
  return { L, T, S, fitted, sse, alpha, beta, gamma, phi, m, kind: 'mul' };
}

function projectHW(fit, h) {
  if (!fit) return null;
  const out = new Array(h);
  // Damped trend için: T toplamı φ + φ² + ... + φ^h = φ(1-φ^h)/(1-φ); φ=1 ise = h
  for (let i = 1; i <= h; i++) {
    const trendSum = fit.phi >= 1 ? i * fit.T : fit.T * fit.phi * (1 - Math.pow(fit.phi, i)) / (1 - fit.phi);
    const sIdx = (fit.fitted.length + i - 1) % fit.m;
    if (fit.kind === 'mul') {
      out[i - 1] = (fit.L + trendSum) * fit.S[sIdx];
    } else {
      out[i - 1] = fit.L + trendSum + fit.S[sIdx];
    }
  }
  return out;
}

export function forecastHoltWinters(series, h) {
  const fitAdd = fitHWAdditive(series, 12);
  const fitMul = fitHWMultiplicative(series, 12);
  // İkisini karşılaştır, daha düşük SSE'li olanı al
  let fit = null;
  if (fitAdd && fitMul) fit = fitAdd.sse <= fitMul.sse ? fitAdd : fitMul;
  else fit = fitAdd || fitMul;
  if (!fit) return asFallback(forecastSeasonalNaive(series, h), 'snaive', 'Holt-Winters durumu kestirilemedi');
  const point = projectHW(fit, h).map(x => Math.max(0, x));
  // Sanity check: forecast tarihçenin maksimumunun 3 katından büyükse muhtemelen patladı
  const histMax = Math.max(...series, 1);
  const sane = point.every(p => p <= histMax * 3);
  if (!sane) return asFallback(forecastSeasonalNaive(series, h), 'snaive', 'Holt-Winters projeksiyonu makul aralıkta değil');
  const residuals = series.map((y, i) => y - fit.fitted[i]);
  const sd = std(residuals);
  const ci = point.map((p, i) => 1.96 * sd * Math.sqrt(i + 1));
  return {
    point,
    lower: point.map((p, i) => Math.max(0, p - ci[i])),
    upper: point.map((p, i) => p + ci[i]),
    fitted: fit.fitted,
    params: { alpha: fit.alpha, beta: fit.beta, gamma: fit.gamma, phi: fit.phi, kind: fit.kind },
  };
}

// Bir model ön koşulları sağlamadığında başka bir modele düşüyor. Sonucu
// ETİKETLEYELİM: aksi halde ekranda "STL+ETS" yazarken arkada Seasonal Naive
// çalışır ve hem model karşılaştırması hem de trader'ın güveni yanlış temele oturur.
function asFallback(res, ranTo, reason) {
  return { ...res, params: { ...(res.params || {}), actualModel: ranTo, fallbackReason: reason } };
}

// ──────────────── STL+ETS (basit klasik dekompozisyon) ───────

// Klasik additive decomposition: trend (centered MA-12) + seasonal (mean per month) + residual
// Trend uzantısı: lineer regresyon; seasonal: sezon indeksini tekrarla
export function forecastSTLETS(series, h) {
  const n = series.length;
  const m = 12;
  if (n < m * 2) return asFallback(forecastSeasonalNaive(series, h), 'snaive', `Dekompozisyon için en az ${m * 2} ay gerekli (var: ${n})`);

  // 1. Trend: 12 aylık MERKEZLİ hareketli ortalama.
  // Çift periyotta (m=12) merkezli MA'da UÇ İKİ gözlem yarım ağırlık alır:
  //   T_i = (0.5·y_{i-6} + y_{i-5} + … + y_{i+5} + 0.5·y_{i+6}) / 12
  // Ağırlık toplamı 0.5 + 11 + 0.5 = 12 olur → serinin seviyesi korunur.
  // (Uçlardan yalnızca birini yarımlamak toplamı 11'e düşürür; trend 11/12 =
  //  %91.7 ile ölçeklenir ve tahmine sistematik %8.3 DÜŞÜK sapma olarak geçer.
  //  Mevsim indeksleri sıfır-ortalamalı normalize edildiği için bu sapma
  //  seasonal'a emilmez, doğrudan tahmine çıkar.)
  const trend = new Array(n).fill(null);
  for (let i = 6; i < n - 6; i++) {
    let s = 0.5 * (series[i - 6] + series[i + 6]);
    for (let j = -5; j <= 5; j++) s += series[i + j];
    trend[i] = s / m;
  }
  // Trend kenarlarını lineer extrapolasyonla doldur
  const validIdx = trend.map((v, i) => v != null ? i : -1).filter(i => i >= 0);
  if (validIdx.length < 2) return asFallback(forecastSeasonalNaive(series, h), 'snaive', 'Trend penceresi kurulamadı');
  const t1 = validIdx[0], t2 = validIdx[validIdx.length - 1];
  const slope = (trend[t2] - trend[t1]) / (t2 - t1);
  for (let i = 0; i < t1; i++) trend[i] = trend[t1] - slope * (t1 - i);
  for (let i = t2 + 1; i < n; i++) trend[i] = trend[t2] + slope * (i - t2);

  // 2. Detrended series
  const detrended = series.map((y, i) => y - trend[i]);

  // 3. Seasonal index (her ay için ortalama detrended değer)
  const seasIdx = new Array(m).fill(0);
  const seasCount = new Array(m).fill(0);
  for (let i = 0; i < n; i++) {
    const k = i % m;
    seasIdx[k] += detrended[i];
    seasCount[k] += 1;
  }
  for (let k = 0; k < m; k++) seasIdx[k] /= (seasCount[k] || 1);
  // Mevsim indekslerini sıfırla normalize et (toplamı 0)
  const seasMean = mean(seasIdx);
  for (let k = 0; k < m; k++) seasIdx[k] -= seasMean;

  // 4. Forecast: trend (lineer extrapolasyon) + seasonal index + residual yokmuş gibi 0
  const lastTrend = trend[n - 1];
  const point = [];
  for (let i = 0; i < h; i++) {
    const trendF = lastTrend + slope * (i + 1);
    const seasF = seasIdx[(n + i) % m];
    point.push(Math.max(0, trendF + seasF));
  }

  // CI: residual stdev
  const fitted = series.map((_, i) => trend[i] + seasIdx[i % m]);
  const residuals = series.map((y, i) => y - fitted[i]);
  const sd = std(residuals);
  const ci = point.map((_, i) => 1.96 * sd * Math.sqrt(i + 1));

  return {
    point,
    lower: point.map((p, i) => Math.max(0, p - ci[i])),
    upper: point.map((p, i) => p + ci[i]),
    fitted,
    params: { trendSlope: slope },
  };
}

// ──────────────── Seasonal Naive ──────────────────────────────

export function forecastSeasonalNaive(series, h) {
  const n = series.length;
  const m = 12;
  if (n === 0) return { point: new Array(h).fill(0), lower: new Array(h).fill(0), upper: new Array(h).fill(0), fitted: [], params: {} };

  const point = new Array(h);
  for (let i = 0; i < h; i++) {
    // Geçen yılın aynı ayı (n-m+i)
    const idx = n - m + i;
    if (idx >= 0 && idx < n) point[i] = series[idx];
    else point[i] = series[n - 1];  // fallback son değer
  }

  // Fitted: her i için series[i-m] (varsa)
  const fitted = series.map((_, i) => i >= m ? series[i - m] : series[i]);
  const residuals = series.slice(m).map((y, i) => y - fitted[i + m]);
  const sd = std(residuals);
  const ci = point.map((_, i) => 1.96 * sd * Math.sqrt(Math.floor(i / m) + 1));

  return {
    point,
    lower: point.map((p, i) => Math.max(0, p - ci[i])),
    upper: point.map((p, i) => p + ci[i]),
    fitted,
    params: {},
  };
}

// ──────────────── Croston (TSB variant) ───────────────────────

// Intermittent demand için. α'yı 0.1-0.3 arası optimize eder.
export function forecastCroston(series, h, opts = {}) {
  const sba = opts.sba === true;
  const n = series.length;
  if (n === 0) return { point: new Array(h).fill(0), lower: new Array(h).fill(0), upper: new Array(h).fill(0), fitted: [], params: {} };

  // α grid search — bir-adım-ileri (out-of-sample) SSE ile
  const alphas = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3];
  let best = null;
  for (const alpha of alphas) {
    const fit = applyCroston(series, alpha, sba);
    if (!best || fit.sse < best.sse) best = fit;
  }

  const forecast = best.lastForecast;  // Croston çıktısı sabittir (level forecast)
  const point = new Array(h).fill(Math.max(0, forecast));
  const sd = std(best.fitted.map((f, i) => series[i] - f));
  const ci = point.map((_, i) => 1.96 * sd * Math.sqrt(i + 1));

  return {
    point,
    lower: point.map((p, i) => Math.max(0, p - ci[i])),
    upper: point.map((p, i) => p + ci[i]),
    fitted: best.fitted,
    params: { alpha: best.alpha, sba, Z: best.Z, P: best.P },
  };
}

// İki durum tutulur: Z (sıfır olmayan talebin düzlenmiş büyüklüğü) ve
// P (talepler arası düzlenmiş aralık). Dönem başına tahmin = Z / P.
//
// sba=true → Syntetos-Boylan Approximation: Croston'un Z/P kestirimi dönem başına
// talep için YUKARI yönlü biased'dır (aralık dağılımının tersinin beklentisi ≠
// beklentinin tersi). SBA bunu (1 - α/2) ile düzeltir.
function applyCroston(series, alpha, sba = false) {
  const corr = sba ? (1 - alpha / 2) : 1;
  const nzIdx = [];
  for (let i = 0; i < series.length; i++) if (series[i] > 0) nzIdx.push(i);

  // P başlangıcı: gözlenen ortalama talepler-arası aralık. (Sabit 1 ile başlamak
  // baştaki sıfır serisini yok sayar ve oranı sistematik olarak şişirir.)
  let initP = 1;
  if (nzIdx.length > 1) initP = (nzIdx[nzIdx.length - 1] - nzIdx[0]) / (nzIdx.length - 1);
  else if (nzIdx.length === 1) initP = nzIdx[0] + 1;
  if (!(initP > 0)) initP = 1;

  let Z = 0, P = initP;
  let lastNonzeroIdx = -1;
  let initialized = false;
  const fitted = new Array(series.length).fill(0);
  let sse = 0;

  for (let t = 0; t < series.length; t++) {
    const yt = series[t];
    // t için tahmin, y_t GÖRÜLMEDEN önceki durumdan üretilir. (Önceki sürüm
    // güncellemeden SONRA yazıyordu; fitted[t] kendi gözlemini içerdiği için
    // SSE yapay olarak düşüyor ve α grid'i daima en büyük α'yı seçiyordu.)
    const f = initialized && P > 0 ? (Z / P) * corr : 0;
    fitted[t] = f;
    sse += (yt - f) ** 2;

    if (yt > 0) {
      if (!initialized) {
        Z = yt;
        P = initP;
        initialized = true;
      } else {
        const interval = t - lastNonzeroIdx;
        Z = alpha * yt + (1 - alpha) * Z;
        P = alpha * interval + (1 - alpha) * P;
      }
      lastNonzeroIdx = t;
    }
  }
  return {
    Z, P, alpha, sba,
    lastForecast: initialized && P > 0 ? (Z / P) * corr : 0,
    fitted, sse,
  };
}

// ──────────────── Theta Method ────────────────────────────────

// Klasik Theta — y'yi iki "theta line"a ayırır:
//   theta=0 → tarihsel lineer regresyon doğrusu (trend yakalar)
//   theta=2 → 2y - theta0 (varyasyonu güçlendirir)
// Tahmin: theta0 (uzatılmış lineer) + theta2 (SES ile düzeltilmiş) ortalaması
// Küçük serilerde Seasonal Naive'i sık yener, M3/M4 yarışmalarında üst sıralarda.
export function forecastTheta(series, h) {
  const n = series.length;
  if (n < 4) return asFallback(forecastSeasonalNaive(series, h), 'snaive', `Theta için en az 4 ay gerekli (var: ${n})`);

  // Lineer regresyon: y = a + b*t
  const xMean = (n - 1) / 2;
  const yMean = mean(series);
  let num = 0, denom = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (series[i] - yMean);
    denom += (i - xMean) ** 2;
  }
  const slope = denom !== 0 ? num / denom : 0;
  const intercept = yMean - slope * xMean;
  const theta0 = i => intercept + slope * i;

  // Theta=2 line: 2y - theta0
  const theta2Series = series.map((y, i) => 2 * y - theta0(i));

  // SES (Simple Exponential Smoothing) on theta2 — alpha grid search
  const alphaGrid = [0.05, 0.1, 0.2, 0.3, 0.5, 0.7];
  let bestAlpha = 0.2, bestSSE = Infinity, bestLevel = theta2Series[0];
  for (const a of alphaGrid) {
    let lvl = theta2Series[0];
    let sse = 0;
    for (let t = 1; t < n; t++) {
      const yhat = lvl;
      sse += (theta2Series[t] - yhat) ** 2;
      lvl = a * theta2Series[t] + (1 - a) * lvl;
    }
    if (sse < bestSSE) { bestSSE = sse; bestAlpha = a; bestLevel = lvl; }
  }

  // Fitted values: ortalama (theta0(t) + SES of theta2 up to t)
  const fitted = new Array(n);
  let lvl = theta2Series[0];
  for (let t = 0; t < n; t++) {
    fitted[t] = (theta0(t) + lvl) / 2;
    lvl = bestAlpha * theta2Series[t] + (1 - bestAlpha) * lvl;
  }

  // h-step forecast
  const point = [];
  for (let hi = 1; hi <= h; hi++) {
    const t0F = intercept + slope * (n + hi - 1);
    const t2F = bestLevel;
    point.push(Math.max(0, (t0F + t2F) / 2));
  }
  const residuals = series.map((y, i) => y - fitted[i]);
  const sd = std(residuals);
  const ci = point.map((_, i) => 1.96 * sd * Math.sqrt(i + 1));
  return {
    point,
    lower: point.map((p, i) => Math.max(0, p - ci[i])),
    upper: point.map((p, i) => p + ci[i]),
    fitted,
    params: { slope, alpha: bestAlpha },
  };
}

// ──────────────── Holt's Linear Trend (damped) ────────────────

// Mevsimsiz, sadece seviye + trend (damping ile). Trendli ama mevsim deseni
// olmayan seriler (B2C marka satışları, yeni başlayan trader'lar) için ideal.
export function forecastHoltLinear(series, h) {
  const n = series.length;
  if (n < 3) return asFallback(forecastSeasonalNaive(series, h), 'snaive', `Holt için en az 3 ay gerekli (var: ${n})`);

  const initLevel = series[0];
  const initTrend = series[1] - series[0];
  const grid = [0.05, 0.1, 0.2, 0.3, 0.5];
  const phiGrid = [0.85, 0.92, 0.96, 1.0];
  let best = null;
  for (const alpha of grid) for (const beta of grid) for (const phi of phiGrid) {
    let L = initLevel, T = initTrend;
    const fitted = new Array(n);
    let sse = 0;
    for (let t = 0; t < n; t++) {
      const yhat = L + phi * T;
      fitted[t] = yhat;
      sse += (series[t] - yhat) ** 2;
      const newL = alpha * series[t] + (1 - alpha) * (L + phi * T);
      const newT = beta * (newL - L) + (1 - beta) * phi * T;
      L = newL; T = newT;
    }
    if (!best || sse < best.sse) best = { L, T, alpha, beta, phi, fitted, sse };
  }
  const point = [];
  for (let i = 1; i <= h; i++) {
    const trendSum = best.phi >= 1 ? i * best.T : best.T * best.phi * (1 - Math.pow(best.phi, i)) / (1 - best.phi);
    point.push(Math.max(0, best.L + trendSum));
  }
  const residuals = series.map((y, i) => y - best.fitted[i]);
  const sd = std(residuals);
  const ci = point.map((_, i) => 1.96 * sd * Math.sqrt(i + 1));
  return {
    point,
    lower: point.map((p, i) => Math.max(0, p - ci[i])),
    upper: point.map((p, i) => p + ci[i]),
    fitted: best.fitted,
    params: { alpha: best.alpha, beta: best.beta, phi: best.phi },
  };
}

// ──────────────── Outlier STL+ETS ─────────────────────────────

// STL+ETS'in outlier'a dayanıklı versiyonu — IQR (interquartile range)
// kullanarak aşırı değerleri tespit eder, medyan ile değiştirir, sonra
// klasik dekompozisyon uygular. Tek vessel sevkiyatları gibi büyük
// noktasal anomaliler tahminleri bozmasın.
export function forecastSTLETSOutlier(series, h) {
  const n = series.length;
  if (n < 24) return asFallback(forecastSTLETS(series, h), 'stl', `Outlier eşiği için en az 24 ay gerekli (var: ${n})`);

  // ── Aralıklı (intermittent/lumpy) seri koruması ──────────────────────────
  // Sevkiyat bazlı serilerde ayların çoğu sıfırdır. Ham seride Q1=Q3=0 çıkar,
  // IQR=0 olur ve eşik hi=0'a çöker; o zaman GERÇEK her sevkiyat "outlier"
  // sayılıp yerel medyan (=0) ile değiştirilir → talebin tamamı silinir.
  // Bu yüzden: (a) eşik yalnızca sıfır olmayan gözlemlerden kurulur,
  // (b) sıfırlar hiçbir zaman outlier değildir (talep yok, hata değil),
  // (c) aykırı değer medyana ezilmez, eşiğe KIRPILIR (winsorize) — böylece
  //     büyük ama gerçek sevkiyatın hacmi yok olmaz, sadece etkisi sınırlanır.
  const nonZeroCount = series.reduce((c, v) => c + (v > 0 ? 1 : 0), 0);
  const zeroRatio = 1 - nonZeroCount / n;
  const thresholdFromNonZeroOnly = zeroRatio > 0.2;

  const cleaned = [...series];
  const win = 12;
  for (let t = 0; t < n; t++) {
    if (!(series[t] > 0)) continue;                 // sıfır ay → dokunma
    const start = Math.max(0, t - win), end = Math.min(n, t + win + 1);
    let w = series.slice(start, end).filter(v => v != null);
    if (thresholdFromNonZeroOnly) w = w.filter(v => v > 0);
    if (w.length < 5) continue;                     // eşik kurmak için çok az gözlem
    w.sort((a, b) => a - b);
    const q1 = quantileSorted(w, 0.25);
    const q3 = quantileSorted(w, 0.75);
    const med = quantileSorted(w, 0.5);
    let iqr = q3 - q1;
    if (!(iqr > 0)) {
      // IQR yine çöktüyse MAD'e düş (normal dağılımda IQR ≈ 1.349 · 1.4826 · MAD)
      const dev = w.map(v => Math.abs(v - med)).sort((a, b) => a - b);
      iqr = 1.349 * 1.4826 * quantileSorted(dev, 0.5);
    }
    if (!(iqr > 0)) continue;                       // pencere sabit → temizlenecek şey yok
    const lo = q1 - 3 * iqr, hi = q3 + 3 * iqr;
    if (series[t] > hi) cleaned[t] = hi;
    else if (series[t] < lo) cleaned[t] = Math.max(0, lo);
  }

  const res = forecastSTLETS(cleaned, h);
  const removed = cleaned.reduce((c, v, i) => c + (v !== series[i] ? 1 : 0), 0);
  return { ...res, params: { ...(res.params || {}), outliersClipped: removed, zeroRatio } };
}

// ──────────────── Moving Average ──────────────────────────────

export function forecastMovingAverage(series, h, window = 3) {
  const n = series.length;
  if (n < window) return asFallback(forecastSeasonalNaive(series, h), 'snaive', `Hareketli ortalama için en az ${window} ay gerekli (var: ${n})`);

  const lastAvg = mean(series.slice(-window));
  const point = new Array(h).fill(Math.max(0, lastAvg));

  // Fitted: her i için son window'un ortalaması
  const fitted = series.map((_, i) => i >= window ? mean(series.slice(i - window, i)) : series[i]);
  const residuals = series.slice(window).map((y, i) => y - fitted[i + window]);
  const sd = std(residuals);
  const ci = point.map((_, i) => 1.96 * sd * Math.sqrt(i + 1));

  return {
    point,
    lower: point.map((p, i) => Math.max(0, p - ci[i])),
    upper: point.map((p, i) => p + ci[i]),
    fitted,
    params: { window },
  };
}

// ──────────────── Backtest metrikleri ─────────────────────────
//
// NEDEN MAPE DEĞİL: MAPE = ortalama(|gerçek−tahmin| / |gerçek|). Gerçek değer
// sıfıra yaklaştıkça terim patlar, sıfırda tanımsızdır. Eski kod bölen'i
// max(|gerçek|, 1) ile "koruyordu" — ama seri KG cinsinden olduğu için sıfır
// satışlı bir ay |0 − 400000| / 1 = %40.000.000 katkı yapıyordu. Tek bir sıfır ay
// metriği anlamsız hale getiriyor; lumpy/opportunistic tabloda MAPE'nin yüzbinleri
// görmesinin sebebi buydu. Değeri 10'a bölmek bu bilgi kaybını gizler, düzeltmez —
// üstelik metrik model SEÇİMİNİ de sürüklüyor, yani yalnızca kozmetik bir sorun değil.
//
// KULLANILANLAR
//   WAPE = Σ|gerçek−tahmin| / Σgerçek
//     Toplulaştırıp böler: sıfır bir ay payı şişirmez, yalnızca hatasını ekler.
//     Tedarik zincirinde standart metrik (MAD/Mean). "Toplam sapma / toplam hacim"
//     olarak okunur — iş tarafına anlatılabilir tek yüzde budur.
//   MASE = MAE / MAE_naive
//     Mevsimsel naive tahminin eğitim setindeki hatasına oranlar. Ölçekten
//     bağımsız, sıfırlarda tanımlı, seriler arası karşılaştırılabilir.
//     < 1  → naive'den İYİ,  > 1 → naive'den kötü. Model seçimi buna göre yapılır
//     (Hyndman & Koehler'in aralıklı/kesikli talep için önerdiği metrik).
//   MAPE de hesaplanır ama YALNIZCA bilgi amaçlı; sıfır aylar hariç tutulur ve
//   sıfır ay varsa güvenilmez olduğu işaretlenir.
//
// ROLLING ORIGIN: tek bir holdout penceresi yüksek varyanslıdır — son 6 ayda
// tesadüfen iyi olan model kazanır. Birden fazla katman (fold) üzerinden
// ortalama alınır.

// Sıralı dizide lineer interpolasyonlu quantile (R type-7 / Excel PERCENTILE).
// Math.floor(len*p) indekslemesi küçük pencerelerde Q1/Q3'ü aynı değere
// çökertebiliyordu; interpolasyon bunu engeller.
function quantileSorted(sorted, p) {
  const k = sorted.length;
  if (k === 0) return 0;
  if (k === 1) return sorted[0];
  const pos = (k - 1) * p;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (pos - lo) * (sorted[hi] - sorted[lo]);
}

function safeMean(arr) {
  const v = arr.filter((x) => Number.isFinite(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

// Eğitim setindeki mevsimsel naive hatası — MASE'in bölenidir.
// m=12 için yeterli veri yoksa m=1 (basit naive) ile hesaplanır.
function naiveMAE(train) {
  // Serinin ölçeği — bölenin ANLAMLI ölçüde sıfırdan farklı olduğunu doğrulamak için.
  // Mükemmel periyodik seride m=12 farkları ~1e-11 çıkar; bunu bölen olarak kullanmak
  // MASE'i iki kayan-nokta gürültüsünün oranına çevirir (rastgele büyük sayı) ve
  // model seçimini bozar. Ölçeğe göreli bir eşik koyup m=1'e düşüyoruz.
  const scale = safeMean(train.map((x) => Math.abs(Number(x) || 0))) || 0;
  const eps = Math.max(scale * 1e-6, Number.EPSILON);
  for (const m of [12, 1]) {
    if (train.length > m) {
      const diffs = [];
      for (let i = m; i < train.length; i++) diffs.push(Math.abs(train[i] - train[i - m]));
      const mae = safeMean(diffs);
      if (mae != null && mae > eps) return mae;
    }
  }
  return null;
}

// Tek pencere için metrikler
function foldMetrics(actual, pred) {
  let absErr = 0, signedErr = 0, sumActual = 0;
  const pctErrs = [];
  let zeroMonths = 0;
  for (let i = 0; i < actual.length; i++) {
    const a = Number(actual[i]) || 0;
    const f = Number(pred[i]) || 0;
    absErr += Math.abs(a - f);
    signedErr += (f - a);                       // + fazla tahmin, − eksik tahmin
    sumActual += Math.abs(a);
    if (a === 0) zeroMonths++;
    else pctErrs.push(Math.abs(a - f) / Math.abs(a));
  }
  return {
    absErr,
    signedErr,
    sumActual,
    n: actual.length,
    mae: actual.length ? absErr / actual.length : null,
    mapeRaw: pctErrs.length ? (pctErrs.reduce((x, y) => x + y, 0) / pctErrs.length) * 100 : null,
    zeroMonths,
  };
}

// Rolling-origin backtest — KATMANLARI toplar (metrik hesabından ayrı tutulur).
// Katmanların tahminlerini geri döndürmesi, model KOMBİNASYONUNUN hiç ek model
// koşturmadan aynı katmanlar üzerinden değerlendirilmesini sağlıyor.
// modelFn: (series, h) => { point, lower?, upper? }
// Döner: { folds: [{ cut, test, pred, lower, upper, naive }], holdout } | null
export function backtestFolds(modelFn, series, holdout = 6, maxFolds = 3) {
  const n = series.length;
  const MIN_TRAIN = 18;                       // mevsimsellik için makul alt sınır
  if (n < MIN_TRAIN + holdout) return null;

  const folds = [];
  for (let f = maxFolds; f >= 1; f--) {
    const cut = n - holdout * f;
    if (cut < MIN_TRAIN) continue;            // bu katman için eğitim verisi yetersiz
    const train = series.slice(0, cut);
    const test = series.slice(cut, cut + holdout);
    if (test.length === 0) continue;

    let res;
    try { res = modelFn(train, test.length); } catch (_) { continue; }
    if (!res || !res.point) continue;

    folds.push({
      cut,
      test,
      pred: res.point.slice(0, test.length),
      lower: Array.isArray(res.lower) ? res.lower.slice(0, test.length) : null,
      upper: Array.isArray(res.upper) ? res.upper.slice(0, test.length) : null,
      naive: naiveMAE(train),
    });
  }
  return folds.length ? { folds, holdout } : null;
}

// Katmanlardan metrikler. Döner:
//   wape  — Σ|hata| / Σhacim (%). Ekranda gösterilen ölçüt; sıfır aylarda patlamaz.
//   mase  — MAE / mevsimsel-naive MAE. Model SEÇİM ölçütü; ölçekten bağımsız.
//   bias  — Σ(tahmin − gerçek) / Σhacim (%). İşaretli: + fazla, − eksik tahmin.
//           Hacim planlamasında WAPE'den kritik: %20 WAPE'nin dengeli mi yoksa
//           tek yönlü mi olduğunu ancak bu ayırt ediyor.
//   horizonWape — dönem TOPLAMI bazında sapma (%). Aralıklı serilerde asıl ölçüt.
//   coverage — gerçek değerin [lower, upper] içinde kaldığı ayların oranı (%).
//           Nominal %95 hedefine karşı aralıkların gerçekten kalibre olup
//           olmadığını gösterir (senaryo/risk ekranı buna dayanıyor).
export function metricsFromFolds(bt) {
  if (!bt || !bt.folds || bt.folds.length === 0) return null;
  let absErrTotal = 0, signedErrTotal = 0, actualTotal = 0, zeroTotal = 0;
  let inInterval = 0, intervalMonths = 0;
  let horizonAbsErr = 0;                        // katman TOPLAMI bazında hata
  const maseParts = [], mapeParts = [];

  for (const fold of bt.folds) {
    const m = foldMetrics(fold.test, fold.pred);
    horizonAbsErr += Math.abs(sum(fold.pred) - sum(fold.test));
    absErrTotal += m.absErr;
    signedErrTotal += m.signedErr;
    actualTotal += m.sumActual;
    zeroTotal += m.zeroMonths;
    if (m.mae != null && fold.naive) maseParts.push(m.mae / fold.naive);
    if (m.mapeRaw != null) mapeParts.push(m.mapeRaw);

    if (fold.lower && fold.upper) {
      for (let i = 0; i < fold.test.length; i++) {
        const lo = Number(fold.lower[i]), up = Number(fold.upper[i]);
        if (!Number.isFinite(lo) || !Number.isFinite(up)) continue;
        intervalMonths++;
        if (fold.test[i] >= lo && fold.test[i] <= up) inInterval++;
      }
    }
  }

  return {
    wape: actualTotal > 0 ? (absErrTotal / actualTotal) * 100 : null,
    mase: maseParts.length ? safeMean(maseParts) : null,
    mape: mapeParts.length ? safeMean(mapeParts) : null,
    bias: actualTotal > 0 ? (signedErrTotal / actualTotal) * 100 : null,
    // Dönem TOPLAMI sapması: |Σtahmin − Σgerçek| / Σgerçek.
    // Aralıklı/vessel serilerde AY BAZINDA sapma (WAPE) yapısal olarak yüksektir
    // — sevkiyatın hangi aya düşeceği tahmin edilemez. Planlamada karar verilen
    // şey dönemin TOPLAM hacmi olduğu için asıl ölçüt budur; ay bazındaki
    // kaymalar burada birbirini götürür.
    horizonWape: actualTotal > 0 ? (horizonAbsErr / actualTotal) * 100 : null,
    coverage: intervalMonths > 0 ? (inInterval / intervalMonths) * 100 : null,
    // Sıfır satışlı ay varsa MAPE'ye güvenilmez (o aylar dışlandı)
    mapeReliable: zeroTotal === 0,
    folds: bt.folds.length,
    holdout: bt.holdout,
  };
}

// Rolling-origin backtest metrikleri (tek adımda).
export function backtestMetrics(modelFn, series, holdout = 6, maxFolds = 3) {
  return metricsFromFolds(backtestFolds(modelFn, series, holdout, maxFolds));
}

// Geriye dönük uyumluluk: eski çağrılar MAPE bekliyordu. Artık WAPE dönüyor —
// tek pencerede sıfır aylarda patlayan değer yerine anlamlı bir sapma yüzdesi.
export function backtestMAPE(modelFn, series, holdout = 6) {
  const m = backtestMetrics(modelFn, series, holdout, 1);
  return m ? m.wape : null;
}

// ──────────────── Best Fit selector ───────────────────────────

// Elementwise medyan — kombinasyon için. Medyan (ortalama değil) seçildi:
// tek bir modelin patlaması (ör. trend projeksiyonunun şişmesi) sonucu
// sürüklemiyor. M4 yarışmasında basit kombinasyonların tek model seçimini
// yenmesinin ana sebebi budur.
function medianAcross(vectors, i) {
  const vals = [];
  for (const v of vectors) {
    const x = Number(v?.[i]);
    if (Number.isFinite(x)) vals.push(x);
  }
  if (vals.length === 0) return null;
  vals.sort((a, b) => a - b);
  const k = vals.length;
  return k % 2 ? vals[(k - 1) / 2] : (vals[k / 2 - 1] + vals[k / 2]) / 2;
}

// Tüm modelleri koştur, rolling-origin backtest metriklerini hesapla, en iyisini seç.
//
// SIRALAMA: TEK ölçüt üzerinden. Önceki sürüm `mase ?? wape ?? mape` ile
// sıralıyordu; MASE (~0.5-2) ile WAPE (~5-100) aynı sort'ta karışınca MASE'i
// olmayan bir model her zaman öne geçiyordu. Artık önce MASE'i olan modeller
// kendi aralarında sıralanır; hiçbirinde MASE yoksa tümü WAPE ile, o da yoksa
// MAPE ile sıralanır — ölçütler asla karışmaz.
export function selectBestFit(series, h) {
  const intermittence = (series.filter(x => x > 0).length / series.length);
  const cls = classifySeries(series);
  // Aralıklılık kararı ADI/CV² taksonomisinden gelir (Syntetos-Boylan-Croston).
  // Önceki sürümde iki ayrı tanım vardı (bu satırda %60 eşiği, classifySeries'te
  // ADI 1.32) ve birbiriyle çelişiyordu.
  const isIntermittent = cls.type === 'intermittent' || cls.type === 'lumpy';

  const models = [
    { id: 'hw',         label: 'Holt-Winters',    fn: (s, hh) => forecastHoltWinters(s, hh) },
    { id: 'stlOut',     label: 'Outlier STL+ETS', fn: (s, hh) => forecastSTLETSOutlier(s, hh) },
    { id: 'theta',      label: 'Theta',           fn: (s, hh) => forecastTheta(s, hh) },
    { id: 'holtLin',    label: "Holt's Linear",   fn: (s, hh) => forecastHoltLinear(s, hh) },
    { id: 'stl',        label: 'STL+ETS',         fn: (s, hh) => forecastSTLETS(s, hh) },
    { id: 'snaive',     label: 'Seasonal Naive',  fn: (s, hh) => forecastSeasonalNaive(s, hh) },
    { id: 'croston',    label: 'Croston',         fn: (s, hh) => forecastCroston(s, hh), onlyIfIntermittent: true },
    { id: 'crostonSba', label: 'Croston-SBA',     fn: (s, hh) => forecastCroston(s, hh, { sba: true }), onlyIfIntermittent: true },
    { id: 'ma3',        label: 'Moving Avg (3)',  fn: (s, hh) => forecastMovingAverage(s, hh, 3) },
  ];

  const holdout = Math.max(3, Math.min(6, Math.floor(series.length / 6)));
  // Son 12 ayın hacmi — "her zaman sıfır tahmin et" gibi dejenere kazananları
  // ayıklamak için referans.
  const recentVolume = sum(series.slice(-12));

  const results = [];
  const foldsById = new Map();
  for (const m of models) {
    if (m.onlyIfIntermittent && !isIntermittent) {
      results.push({ id: m.id, label: m.label, mape: null, forecast: null, skipped: true, reason: `Seri aralıklı değil (${cls.type})` });
      continue;
    }
    try {
      const forecast = m.fn(series, h);
      const bt = backtestFolds(m.fn, series, holdout, 3);
      if (bt) foldsById.set(m.id, bt);
      results.push(buildResultRow(m, forecast, metricsFromFolds(bt), recentVolume));
    } catch (e) {
      results.push({
        id: m.id, label: m.label, forecast: null, skipped: true, reason: e.message,
        wape: null, mase: null, mape: null, bias: null, coverage: null, mapeReliable: false, folds: 0,
      });
    }
  }

  // ── Kombinasyon: katkı veren modellerin elementwise MEDYANI ────────────────
  // Aynı backtest katmanları yeniden kullanıldığı için EK MODEL KOŞUMU YOK;
  // kombinasyonun metrikleri diğer modellerle bire bir karşılaştırılabilir.
  const contributors = results.filter((r) => !r.skipped && !r.degenerate && r.forecast?.point && foldsById.has(r.id));
  if (contributors.length >= 3) {
    const pts = contributors.map((r) => r.forecast.point);
    const los = contributors.map((r) => r.forecast.lower);
    const ups = contributors.map((r) => r.forecast.upper);
    const point = Array.from({ length: h }, (_, i) => medianAcross(pts, i) ?? 0);

    // Katmanları cut'a göre hizala; her (cut, ay) için medyan al.
    const cuts = [...new Set(contributors.flatMap((r) => foldsById.get(r.id).folds.map((f) => f.cut)))].sort((a, b) => a - b);
    const ensFolds = [];
    for (const cut of cuts) {
      const mates = contributors
        .map((r) => foldsById.get(r.id).folds.find((f) => f.cut === cut))
        .filter(Boolean);
      if (mates.length < 3) continue;
      const ref = mates[0];
      const preds = mates.map((f) => f.pred);
      ensFolds.push({
        cut,
        test: ref.test,
        pred: ref.test.map((_, i) => medianAcross(preds, i) ?? 0),
        lower: ref.test.map((_, i) => medianAcross(mates.map((f) => f.lower), i)),
        upper: ref.test.map((_, i) => medianAcross(mates.map((f) => f.upper), i)),
        naive: ref.naive,
      });
    }

    const ensForecast = {
      point,
      lower: Array.from({ length: h }, (_, i) => Math.max(0, medianAcross(los, i) ?? point[i])),
      upper: Array.from({ length: h }, (_, i) => medianAcross(ups, i) ?? point[i]),
      fitted: [],
      params: { members: contributors.map((r) => r.id), combine: 'median' },
    };
    const ensMetrics = ensFolds.length ? metricsFromFolds({ folds: ensFolds, holdout }) : null;
    results.push(buildResultRow(
      { id: 'ens', label: `Kombinasyon (${contributors.length} model)` },
      ensForecast, ensMetrics, recentVolume,
    ));
  }

  // ── Sıralama: tek ölçüt, karışma yok ──────────────────────────────────────
  // Ölçüt seri tipine göre seçilir:
  //  • smooth/erratic → MASE. Her ay satış var; ayın doğru tahmin edilmesi
  //    doğrudan iş değeri taşıyor.
  //  • intermittent/lumpy → dönem TOPLAMI sapması (horizonWape). Sevkiyatın
  //    hangi aya düşeceği yapısal olarak tahmin edilemez; ay bazında ölçmek
  //    modelleri gürültüye göre sıralar. Bu serilerde planın değeri toplam
  //    hacimde — geçici toplulaştırma (temporal aggregation) yaklaşımı.
  const usable = results.filter((r) => !r.skipped && r.forecast);
  const preferred = isIntermittent
    ? ['horizonWape', 'mase', 'wape', 'mape']
    : ['mase', 'wape', 'horizonWape', 'mape'];
  const metricKey = preferred.find((k) => usable.some((r) => r[k] != null)) || 'mase';
  const ranked = usable
    .filter((r) => r[metricKey] != null)
    // Dejenere modeller (hacim varken sıfır tahmin) hiçbir zaman kazanamaz.
    .sort((a, b) => (a.degenerate === b.degenerate ? a[metricKey] - b[metricKey] : (a.degenerate ? 1 : -1)));

  const bestId = ranked.length > 0 ? ranked[0].id : (isIntermittent ? 'crostonSba' : 'hw');
  const metricLabel = { mase: 'MASE', wape: 'Aylık sapma (WAPE)', horizonWape: 'Dönem toplamı sapması', mape: 'MAPE' }[metricKey];
  // rankedIds: UI "en doğru 3 model" listesini bununla kurar
  return {
    bestId, results, ranked: ranked.map((r) => r.id),
    metricKey, metricLabel, holdout,
    intermittence, isIntermittent, seriesType: cls.type,
  };
}

// Model sonucunu tek yerde kur — metrikler + şeffaflık alanları.
function buildResultRow(m, forecast, bt, recentVolume) {
  const point = forecast?.point || [];
  const fcTotal = sum(point);
  // Seride hacim varken tahminin tamamı sıfırsa model bilgi üretmiyor:
  // lumpy serilerde "her zaman 0 tahmin et" MASE'i düşürüp kazanabiliyor.
  const degenerate = recentVolume > 0 && fcTotal <= 0;
  return {
    id: m.id, label: m.label, forecast, skipped: false, degenerate,
    wape: bt?.wape ?? null,
    mase: bt?.mase ?? null,
    mape: bt?.mape ?? null,
    bias: bt?.bias ?? null,
    horizonWape: bt?.horizonWape ?? null,
    coverage: bt?.coverage ?? null,
    mapeReliable: bt?.mapeReliable ?? false,
    folds: bt?.folds ?? 0,
    // Model ön koşulları sağlanmadıysa gerçekte hangi model koştu
    actualModel: forecast?.params?.actualModel ?? null,
    fallbackReason: forecast?.params?.fallbackReason ?? null,
  };
}

// ──────────────── Trader Profile ──────────────────────────────

// rows: raw historical-sales records
// gGrpFn: (companyCode) => groupName (App.jsx'ten gGrp fonksiyonu)
// monthlyAgg: aggregateMonthly() çıktısı (zaten hesaplanmış)
export function buildTraderProfile(rows, gGrpFn, monthlyAgg, opts) {
  const internal = opts && opts.internalAccounts;
  const totalRows = rows.length;
  if (totalRows === 0) {
    return {
      mainGroup: '-',
      topCompanies: [],
      topProducts: [],
      topDestinations: [],
      productAccounts: {},
      totals: { qty: 0, value: 0, count: 0 },
      lastYearTotals: { qty: 0, value: 0 },
      yoy: null,
      intermittenceIndex: 0,
      character: '-',
    };
  }

  // Grup şirket: salesdataareaid'den (mserp_salesdataareaid: 'dthy', 'dane' gibi)
  // gGrpFn beklenen çıktı: 'TYRO Anadolu' vb. — companyCode CGRP key formatında olmalı (büyük harf)
  const grpCounts = {};
  const compCounts = {};
  const prodCounts = {};
  const destCounts = {};
  // id → name map'leri (entity'den okunan ad alanları)
  const compNames = {};
  const prodNames = {};
  const prodSegs = {};
  const prodSegs2 = {};
  const destNames = {};
  // Ürün × müşteri: `${pid}||${aid}` → qty (ürün bazlı cari tahmini için)
  const prodDestCounts = {};
  let totalQty = 0, totalValue = 0, totalCount = 0;

  for (const r of rows) {
    // Şirket alias birleştirmesi (DTHY → DANE)
    const co = aliasCompany(r.mserp_salesdataareaid);
    const grp = gGrpFn ? gGrpFn(co) : 'Diğer';
    const q = Number(r.mserp_quantity) || 0;
    grpCounts[grp] = (grpCounts[grp] || 0) + q;
    compCounts[co] = (compCounts[co] || 0) + q;
    if (co && !compNames[co] && r.mserp_trycompanyname) {
      compNames[co] = String(r.mserp_trycompanyname).trim() || null;
    }

    const p = String(r.mserp_productid || '').trim();
    if (p) {
      prodCounts[p] = (prodCounts[p] || 0) + q;
      if (!prodNames[p] && r.mserp_tryitemname) {
        prodNames[p] = String(r.mserp_tryitemname).trim() || null;
      }
      if (!prodSegs2[p] && r.mserp_trycategorylevel2) {
        prodSegs2[p] = String(r.mserp_trycategorylevel2).trim() || null;
      }
      if (!prodSegs[p] && r.mserp_trycategorylevel3) {
        prodSegs[p] = String(r.mserp_trycategorylevel3).trim() || null;
      }
    }

    const d = String(r.mserp_toaccountid || '').trim();
    if (d) {
      destCounts[d] = (destCounts[d] || 0) + q;
      if (!destNames[d] && r.mserp_accountname) {
        destNames[d] = String(r.mserp_accountname).trim() || null;
      }
      if (p) {
        const pdKey = `${p}||${d}`;
        prodDestCounts[pdKey] = (prodDestCounts[pdKey] || 0) + q;
      }
    }

    totalQty += q;
    if (r.mserp_amountmst != null) totalValue += Number(r.mserp_amountmst) || 0;
    totalCount += 1;
  }

  const mainGroup = Object.entries(grpCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Diğer';
  // allX: detay panelinde tam liste (products/accounts top 200, companies tam).
  const allCompanies = Object.entries(compCounts)
    .filter(([id]) => !isHiddenCompanyCode(id))
    .sort((a, b) => b[1] - a[1])
    .map(([id, q]) => ({ id, name: compNames[id] || null, qty: q, pct: totalQty > 0 ? (q / totalQty * 100) : 0 }));
  const allProducts = Object.entries(prodCounts).sort((a, b) => b[1] - a[1]).slice(0, 200)
    .map(([id, q]) => ({
      id, name: prodNames[id] || null, qty: q,
      pct: totalQty > 0 ? (q / totalQty * 100) : 0,
      ...(prodSegs2[id] ? { seg2: prodSegs2[id] } : {}),
      ...(prodSegs[id] ? { seg: prodSegs[id] } : {}),
    }));
  const allDestinations = Object.entries(destCounts)
    .filter(([id]) => !isHiddenAccountId(id) && !isInternalAccountId(id, internal))
    .sort((a, b) => b[1] - a[1]).slice(0, 200)
    .map(([id, q]) => ({ id, name: destNames[id] || null, qty: q, pct: totalQty > 0 ? (q / totalQty * 100) : 0 }));
  const topCompanies = allCompanies.slice(0, 3);
  const topProducts = allProducts.slice(0, 5);
  const topDestinations = allDestinations.slice(0, 5);

  // Son 12 ay vs önceki 12 ay (YoY)
  const keys = Object.keys(monthlyAgg).sort();
  const last12Keys = keys.slice(-12);
  const prev12Keys = keys.slice(-24, -12);
  const last12Qty = sum(last12Keys.map(k => monthlyAgg[k]?.qty || 0));
  const prev12Qty = sum(prev12Keys.map(k => monthlyAgg[k]?.qty || 0));
  const last12Value = sum(last12Keys.map(k => monthlyAgg[k]?.value || 0));
  const yoy = prev12Qty > 0 ? ((last12Qty - prev12Qty) / prev12Qty * 100) : null;

  // Intermittence: kaç ayda satış olmuş / toplam ay sayısı
  const filledMonths = keys.length;
  const monthsWithSales = keys.filter(k => (monthlyAgg[k]?.qty || 0) > 0).length;
  const intermittenceIndex = filledMonths > 0 ? (monthsWithSales / filledMonths) : 0;
  const character = intermittenceIndex >= 0.85 ? 'Stabil aylık akış'
    : intermittenceIndex >= 0.6 ? 'Düzensiz akış'
    : 'Lumpy / opportunistic';

  // Ürün bazlı cari adayları — aggregate yolundaki productAccounts ile aynı şema
  const itemAccountRows = Object.entries(prodDestCounts).map(([k, qty]) => {
    const [pid, aid] = k.split('||');
    return { pid, aid, name: destNames[aid] || null, qty };
  });

  return {
    mainGroup,
    topCompanies,
    topProducts,
    topDestinations,
    allCompanies,
    allProducts,
    allDestinations,
    productAccounts: buildProductAccounts(itemAccountRows, internal),
    totals: { qty: totalQty, value: totalValue, count: totalCount },
    lastYearTotals: { qty: last12Qty, value: last12Value },
    yoy,
    intermittenceIndex,
    character,
  };
}

// ──────────────── Public model registry ───────────────────────

// UI'da sekme listesi + hover detay panelleri için
export { FORECAST_MODELS } from './forecastModels.js';

// ════════════════════════════════════════════════════════════════
// Phase 3 — Trader + Itemid Hiyerarşi
// ════════════════════════════════════════════════════════════════

// ─────────────── Hyndman-Boylan ADI/CV² seri sınıflandırma ───────
// ADI = Average Demand Interval (sıfır-olmayan dönemler arası ortalama mesafe)
// CV² = (std/mean)² sıfır-olmayan değerlerde
// type: smooth (ADI<1.32, CV²<0.49) | erratic (ADI<1.32, CV²>=0.49)
//       intermittent (ADI>=1.32, CV²<0.49) | lumpy (ADI>=1.32, CV²>=0.49)
export function classifySeries(series) {
  if (!series || series.length === 0) return { adi: Infinity, cv2: 0, type: 'lumpy', forecastable: false, score: 0, monthsWithSales: 0, leadingZeros: 0, recommendedModels: [] };

  // BAŞTAKI sıfırlar "talep yok" değil, "ürün henüz satışta değil" demektir —
  // ilk satıştan öncesi tarihçe değil, tarihçenin yokluğudur. Bunları ADI'ye
  // katmak düzgün büyüyen yeni bir ürünü "aralıklı" gösteriyor; bu da hem
  // Croston'u yarışa sokuyor hem sıralama ölçütünü yanlış seçtiriyordu.
  // SONDAKİ sıfırlar ise anlamlıdır (satış durmuş) — onlar korunur.
  const firstSale = series.findIndex(x => x > 0);
  const leadingZeros = firstSale < 0 ? series.length : firstSale;
  const active = firstSale < 0 ? [] : series.slice(firstSale);
  const n = active.length;
  if (n === 0) return { adi: Infinity, cv2: 0, type: 'lumpy', forecastable: false, score: 0, monthsWithSales: 0, leadingZeros, recommendedModels: [] };

  const nonZero = active.filter(x => x > 0);
  const monthsWithSales = nonZero.length;
  const adi = monthsWithSales > 0 ? n / monthsWithSales : Infinity;
  const m = mean(nonZero);
  const sd = std(nonZero);
  const cv2 = m > 0 ? (sd / m) ** 2 : 0;

  let type;
  if (adi < 1.32 && cv2 < 0.49) type = 'smooth';
  else if (adi < 1.32 && cv2 >= 0.49) type = 'erratic';
  else if (adi >= 1.32 && cv2 < 0.49) type = 'intermittent';
  else type = 'lumpy';

  // Forecastable: yeterli uzunluk + yeterli sıklık + makul varyans
  const forecastable = (n >= 18) && (monthsWithSales >= Math.min(12, Math.floor(n / 2))) && (cv2 < 4);

  // Skor: 1 - (cv²/4 cap'li) × (1 / (1 + (adi-1)*0.5))
  const cv2Norm = Math.min(1, cv2 / 4);
  const adiNorm = 1 / (1 + Math.max(0, adi - 1) * 0.5);
  const score = Math.max(0, Math.min(1, (1 - cv2Norm) * adiNorm));

  let recommendedModels;
  if (type === 'smooth') recommendedModels = ['hw', 'theta', 'stl', 'holtLin'];
  else if (type === 'erratic') recommendedModels = ['stlOut', 'theta', 'ma3'];
  else if (type === 'intermittent') recommendedModels = ['croston', 'snaive', 'ma3'];
  else recommendedModels = ['croston', 'ma3', 'snaive'];

  return { adi, cv2, type, forecastable, score, monthsWithSales, leadingZeros, activeMonths: n, recommendedModels };
}

// ─────────────── Itemid×month server response → seri map ─────────
// itemmonthRows: [{pid, ym, qty, yy} | parse-friendly variants]
// Dönüş: Map<pid, { keys: [...sorted YYYY-MM...], qty: [...], totalQty: number }>
export function aggregateByItemid(itemmonthRows) {
  const itemMap = new Map();  // pid → { tempMap: Map<key, qty>, totalQty, name }
  const debugFirst = itemmonthRows && itemmonthRows[0];
  if (debugFirst) {
    try { console.log('[aggregateByItemid] first row keys:', Object.keys(debugFirst).slice(0, 12)); } catch (_) {}
  }

  for (const row of (itemmonthRows || [])) {
    if (!row) continue;
    const pid = String(row.pid || row['pid@OData.Community.Display.V1.FormattedValue'] || row.mserp_productid || '').trim();
    if (!pid) continue;
    const qty = Number(row.qty || 0);
    if (!Number.isFinite(qty)) continue;

    // ay bilgisi: ym (sayı 1-12) + yy (yıl), ya da ym/ymRaw tarih string
    let key = null;
    if (row.yy != null && row.ym != null && Number.isFinite(+row.ym) && +row.ym >= 1 && +row.ym <= 12) {
      const yy = +row.yy;
      const mm = +row.ym;
      key = `${yy}-${String(mm).padStart(2, '0')}`;
    } else {
      const ymRaw = row.ymRaw || row.ym;
      if (typeof ymRaw === 'string') {
        const d = new Date(ymRaw);
        if (!isNaN(d)) key = ymKey(d);
      }
    }
    if (!key) continue;

    if (!itemMap.has(pid)) itemMap.set(pid, { tempMap: new Map(), totalQty: 0, name: null });
    const entry = itemMap.get(pid);
    entry.tempMap.set(key, (entry.tempMap.get(key) || 0) + qty);
    entry.totalQty += qty;
    // Ürün adını yakala — ilk gördüğümüz boş-olmayan değer (aggregate sorgudan `pname`,
    // raw fallback'tan `mserp_tryitemname` gelir).
    if (!entry.name) {
      const rawName = row.pname
        ?? row['pname@OData.Community.Display.V1.FormattedValue']
        ?? row.mserp_tryitemname
        ?? null;
      const str = (rawName == null ? '' : String(rawName)).trim();
      if (str) entry.name = str;
    }
  }

  // tempMap → keys+qty array (boşluklar 0 ile dolu)
  const result = new Map();
  for (const [pid, entry] of itemMap) {
    const keys = [...entry.tempMap.keys()].sort();
    if (keys.length === 0) continue;
    const filled = [];
    let cur = keys[0];
    const last = keys[keys.length - 1];
    while (cur && cur <= last) { filled.push(cur); cur = addMonths(cur, 1); }
    // Trader toplamıyla AYNI kural: tamamlanmamış cari ay eğitim serisine girmez.
    const kept = dropCurrentPartialMonth(filled);
    if (kept.length === 0) continue;
    const qty = kept.map(k => entry.tempMap.get(k) || 0);
    result.set(pid, { keys: kept, qty, totalQty: entry.totalQty, name: entry.name });
  }
  return result;
}

// ─────────────── Top-N Itemid Forecast Batch ─────────────────────
// itemSeriesMap: Map<pid, {keys, qty, totalQty}>
// h: horizon (3/6/12)
// opts: { topN=30, onProgress, yieldEvery=5 }
// Return: { items: [...], longTail: {...} }
export async function forecastItemidBatch(itemSeriesMap, h, opts = {}) {
  const topN = opts.topN || 30;
  const yieldEvery = opts.yieldEvery || 5;
  const onProgress = opts.onProgress;

  // Tüm itemid'leri totalQty'ye göre sırala
  const allItems = [...itemSeriesMap.entries()].map(([pid, s]) => ({ pid, ...s }));
  allItems.sort((a, b) => b.totalQty - a.totalQty);

  const topItems = allItems.slice(0, topN);
  const tailItems = allItems.slice(topN);

  const items = [];
  let processedIdx = 0;

  for (const it of topItems) {
    processedIdx++;
    if (onProgress) onProgress(processedIdx, topItems.length, it.pid);

    const cls = classifySeries(it.qty);
    let isStable = cls.forecastable;

    // Tahmin HER ZAMAN üretilir. Önceki davranış, seri "forecastable" değilse
    // fit'i hiç koşturmuyordu; sonuç olarak aralıklı/oynak ürünler için ekranda
    // ve planda hiçbir sayı çıkmıyordu — trader eli boş kalıyordu. Bu ürünlerin
    // de beklenen bir dönem hacmi var (Croston tam bunun için); doğru davranış
    // sayıyı üretip GÜVENİLİRLİĞİNİ işaretlemek, sayıyı gizlemek değil.
    // Tahmin penceresi içinde bulunulan ayı takip eden h ay (bkz.
    // forecastSkipMonths). Her ürünün son satış ayı farklı olabildiği için
    // atlanacak nokta ÜRÜN BAZINDA hesaplanır.
    const itemLastKey = it.keys[it.keys.length - 1] || null;
    const skip = forecastSkipMonths(itemLastKey);
    let fit = null;
    try {
      fit = trimFit(selectBestFit(it.qty, h + skip), skip);
    } catch (e) {
      isStable = false;
      fit = null;
    }

    // Son 12 ay & forecast h ay toplamları
    const last12 = sum(it.qty.slice(-12));
    let hAhead = null;
    if (fit && fit.bestId) {
      const best = fit.results.find(r => r.id === fit.bestId);
      if (best?.forecast?.point) hAhead = sum(best.forecast.point);
    }

    items.push({
      pid: it.pid,
      name: it.name || null,
      keys: it.keys,
      // Tahmin dizisinin ilk ayı — son geçmiş ay + 1 DEĞİL (atlanan ay var)
      fcStartKey: forecastStartKeyOf(itemLastKey, skip),
      qty: it.qty,
      totalQty: it.totalQty,
      classification: cls,
      isStable,
      fit,
      last12,
      hAhead,
    });

    // Her N itemid'de UI yield (event loop bloklamamak için)
    if (processedIdx % yieldEvery === 0) {
      await new Promise(r => setTimeout(r, 0));
    }
  }

  // Uzun kuyruk: ham özet (tek tek forecast yok)
  const longTail = {
    count: tailItems.length,
    totalQty: tailItems.reduce((s, x) => s + x.totalQty, 0),
    last12: tailItems.reduce((s, x) => s + sum(x.qty.slice(-12)), 0),
    // Basit moving avg ile toplam tail forecast tahmini
    estimatedHAhead: null,
  };
  if (tailItems.length > 0) {
    // Tail toplamını ay bazında topla → tek bir tail-aggregate serisi → MA3
    const tailMonthMap = new Map();
    for (const t of tailItems) {
      for (let i = 0; i < t.keys.length; i++) {
        const k = t.keys[i];
        tailMonthMap.set(k, (tailMonthMap.get(k) || 0) + t.qty[i]);
      }
    }
    const tailKeys = [...tailMonthMap.keys()].sort();
    if (tailKeys.length >= 3) {
      const tailQty = tailKeys.map(k => tailMonthMap.get(k));
      try {
        const tailFc = forecastMovingAverage(tailQty, h, 3);
        longTail.estimatedHAhead = sum(tailFc.point);
      } catch (_) {}
    }
  }

  return { items, longTail, totalScanned: allItems.length };
}

// ─────────────── Bottom-up Reconciliation (Proportional) ─────────
// Σ(itemid forecasts) ≠ trader-total olduğunda, itemid forecast'larını
// pro-rata scale et: scaling factor = traderTotal / itemSum
export function reconcileItemForecasts(traderTotalForecast, itemForecasts) {
  if (!traderTotalForecast?.point || !Array.isArray(itemForecasts)) {
    return { items: itemForecasts || [], scalingFactor: 1, residualGap: 0 };
  }
  const traderTotal = sum(traderTotalForecast.point);
  let itemSum = 0;
  for (const it of itemForecasts) {
    if (it.hAhead != null) itemSum += it.hAhead;
  }
  if (itemSum <= 0) return { items: itemForecasts, scalingFactor: 1, residualGap: traderTotal };

  const sf = traderTotal / itemSum;
  const residualGap = traderTotal - itemSum;
  const items = itemForecasts.map(it => {
    if (it.hAhead == null || !it.fit) return { ...it, hAheadAdjusted: it.hAhead, scalingFactor: 1 };
    return {
      ...it,
      hAheadAdjusted: it.hAhead * sf,
      scalingFactor: sf,
    };
  });
  return { items, scalingFactor: sf, residualGap };
}

// ─────────────── Excel-friendly itemid × ay matrisi ──────────────
// items: forecastItemidBatch().items
// h: horizon
// mode: 'forecast' (sadece tahmin ay'ları) | 'history' (sadece geçmiş) | 'both'
export function buildItemMonthMatrix(items, h, mode = 'forecast') {
  const rows = [];
  const monthSet = new Set();

  for (const it of items) {
    const byMonth = {};
    if (mode === 'history' || mode === 'both') {
      for (let i = 0; i < it.keys.length; i++) {
        byMonth[it.keys[i]] = it.qty[i];
        monthSet.add(it.keys[i]);
      }
    }
    if ((mode === 'forecast' || mode === 'both') && it.fit && it.fit.bestId) {
      const best = it.fit.results.find(r => r.id === it.fit.bestId);
      if (best?.forecast?.point && it.keys.length > 0) {
        const lastKey = it.keys[it.keys.length - 1];
        for (let i = 0; i < h && i < best.forecast.point.length; i++) {
          // Kırpılmış tahmin içinde bulunulan aydan SONRA başlıyor
          const fkey = it.fcStartKey ? addMonths(it.fcStartKey, i) : addMonths(lastKey, i + 1);
          byMonth[fkey] = best.forecast.point[i];
          monthSet.add(fkey);
        }
      }
    }
    rows.push({ pid: it.pid, byMonth, total: it.last12, hAhead: it.hAhead });
  }

  const months = [...monthSet].sort();
  return { rows, months };
}
