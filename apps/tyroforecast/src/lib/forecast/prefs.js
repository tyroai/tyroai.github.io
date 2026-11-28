// ════════════════════════════════════════════════════════════════════════════
// prefs — Kullanıcı tercihleri (filter_state'ten AYRI, ezilmez key)
// ────────────────────────────────────────────────────────────────────────────
// Şu an: historyBaseline — Satış Tahmini hesaplamasında geçmişin ne kadarının
// baz alınacağı. Tanımsızsa TÜM geçmiş kullanılır (mevcut davranış).
// localStorage anahtarı: tyroforecast_prefs_v1 (writeFilterState bunu ezmez).
// ════════════════════════════════════════════════════════════════════════════

export const PREFS_KEY = 'tyroforecast_prefs_v1'

// historyBaseline şeması:
//   { mode: 'all' }                          → tüm geçmiş (default)
//   { mode: 'months', months: 3|6|12|24|36 } → son N ay (en güncel veri ayından geriye)
//   { mode: 'custom', from: 'YYYY-MM', to: 'YYYY-MM' } → özel aralık
export function readPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch (_) {
    return {}
  }
}

export function writePrefs(patch) {
  try {
    const existing = readPrefs()
    const next = { ...existing, ...patch, savedAt: Date.now() }
    localStorage.setItem(PREFS_KEY, JSON.stringify(next))
    return next
  } catch (_) {
    return null
  }
}

export function readHistoryBaseline() {
  const p = readPrefs()
  const hb = p?.historyBaseline
  if (!hb || !hb.mode) return { mode: 'all' }
  return hb
}

export function writeHistoryBaseline(hb) {
  return writePrefs({ historyBaseline: hb })
}

// İnsan-okunur etiket (UI rozeti / export için)
export function historyBaselineLabel(hb) {
  const b = hb || readHistoryBaseline()
  if (!b || b.mode === 'all') return 'Tüm geçmiş'
  if (b.mode === 'months') return `Son ${b.months} ay`
  if (b.mode === 'custom') return `${b.from || '…'} → ${b.to || '…'}`
  return 'Tüm geçmiş'
}

// ────────────────────────────────────────────────────────────────────────────
// Tarih yardımcıları (YYYY-MM)
// ────────────────────────────────────────────────────────────────────────────
function subMonthsKey(key, n) {
  const [yStr, mStr] = String(key).split('-')
  let y = parseInt(yStr, 10)
  let m = parseInt(mStr, 10) - 1 - n
  while (m < 0) { y--; m += 12 }
  return `${y}-${String(m + 1).padStart(2, '0')}`
}

// Bir 'YYYY-MM' anahtarının window içinde olup olmadığını dönen predicate üretir.
// allKeys: aggMap'in mevcut sıralı anahtarları (anchor = en güncel ay)
function makeWindowPredicate(baseline, allKeys) {
  if (!baseline || baseline.mode === 'all') return null
  if (allKeys.length === 0) return null

  if (baseline.mode === 'months' && baseline.months > 0) {
    const lastKey = allKeys[allKeys.length - 1]
    const cutoff = subMonthsKey(lastKey, baseline.months - 1)
    return (k) => k >= cutoff
  }
  if (baseline.mode === 'custom') {
    const from = baseline.from || allKeys[0]
    const to = baseline.to || allKeys[allKeys.length - 1]
    return (k) => k >= from && k <= to
  }
  return null
}

// aggMap'i (object: { 'YYYY-MM': {qty,value,...} }) window'a göre filtrele.
// Window tanımsız/geçersizse aynı obje döner. < 2 ay kalırsa güvenlik için
// orijinali döner (modeller boş seriyle patlamasın).
export function applyHistoryWindowToAggMap(aggMap, baseline) {
  const keys = Object.keys(aggMap || {}).sort()
  const pred = makeWindowPredicate(baseline, keys)
  if (!pred) return aggMap
  const out = {}
  let kept = 0
  for (const k of keys) {
    if (pred(k)) { out[k] = aggMap[k]; kept++ }
  }
  if (kept < 2) return aggMap // çok az ay kaldı → window'u yok say
  return out
}

// itemmonthRows ([{ pid, yy, ym, qty, pname }]) window'a göre filtrele.
// Anchor için aggMap key'lerini referans almak yerine satırlardan üretiyoruz.
export function applyHistoryWindowToItemRows(rows, baseline) {
  if (!Array.isArray(rows) || rows.length === 0) return rows
  if (!baseline || baseline.mode === 'all') return rows
  const keyOf = (r) => `${r.yy}-${String(r.ym).padStart(2, '0')}`
  const allKeys = [...new Set(rows.map(keyOf))].sort()
  const pred = makeWindowPredicate(baseline, allKeys)
  if (!pred) return rows
  const filtered = rows.filter((r) => pred(keyOf(r)))
  // Çok az veri kalırsa orijinali koru
  const keptMonths = new Set(filtered.map(keyOf)).size
  if (keptMonths < 2) return rows
  return filtered
}
