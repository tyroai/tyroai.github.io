// Durum: kullanıcının yaptıkları (OPS) tohum dünyanın üstünde ince bir katmandır. Her eylem yalnız değiştirdiği anahtarları geri alır.
import { useSyncExternalStore } from "react"
import { createStore } from "@tyro/ui/lib/store.js"
import { SET } from "../data/sets.js"

const EMPTY = {
  paid: {},      // abonelik no → { at } yenilendi, ödeme bugün yazıldı
  grace: {},     // abonelik no → ek gün (vade ötelendi)
  gone: {},      // abonelik no → neden (kayıp sayıldı)
  remind: {},    // abonelik no → hatırlatma sayısı
  assign: {},    // abonelik no → kişi kimliği (işi alan)
  tier: {},      // bayi → kademe
  target: {},    // bayi → 90 günlük yeni abonelik hedefi
  contract: {},  // bayi → sözleşmeye eklenen gün
  visits: [],    // [{ id, dealer, day, who, kind, note }] planlanan ziyaret
  payout: {},    // "b-12:2026-12" → { step, hold, dispute: { reason, amount, state }, adjust }
  cand: {},      // aday → { stage, spot, plate, lon, lat, docs, out }
  opened: {},    // aday → true (bayi açıldı)
  price: {},     // paket → aylık bedel (deneme fiyatı)
}
export const ops = createStore(EMPTY, { key: SET.key("tyrofranchise.ops.v1") })
// Abonelik numaraları güne bağlı üretilir: yeni günde abonelik işlemleri temiz başlar, bayi/hakediş/aday/ziyaret kararları kalır
const day = new Date().toDateString()
if (ops.get().day !== day) ops.set((s) => ({ ...s, day, paid: {}, grace: {}, gone: {}, remind: {}, assign: {} }))
/** Görünüm: bayi gözü ve her sayfanın seçilen görünümü. Kalıcı, ama geçmişe yazılmaz */
export const view = createStore({ dealer: null, looks: {} }, { key: SET.key("tyrofranchise.view.v2") })

let rev = 0
const subs = new Set()
const bump = () => { rev++; subs.forEach((f) => f()) }
ops.subscribe(bump); view.subscribe(bump)
const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }
export const revision = () => rev

/** Önbellekli seçici: durum değişmedikçe aynı sonucu (aynı nesneyi) verir. deps: yalnız bu OPS dilimleri değişince yenilenir */
export function memo(fn, deps) {
  let sign = null
  const box = new Map()
  return (...args) => {
    const s = ops.get(), now = deps ? [...deps.map((k) => s[k]), view.get().dealer] : [rev]
    if (!sign || now.some((v, i) => v !== sign[i])) { box.clear(); sign = now }
    const k = args.length ? JSON.stringify(args) : ""
    if (!box.has(k)) box.set(k, fn(...args))
    return box.get(k)
  }
}
/** Ekranda: const k = useSel(kpis) · const list = useSel(renewals, { to: 7 }) (değişince kendiliğinden yenilenir) */
export function useSel(select, ...args) { useSyncExternalStore(subscribe, revision, revision); return select(...args) }

// ── Eylem ve geri alma ──
const KEEP = SET.key("tyrofranchise.past.v1")
// Geçmiş de saklanır: sayfa yenilense de ⌘Z çalışır. JSON'da "yoktu" null olarak durur
const past = (() => { try { const p = JSON.parse(localStorage.getItem(KEEP)); return p?.day === day ? p.list : [] } catch { return [] } })()
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ day, list: past.slice(-40) }, (_, v) => (v === undefined ? null : v))) } catch { /* saklanamazsa bu oturumda kalır */ } }
/** act("Hatırlatıldı", { remind: { 12: 1 } }) → geri alma işlevi. Değeri undefined olan anahtar silinir; dizi dilimler bütün yazılır. */
export function act(label, patch) {
  const before = ops.get(), next = { ...before }, back = {}
  for (const [slice, change] of Object.entries(patch)) {
    if (Array.isArray(change)) { back[slice] = before[slice].filter((x) => !change.some((y) => y.id === x.id)); next[slice] = change; continue } // yalnız bu eylemin çıkardıkları
    back[slice] = {}; next[slice] = { ...before[slice] }
    for (const [k, v] of Object.entries(change)) { back[slice][k] = before[slice][k]; if (v === undefined) delete next[slice][k]; else next[slice][k] = v }
  }
  ops.set(next)
  const entry = { label, back, added: Object.fromEntries(Object.entries(patch).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.filter((x) => !before[k].includes(x)).map((x) => x.id)])) }
  past.push(entry); keep()
  return () => undo(entry)
}
/** Son eylemi (ya da verilen eylemi) geri al; etiketini döndürür */
export function undo(entry = past[past.length - 1]) {
  const at = past.indexOf(entry)
  if (at < 0) return null
  past.splice(at, 1); keep()
  const next = { ...ops.get() }
  for (const [slice, keys] of Object.entries(entry.back)) {
    if (Array.isArray(keys)) { const mine = new Set(entry.added[slice]); next[slice] = [...next[slice].filter((x) => !mine.has(x.id)), ...keys.filter((x) => !next[slice].some((y) => y.id === x.id))]; continue }
    next[slice] = { ...next[slice] }
    for (const [k, v] of Object.entries(keys)) { if (v == null) delete next[slice][k]; else next[slice][k] = v }
  }
  ops.set(next)
  return entry.label
}
/** Demo ilk hâline döner */
export function restart() { const was = ops.get(), eye = view.get().dealer; past.length = 0; keep(); ops.set({ ...EMPTY, day }); view.set((v) => ({ ...v, dealer: null })); return () => { ops.set(was); view.set((v) => ({ ...v, dealer: eye })) } }
export const touched = () => Object.keys(EMPTY).some((k) => Object.keys(ops.get()[k]).length > 0)
