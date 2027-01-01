// Tek kalıcı durum: kurgusal kayıt tohumdan gelir, burada yalnız kullanıcının değiştirdiği durur.
import { createStore } from "@tyro/ui"
import { BRAND0, BRAND_SEALS0, CAMPAIGNS0, REQUESTS0 } from "./world.js"

export const store = createStore({ people: {}, photos: {}, brand: BRAND0, brandSeals: BRAND_SEALS0, campaigns: {}, dropped: [], requests: {}, reminded: {} }, { key: "tyrosign.kimlik.v1" })
// Tohumdan gelen tarihler hep bugüne göre: kullanıcı marka mührü basmadıysa günü tazele
store.set((s) => ({ ...s, brand: s.brand.no === BRAND0.no ? { ...s.brand, at: BRAND0.at } : s.brand, brandSeals: [...BRAND_SEALS0, ...s.brandSeals.slice(BRAND_SEALS0.length)] }))
/** Görünüm tercihi (geri alınmaz): masadaki yerler, posta gözü, seçili yüzey */
export const view = createStore({ desk: {}, client: "outlook", variant: "full", mailDark: false, cut: 0.64, side: "front", surface: "cover" }, { key: "tyrosign.gorunum.v1" })
/** Marka mühürlerinin o günkü görünüşü: { no: { TYTC: { palette, signature, card, art } } } */
export const looks = createStore({}, { key: "tyrosign.marka.v1" })

const plain = (x) => x && typeof x === "object" && !Array.isArray(x)
/** Yalnız bu eylemin değiştirdiği yerleri eski hâline döndürür: sonraki değişiklikler durur */
function back(now, before, after) {
  const out = { ...now }
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[k] === after[k]) continue
    if (plain(before[k]) && plain(after[k]) && plain(out[k])) out[k] = back(out[k], before[k], after[k])
    else if (k in before) out[k] = before[k]
    else delete out[k]
  }
  return out
}
const past = []
/** Geri alınabilir değişiklik: patch(durum) → yeni durum. Dönen işlev yalnız bu değişikliği geri alır. */
export function change(label, patch, from) {
  const before = from ?? store.get(), after = patch(store.get())
  store.commit(() => after, label)
  const entry = { label, undo: () => { const i = past.indexOf(entry); if (i < 0) return; past.splice(i, 1); store.commit((s) => back(s, before, after), `Geri: ${label}`) } }
  past.push(entry)
  if (past.length > 60) past.shift()
  return entry.undo
}
/** Son eylemi geri al (⌘Z) → etiketi ya da null */
export function undoLast() { const e = past[past.length - 1]; if (!e) return null; e.undo(); return e.label }
export const campaignSeed = CAMPAIGNS0, requestSeed = REQUESTS0
/** Her şey ilk hâline → geri alma işlevi (o ana kadarki kayıt ve geçmiş aynen döner) */
export function resetAll() {
  const was = [store, view, looks].map((x) => [x, x.get()]), steps = past.splice(0)
  store.reset(); view.reset(); looks.reset()
  return () => { was.forEach(([x, v]) => x.set(() => v)); past.splice(0, past.length, ...steps) }
}
