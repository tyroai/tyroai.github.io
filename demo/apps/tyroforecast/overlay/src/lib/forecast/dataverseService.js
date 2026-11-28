// ════════════════════════════════════════════════════════════════════════════
// dataverseService — DEMO sürümü (yalnız tarayıcı, ağ yok)
// ────────────────────────────────────────────────────────────────────────────
// Gerçek servisle AYNI dışa aktarımlar ve AYNI dönüş şekilleri; veri kurgusal
// (demoData.js). Giriş yok: hesap her zaman Ömer Gümüş, MSAL yüklenmez.
// Yazmalar (bütçe, export satırları) localStorage'da `tyroforecast-demo-`
// önekiyle tutulur.
// ════════════════════════════════════════════════════════════════════════════
import { resolveCostLineOverlaps } from './costLines.js'
import { sessionRestored } from '../sessionHealth'
import { marketOfCustGroup } from './budget.js'
import {
  DEMO_ACCOUNT_USER, TRADERS, ITEM_BY_ID, COMPANIES, CUSTOMERS, CUSTOMER_BY_ID,
  salesRows, seedBudgets, priceData, exchangeRates,
} from './demoData.js'

// ── Ortak yardımcılar ───────────────────────────────────────────────────────
const LS_PREFIX = 'tyroforecast-demo-'
const lsGet = (k) => { try { return localStorage.getItem(k) } catch (_) { return null } }
const lsSet = (k, v) => { try { localStorage.setItem(k, v) } catch (_) { /* kota */ } }
const lsDel = (k) => { try { localStorage.removeItem(k) } catch (_) { /* sessiz */ } }

// Gerçekçi gecikme (ağ yok ama yükleme durumları görünsün)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const latency = (min = 120, max = 380) => wait(min + Math.random() * (max - min))

let idSeq = 0
const newId = (p) => `${p}-${Date.now().toString(36)}-${(idSeq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`

function trTitleCase(s) {
  return String(s || '').toLocaleLowerCase('tr-TR').replace(/(^|[\s\-/.&_])(\S)/g, (m, sep, ch) => sep + ch.toLocaleUpperCase('tr-TR'))
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// OTURUM (sahte) — her zaman içeride
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export const MSAL_ENABLED = true
export const SSO_OPTOUT_KEY = 'tyroforecast_sso_optout_v1'
export const SSO_COOLDOWN_KEY = 'tyroforecast_sso_cooldown_v1'

const DEMO_ACCOUNT = {
  homeAccountId: `${DEMO_ACCOUNT_USER.oid}.${DEMO_ACCOUNT_USER.tid}`,
  environment: 'login.microsoftonline.com',
  tenantId: DEMO_ACCOUNT_USER.tid,
  username: DEMO_ACCOUNT_USER.upn,
  localAccountId: DEMO_ACCOUNT_USER.oid,
  name: DEMO_ACCOUNT_USER.name,
  authorityType: 'MSSTS',
  idTokenClaims: {
    name: DEMO_ACCOUNT_USER.name,
    preferred_username: DEMO_ACCOUNT_USER.upn,
    oid: DEMO_ACCOUNT_USER.oid,
    tid: DEMO_ACCOUNT_USER.tid,
  },
}
const DEMO_INSTANCE = { demo: true, getAllAccounts: () => [DEMO_ACCOUNT] }

export function markSignedOut() { /* demo: çıkış işareti yok */ }
export function markSsoUnavailable() { /* demo */ }
export function clearSsoOptout() { lsDel(SSO_OPTOUT_KEY) }
export function clearSsoRetryState() { lsDel(SSO_COOLDOWN_KEY) }
export function ssoBlockedReason() { return 'demo' }
export function readLoginHintFromUrl() { return null }
export function stripLoginHintFromUrl() { /* demo */ }

// Açılış: uygulama "Yükleniyor…" gösterirken varsayılan tahmin hazırlanır
// (demoWarmup) → Ana Sayfa ve Tahmin Listesi ilk ziyarette dolu açılır.
let initPromise = null
export function initMsal() {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const { warmupDemo } = await import('./demoWarmup.js')
        await Promise.race([warmupDemo(), wait(8000)])
      } catch (e) {
        console.warn('[Demo] ısıtma atlandı:', e)
      }
      return DEMO_INSTANCE
    })()
  }
  return initPromise
}
export function takeRedirectError() { return null }
export async function loginRedirectSilent() { /* demo */ }
export function getMsalInstance() { return DEMO_INSTANCE }
export function getActiveAccount() { return DEMO_ACCOUNT }
export async function loginPopup() { return DEMO_ACCOUNT }
export async function loginRedirect() { /* demo: zaten içeride */ }

// Çıkış → ana demoya dön
export async function logout() {
  window.location.href = '/'
}

const fakeToken = (scope) => `demo-token.${scope}.${Date.now().toString(36)}`
export async function getGraphToken() { return fakeToken('graph') }
export async function getDataverseToken() { return fakeToken('dv') }
export async function getDataverseTokenFor() { return fakeToken('dv') }
export async function probeSession() { return true }
export async function reconnectSession() { sessionRestored() }

export async function fetchUserProfile() {
  return { displayName: DEMO_ACCOUNT_USER.name, mail: DEMO_ACCOUNT_USER.upn, jobTitle: 'Satış Yöneticisi' }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TRADER DİZİNİ
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const validityEnd = () => `${new Date().getUTCFullYear() + 2}-12-31T00:00:00Z`

export async function fetchTraderDirectory(_token, onProgress) {
  await latency()
  const out = TRADERS.map((t) => ({
    traderid: t.id,
    name: trTitleCase(t.desc),
    maintraderid: t.main,
    ispassive: 200000000,
    validityenddate: validityEnd(),
  }))
  if (onProgress) onProgress(out.length)
  return out
}

export async function fetchTraderNames(token, onProgress) {
  const dir = await fetchTraderDirectory(token, onProgress)
  return new Map(dir.map((t) => [t.traderid, t.name]))
}

export async function fetchMainTraderIds(_account, traderCodes) {
  const codes = [...new Set((traderCodes || []).filter(Boolean).map(String))]
  const map = new Map()
  for (const c of codes) {
    const t = TRADERS.find((x) => x.id === c)
    if (t) map.set(c, t.main)
  }
  return map
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// FİYAT (MALİYET) — READ-ONLY
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export function forecastCostPriceSchema() { return 'legacy' }
export function forecastCostCreatedColumn() { return 'createdAt' }

function pickOnePriceSourcePerItem(headers, lines, preferTraders) {
  const prefer = (preferTraders || []).map(String)
  const activeCount = new Map()
  const sources = new Map()
  const note = (itemId, traderId) => {
    const s = sources.get(itemId) || new Set()
    s.add(traderId)
    sources.set(itemId, s)
  }
  for (const h of headers) note(h.itemId, h.traderId)
  for (const l of lines) {
    note(l.itemId, l.traderId)
    if (l.active && !isMarginCostType(l.costType)) {
      const k = `${l.itemId}||${l.traderId}`
      activeCount.set(k, (activeCount.get(k) || 0) + 1)
    }
  }
  const chosen = new Map()
  for (const [itemId, set] of sources) {
    const list = [...set]
    const preferred = prefer.find((p) => set.has(p))
    if (preferred != null) { chosen.set(itemId, preferred); continue }
    list.sort((a, b) =>
      (activeCount.get(`${itemId}||${b}`) || 0) - (activeCount.get(`${itemId}||${a}`) || 0)
      || a.localeCompare(b, 'tr'))
    chosen.set(itemId, list[0])
  }
  return {
    headers: headers.filter((h) => chosen.get(h.itemId) === h.traderId),
    lines: lines.filter((l) => chosen.get(l.itemId) === l.traderId),
  }
}

export async function fetchForecastCostPrices(_account, preferTraders) {
  await latency()
  const { headers, lines } = priceData(new Date())
  const h = headers.map((x) => ({ ...x, traderName: trTitleCase(x.traderName) }))
  const picked = pickOnePriceSourcePerItem(h, lines.map((l) => ({ ...l })), preferTraders)
  const resolved = resolveCostLineOverlaps(picked.lines)
  return {
    headers: picked.headers,
    lines: resolved.lines,
    schema: 'legacy',
    createdAtAvailable: true,
    overlap: { dropped: resolved.dropped, trimmed: resolved.trimmed },
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TAHMİNİ DÖVİZ KURLARI — READ-ONLY
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const FXR_MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
]
const FXR_MONTH_BASE = 200000000

/** Picklist değeri → 1-12 ay numarası (geçersizse null) */
export function fxrMonthNo(pick) {
  const n = Number(pick) - FXR_MONTH_BASE
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null
}

/** Picklist değeri → Türkçe ay adı (geçersizse '—') */
export function fxrMonthLabel(pick) {
  const n = fxrMonthNo(pick)
  return n ? FXR_MONTHS[n - 1] : '—'
}

export async function fetchForecastExchangeRates() {
  await latency()
  return exchangeRates(new Date()).map((r) => ({
    id: r.id,
    company: r.company,
    year: r.year,
    monthNo: fxrMonthNo(r.monthPick),
    monthLabel: fxrMonthLabel(r.monthPick),
    from: r.from,
    to: r.to,
    pair: `${r.from}/${r.to}`,
    rate: r.rate,
    createdBy: r.createdBy,
    createdAt: r.createdAt,
    modifiedBy: r.modifiedBy,
    modifiedAt: r.modifiedAt,
    primaryField: r.primaryField,
  }))
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MARJ TANIMA
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const FCP_MARGIN_COST_TYPES = new Set(['Marj - Yurt İçi', 'Marj - Yurt Dışı', 'Marj'])

/** Bir maliyet satırı (eski) marj mı? ('Marj - Yurt İçi' / 'Marj - Yurt Dışı' / 'Marj') */
export function isMarginCostType(costType) {
  return FCP_MARGIN_COST_TYPES.has(String(costType || '').trim())
}

/** Uygulamanın güvenlik rolü */
export const FORECAST_ROLE_NAME = 'TYRO Forecast User'

/** Demo: yetki hatası oluşmaz */
export function friendlyDvWriteError() { return null }

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GRUP İÇİ CARİLER / PAZAR
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
let INTERCOMPANY_CACHE = null

export async function fetchIntercompanyAccounts() {
  if (INTERCOMPANY_CACHE) return INTERCOMPANY_CACHE
  await latency(60, 160)
  INTERCOMPANY_CACHE = new Set(CUSTOMERS.filter((c) => c.group.endsWith('GI')).map((c) => c.id.toUpperCase()))
  return INTERCOMPANY_CACHE
}

/** @returns {Promise<Map<string, 'ic'|'ihr'>>} */
export async function fetchCustomerMarkets(_account, accountIds) {
  const ids = [...new Set((accountIds || []).map((x) => String(x || '').trim()).filter(Boolean))]
  const out = new Map()
  if (ids.length === 0) return out
  await latency(60, 160)
  for (const raw of ids) {
    const id = raw.toUpperCase()
    const c = CUSTOMER_BY_ID.get(id)
    const m = c ? marketOfCustGroup(c.group) : null
    if (m && !out.has(id)) out.set(id, m)
  }
  return out
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// KESİNLEŞTİRME — export satırları (localStorage)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const EXPORT_KEY = `${LS_PREFIX}export-rows-v2`

/** Şirket kodu bulunamazsa kullanılacak varsayılan */
export const FCE_FALLBACK_COMPANY = 'titc'

/** Anahtar biçimi — yerelde eşleştirmek için */
export function exportRowKey(forecastDate, itemId, accountNum) {
  return `${String(forecastDate ?? '')} | ${String(itemId ?? '')} | ${String(accountNum ?? '')}`
}

// Kesinleştirme binlerce tek tek yazma yapar → bellekte tut, diske ertelemeli yaz
let EXPORT_MEM = null
let exportFlush = null
function readExportStore() {
  if (EXPORT_MEM) return EXPORT_MEM
  try {
    const raw = lsGet(EXPORT_KEY)
    const arr = raw ? JSON.parse(raw) : []
    EXPORT_MEM = Array.isArray(arr) ? arr.map(unpackRow).filter(Boolean) : []
  } catch (_) { EXPORT_MEM = [] }
  return EXPORT_MEM
}
function writeExportStore(rows) {
  EXPORT_MEM = rows
  clearTimeout(exportFlush)
  exportFlush = setTimeout(() => lsSet(EXPORT_KEY, JSON.stringify(EXPORT_MEM.map(packRow))), 250)
}
// Kota için sıkıştırılmış dizi biçimi (binlerce satır → localStorage sınırı)
const PACK = ['id', 'forecastDate', 'itemId', 'accountNum', 'qty', 'amount', 'mainTraderId',
  'traderId', 'owner', 'company', 'description', 'createdBy', 'createdAt', 'approver']
const packRow = (r) => PACK.map((k) => r[k] ?? '')
function unpackRow(a) {
  if (!Array.isArray(a)) return null
  const r = {}
  PACK.forEach((k, i) => { r[k] = a[i] })
  r.transDate = r.forecastDate ? `${r.forecastDate}T00:00:00Z` : null
  return r
}
const writeLatency = () => (Math.random() < 0.02 ? wait(4) : Promise.resolve())

function exportRowOut(r) {
  const item = ITEM_BY_ID.get(String(r.itemId || ''))
  return {
    id: r.id,
    key: exportRowKey(r.forecastDate, r.itemId, r.accountNum),
    primaryField: exportRowKey(r.forecastDate, r.itemId, r.accountNum),
    forecastDate: r.forecastDate || '',
    transDate: r.transDate || null,
    itemId: r.itemId || '',
    itemName: item ? item.name : '',
    description: r.description || '',
    accountNum: r.accountNum || '',
    qty: Number(r.qty) || 0,
    amount: Number(r.amount) || 0,
    mainTraderId: r.mainTraderId || '',
    traderId: r.traderId || '',
    owner: r.owner || '',
    approver: r.approver || '',
    company: r.company || '',
    createdBy: r.createdBy || '',
    createdAt: r.createdAt || null,
  }
}

export async function fetchForecastExportRows(_account, forecastDates) {
  const dates = new Set((forecastDates || []).filter(Boolean).map(String))
  if (dates.size === 0) return []
  await latency()
  return readExportStore().filter((r) => dates.has(String(r.forecastDate))).map(exportRowOut)
}

// Gövde planFinalize'dan ERP alan adlarıyla gelir → yerel biçime çevrilir
const BODY_MAP = {
  mserp_dataareaid: 'company', mserp_forecastdate: 'forecastDate', mserp_transdate: 'transDate',
  mserp_itemid: 'itemId', mserp_accountnum: 'accountNum', mserp_qty: 'qty', mserp_amount: 'amount',
  mserp_maintraderid: 'mainTraderId', mserp_traderid: 'traderId', mserp_owner: 'owner',
  mserp_description: 'description',
}
function fromBody(body) {
  const out = {}
  for (const [k, v] of Object.entries(body || {})) out[BODY_MAP[k] || k] = v
  return out
}

export async function createForecastExportRow(_account, body) {
  await writeLatency()
  const rec = fromBody(body)
  const rows = readExportStore()
  const key = exportRowKey(rec.forecastDate, rec.itemId, rec.accountNum)
  if (rows.some((r) => exportRowKey(r.forecastDate, r.itemId, r.accountNum) === key)) {
    throw new Error('Dataverse POST 400: The record already exists.')
  }
  const row = {
    ...rec,
    id: newId('demo-fce'),
    createdBy: String(rec.owner || DEMO_ACCOUNT_USER.upn.split('@')[0]),
    createdAt: new Date().toISOString(),
  }
  rows.push(row)
  writeExportStore(rows)
  return exportRowOut(row)
}

export async function updateForecastExportRow(_account, rowId, patch) {
  await writeLatency()
  const rows = readExportStore()
  const i = rows.findIndex((r) => r.id === rowId)
  if (i < 0) throw new Error('Dataverse PATCH 404: Kayıt bulunamadı.')
  rows[i] = { ...rows[i], ...fromBody(patch) }
  writeExportStore(rows)
  return null
}

export async function deleteForecastExportRow(_account, rowId) {
  await writeLatency()
  const rows = readExportStore()
  const next = rows.filter((r) => r.id !== rowId)
  if (next.length === rows.length) throw new Error('Dataverse DELETE 404: Kayıt bulunamadı.')
  writeExportStore(next)
  return null
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// BÜTÇE TAHMİNİ (localStorage; ilk açılışta tohum)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const BUDGET_KEY = `${LS_PREFIX}budgets-v1`

function readBudgets() {
  try {
    const raw = lsGet(BUDGET_KEY)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) return arr
    }
  } catch (_) { /* bozuk → yeniden tohumla */ }
  const seed = seedBudgets(new Date())
  lsSet(BUDGET_KEY, JSON.stringify(seed))
  return seed
}
const writeBudgets = (rows) => lsSet(BUDGET_KEY, JSON.stringify(rows))

function normBudget(rec, id, modifiedOn) {
  return {
    id,
    fiscalYear: String(rec.fiscalYear || ''),
    itemCode: String(rec.itemCode || '').trim(),
    itemName: String(rec.itemName || ''),
    itemGroup: String(rec.itemGroup || ''),
    market: rec.market === 'ic' || rec.market === 'ihr' ? rec.market : null,
    tons: Array.from({ length: 12 }, (_, i) => {
      const v = rec.tons?.[i]
      return v == null || v === '' || !Number.isFinite(Number(v)) ? null : +Number(v).toFixed(3)
    }),
    modifiedOn,
  }
}

/** Verilen mali yılların bütçe satırları ('26-27', …) */
export async function fetchForecastBudgets(_account, fiscalYears) {
  const fys = new Set((fiscalYears || []).filter(Boolean).map(String))
  if (fys.size === 0) return []
  await latency()
  return readBudgets()
    .filter((r) => fys.has(String(r.fiscalYear)) && r.itemCode && r.market)
    .map((r) => ({ ...r, tons: [...r.tons] }))
}

/** Yeni bütçe satırı — aynı mali yıl + ürün + pazar varsa reddedilir */
export async function createForecastBudget(_account, rec) {
  await latency(80, 200)
  const rows = readBudgets()
  const n = normBudget(rec, newId('demo-bud'), new Date().toISOString())
  if (rows.some((r) => r.fiscalYear === n.fiscalYear && r.itemCode === n.itemCode && r.market === n.market)) {
    throw new Error('Dataverse POST 412: A record with matching key values already exists (duplicate).')
  }
  rows.push(n)
  writeBudgets(rows)
  return { ...n, tons: [...n.tons] }
}

export async function updateForecastBudget(_account, id, rec) {
  await latency(80, 200)
  const rows = readBudgets()
  const i = rows.findIndex((r) => r.id === id)
  if (i < 0) throw new Error('Dataverse PATCH 404: Kayıt bulunamadı.')
  rows[i] = normBudget(rec, id, new Date().toISOString())
  writeBudgets(rows)
}

export async function deleteForecastBudget(_account, id) {
  await latency(80, 200)
  const rows = readBudgets()
  writeBudgets(rows.filter((r) => r.id !== id))
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GEÇMİŞ SATIŞLAR
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function salesWindow(traderCodes, opts) {
  const today = new Date()
  const defaultFrom = new Date(today); defaultFrom.setUTCMonth(defaultFrom.getUTCMonth() - 36)
  const fromDate = opts.fromDate || defaultFrom.toISOString().slice(0, 10)
  const toDate = opts.toDate || today.toISOString().slice(0, 10)
  const codes = Array.isArray(traderCodes) ? traderCodes : [traderCodes]
  if (codes.length === 0) throw new Error('En az bir trader seçilmeli')
  const byMain = opts.filterField === 'mserp_maintrader'
  const codeSet = new Set(codes.map(String))
  const exclude = new Set([...(opts.excludeAccounts || [])].filter(Boolean).map((a) => String(a).toUpperCase()))
  const rows = salesRows(today).filter((r) =>
    codeSet.has(byMain ? r.main : r.trader)
    && r.date >= fromDate && r.date <= toDate
    && !exclude.has(r.aid))
  return { rows, fromDate, toDate, codes }
}

const companyName = (co) => COMPANIES.find((c) => c.co === co)?.name || co

// Aylık, ürün, cari, şirket, ürün×ay, ürün×cari kırılımları — gerçek sorgularla aynı şekil
export async function fetchHistoricalAggregatesByTrader(_account, traderCodes, opts = {}) {
  const { rows, fromDate, toDate, codes } = salesWindow(traderCodes, opts)
  const fromY = +fromDate.slice(0, 4)
  const toY = +toDate.slice(0, 4)
  const years = []
  for (let y = fromY; y <= toY; y++) years.push(y)
  const totalQueries = years.length * 5
  if (opts.onProgress) opts.onProgress(0, totalQueries)
  // İlerleme çubuğu görünsün diye sorgular kademeli "tamamlanır"
  // (demo ısıtması `instant` ile beklemeden geçer)
  for (let i = 1; i <= totalQueries; i++) {
    if (!opts.instant) await wait(25 + Math.random() * 45)
    if (opts.onProgress) opts.onProgress(i, totalQueries)
  }

  const r3 = (n) => Math.round(n * 1000) / 1000
  const monthlyM = new Map(); const itemmonthM = new Map()
  const prodM = new Map(); const accM = new Map(); const coM = new Map(); const paM = new Map()
  const bump = (m, k, init, q) => { const e = m.get(k) || init(); e.qty += q; m.set(k, e) }
  for (const r of rows) {
    const item = ITEM_BY_ID.get(r.pid)
    const cust = CUSTOMER_BY_ID.get(r.aid)
    bump(monthlyM, `${r.y}-${r.m}`, () => ({ qty: 0, ym: r.m, yy: r.y }), r.qty)
    bump(itemmonthM, `${r.pid}|${r.y}-${r.m}`, () => ({ qty: 0, pid: r.pid, pname: item.name, ym: r.m, yy: r.y }), r.qty)
    bump(prodM, r.pid, () => ({ pid: r.pid, qty: 0, name: item.name, seg: item.l3, seg2: item.l2 }), r.qty)
    bump(accM, r.aid, () => ({ aid: r.aid, qty: 0, name: cust.name }), r.qty)
    bump(coM, r.co, () => ({ co: r.co, qty: 0, name: companyName(r.co) }), r.qty)
    bump(paM, `${r.pid}||${r.aid}`, () => ({ pid: r.pid, aid: r.aid, name: cust.name, qty: 0 }), r.qty)
  }
  const fin = (m) => [...m.values()].map((e) => ({ ...e, qty: r3(e.qty) }))
  return {
    monthly: fin(monthlyM),
    products: fin(prodM),
    accounts: fin(accM),
    companies: fin(coM),
    itemmonth: fin(itemmonthM),
    itemaccounts: fin(paM),
    fromDate, toDate, traderCodes: codes, queryCount: totalQueries,
  }
}

// Ham satırlar (aggregate yolu başarısız olursa kullanılır; demoda yedek)
export async function fetchHistoricalSalesByTrader(_account, traderCodes, opts = {}) {
  const { rows, fromDate, toDate, codes } = salesWindow(traderCodes, opts)
  await latency()
  const records = rows.map((r, i) => {
    const item = ITEM_BY_ID.get(r.pid)
    const cust = CUSTOMER_BY_ID.get(r.aid)
    return {
      mserp_trader: r.trader,
      mserp_maintrader: r.main,
      mserp_productid: r.pid,
      mserp_tryitemname: item.name,
      mserp_trycategorylevel2: item.l2,
      mserp_trycategorylevel3: item.l3,
      mserp_quantity: r.qty,
      mserp_unit: 'ton',
      mserp_shipdate: `${r.date}T00:00:00Z`,
      mserp_toaccountid: r.aid,
      mserp_accountname: cust.name,
      mserp_salesdataareaid: r.co,
      mserp_trycompanyname: companyName(r.co),
      mserp_orderid: `SO-${String(100000 + i)}`,
    }
  })
  if (opts.onProgress) opts.onProgress(records.length, records.length)
  return { records, valueFieldsAvailable: [], valueField: null, fromDate, toDate, traderCodes: codes }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// STOK RAPORU (bu uygulamada kullanılmıyor) — uyumluluk için boş
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export async function fetchLatestReportDate() { return new Date().toISOString().slice(0, 10) }
export async function fetchProjectTraders() { return new Map() }
export async function fetchEntityByDate() { return [] }
export function mapToRows(records) { return (records || []).map(() => []) }
export async function fetchErpData(_account, onStatus) {
  onStatus?.('0 satır yüklendi')
  return { rows: [], reportDate: new Date().toISOString().slice(0, 10), recordCount: 0, rawRecords: [], traderMapSize: 0, traderNameMapSize: 0 }
}
export async function fetchKPITrend() { return [] }
export const fetchTrendData = (account, gFilter) => fetchKPITrend(account, gFilter, 'qty')
