// Tek kalıcı durum: kurgusal kayıt tohumdan gelir, burada yalnız kullanıcının değiştirdiği durur.
import { createStore } from "@tyro/ui"
import { HEIR } from "../signatures/list.js"
import { BRAND0, BRAND_SEALS0, CAMPAIGNS0, REQUESTS0 } from "./world.js"

const FIRST = { people: {}, photos: {}, brand: BRAND0, brandSeals: BRAND_SEALS0, campaigns: {}, dropped: [], requests: {}, reminded: {} }
export const store = createStore(FIRST, { key: "tyrosign.kimlik.v1" })
// Tohumdan gelen tarihler hep bugüne göre: kullanıcı marka mührü basmadıysa günü tazele
store.set((s) => ({ ...s, brand: s.brand.no === BRAND0.no ? { ...s.brand, at: BRAND0.at } : s.brand, brandSeals: [...BRAND_SEALS0, ...s.brandSeals.slice(BRAND_SEALS0.length)] }))
/** Görünüm tercihi (geri alınmaz): masadaki yerler, posta gözü, seçili yüzey */
const VIEW = { desk: {}, client: "outlook", variant: "full", mailDark: false, cut: 0.64, side: "front", surface: "cover" }
export const view = createStore(VIEW, { key: "tyrosign.gorunum.v1" })
/** Marka mühürlerinin o günkü görünüşü: { no: { TYTC: { palette, signature, card, art } } } */
export const looks = createStore({}, { key: "tyrosign.marka.v1" })

/** Kaldırılan imza tasarımı kayıtta kaldıysa karşılığına geçer */
const old = new RegExp(`"signature":"(${Object.keys(HEIR).join("|")})"`, "g")
for (const x of [store, looks]) { const t = JSON.stringify(x.get()); if (t.search(old) >= 0) x.set(() => JSON.parse(t.replace(old, (_, k) => `"signature":"${HEIR[k]}"`))) }

/** Geri alınabilir değişiklik: patch(durum) → yeni durum. from: yazarken ya da sürüklerken önizlenen işin başı. Dönen işlev yalnız bu değişikliği geri alır. */
export const change = (label, patch, from) => store.commit(patch, label, from)
/** Son eylemi geri al (⌘Z) → etiketi ya da null */
export const undoLast = store.undo
export const campaignSeed = CAMPAIGNS0, requestSeed = REQUESTS0
/** Her şey ilk hâline → geri alma işlevi */
export function resetAll() {
  const back = store.commit(() => FIRST, "Baştan başla"), was = [view, looks].map((x) => [x, x.get()])
  view.set(() => VIEW); looks.set(() => ({}))
  return () => { back(); was.forEach(([x, v]) => x.set(() => v)) }
}
