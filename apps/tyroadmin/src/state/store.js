// Panelin deposu. `led` ortak defterin (tyroYonetim.js) aynasıdır: panel yazınca deftere, defter değişince (kapıdan gelen talep) panele geçer.
// Her değişiklik act() ile yapılır: tek adımda geri alınır ve değişiklik kaydına bir satır düşer; geri alınan satır silinmez, işaretlenir.
import { useSyncExternalStore } from "react"
import { createStore } from "@tyro/ui/lib/store.js"
import { kayit, MY_ID, onYonetim, setYonetim, yonetim } from "@tyro/brand/tyroYonetim.js"

const KEY = "tyroadmin.v1"
export const ME_ID = MY_ID
const START = {
  led: { access: {}, closed: {}, tyro: { oneri: true }, requests: [] },
  auto: {}, // rol şablonundan gelen "yok": deftere yazılır ama özel sayılmaz
  role: {}, roles: {}, deptRole: {}, // kişi → rol, rol → {name, about, levels}, birim → rol
  off: {}, boss: {}, people: [], again: {}, // pasif, bağlı olduğu kişi, davet edilenler, yeniden giriş istenenler
  firms: [], offices: [], units: [], names: {}, // şirket, ofis, birim: eklenenler ve yeni adlar
  done: {}, // talep → { ok, at, level }
  ended: {}, // kapatılan oturum → an
  errors: {}, // hata → { state, owner, at }
  set: {}, params: {}, // panel ayarları, uygulamaların ayarları
  log: [],
}
export const store = createStore(START, { key: KEY })
/** Yalnız görünüm: geçmişe yazılmaz */
export const view = createStore({ looks: {}, open: null, openDept: null }, { key: "tyroadmin.view.v1" })

// ── Defter köprüsü ──
const ON = typeof window !== "undefined" && typeof localStorage !== "undefined"
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
/** Talep geldiyse ya da başka sekme yazdıysa aynayı tazele */
const pull = () => { const led = yonetim(); if (!same(led, store.get().led)) store.set((s) => ({ ...s, led })) }
const push = () => { const { led } = store.get(); if (ON && !same(led, yonetim())) setYonetim(() => led) }
if (ON) { pull(); onYonetim(pull) }

// ── Değişiklik ──
let n = 0
const stamp = (row) => ({ id: `d${Date.now().toString(36)}${n++}`, at: Date.now(), by: ME_ID, ...row })
const undos = []
let settle = (s) => s
/** access.js verir: rolden gelen kapanmayı deftere işler */
export const onSettle = (f) => { settle = f }
/** label: kısa ad · patch(durum) → yeni durum · rows: değişiklik satırları ya da satır. Geri alan işlevi döndürür */
export function act(label, patch, rows = []) {
  const lines = [rows].flat().map(stamp), ids = new Set(lines.map((x) => x.id))
  const back = store.commit((s) => { const t = settle(patch(s)); return { ...t, log: [...lines, ...t.log] } }, label)
  push()
  const undo = () => {
    const name = back()
    if (!name) return null
    const i = undos.indexOf(undo); if (i >= 0) undos.splice(i, 1)
    store.set((s) => ({ ...s, log: [...lines.map((x) => ({ ...x, undone: Date.now() })), ...s.log.filter((x) => !ids.has(x.id))].sort((a, b) => b.at - a.at) }))
    push()
    return name
  }
  undos.push(undo)
  return undo
}
export const canUndo = () => store.canUndo()
/** ⌘Z: bu açılışta yapılanlar tek tek, sonra önceki açılıştan kalanlar */
export function undo() {
  while (undos.length) { const name = undos.pop()(); if (name) return name }
  const was = store.get().log, name = store.undo()
  if (name) { const now = new Set(store.get().log.map((x) => x.id)), lost = was.filter((x) => !now.has(x.id)).map((x) => ({ ...x, undone: x.undone ?? Date.now() })); store.set((s) => ({ ...s, log: [...lost, ...s.log].sort((a, b) => b.at - a.at) })); push() }
  return name
}
/** Paneli ilk güne döndür: yetkiler, kapılar ve değişiklik kaydı da. Geri alan işlevi döndürür */
export function restart() {
  const back = store.commit(() => START, "Baştan başla"), seen = view.get()
  view.set(() => ({ looks: {}, open: null, openDept: null })); push()
  return () => { back(); view.set(() => seen); push() }
}

// ── Bu tarayıcının gerçek kaydı ──
let rec = ON ? kayit() : { sessions: [], errors: [] }
const ears = new Set()
const look = () => { const next = kayit(); if (!same(next, rec)) { rec = next; ears.forEach((f) => f()) } }
/** Birkaç saniyede bir okunur: öteki uygulamalar kendi sekmelerinde yazar */
if (ON) { setInterval(() => globalThis.document?.visibilityState === "visible" && look(), 4000); addEventListener("storage", look) }
export const record = () => rec

// ── Türetilmiş değerler ──
const states = () => [store.get(), rec]
/** Yalnız depo ya da kayıt değişince yeniden hesaplanır */
export function memo(f, pick = (s) => s) {
  let key, val
  return () => { const [s, r] = states(), k = [pick(s), r]; if (!key || k[0] !== key[0] || k[1] !== key[1]) { val = f(s, r); key = k } return val }
}
const sub = (f) => { const off = store.subscribe(f); ears.add(f); return () => { off(); ears.delete(f) } }
let version = 0
sub(() => { version++ })
/** Seçici her değişiklikte yeniden okunur: const list = useSel(users) · useSel(userOf, id) */
export function useSel(f, ...a) { useSyncExternalStore(sub, () => version); return f(...a) }
