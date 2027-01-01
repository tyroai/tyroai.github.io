// Kalıcı durum ve eylemler. Her eylem { undo } için geri alma işlevi döndürür: toast("…", { undo: eylem() }).
import { ME, person } from "@tyro/world"
import { addDays, clamp, createStore, iso, today, weekStart } from "@tyro/ui"
import { ALL, H, MONTHS, N, weekIndex } from "../ufuk/calendar.js"
import { ZERO } from "../ufuk/model.js"

/** Ayın gününün en az `min` gün sonraki ilk tekrarı, haftasının pazartesisi */
const soon = (m, d, min = 14) => { let t = new Date(today().getFullYear(), m - 1, d); while (t < addDays(today(), min)) t = new Date(t.getFullYear() + 1, m - 1, d); return iso(weekStart(t)) }
/** Takvimde duran olağan olaylar: iki zam, üç kampanya */
export const defaultEvents = () => [
  { id: "zam-subat", kind: "zam", name: "Şubat zammı", date: soon(2, 1), len: 1, pct: 0.045, by: "Can Yıldız" },
  { id: "kampanya-bahar", kind: "kampanya", name: "Bahar cephesi", family: "Dış Cephe", date: soon(4, 8), len: 3, pct: 0.08, by: "Emre Şahin" },
  { id: "zam-temmuz", kind: "zam", name: "Temmuz zammı", date: soon(7, 1), len: 1, pct: 0.04, by: "Can Yıldız" },
  { id: "kampanya-guz", kind: "kampanya", name: "Güz boyası", family: "İç Cephe", date: soon(9, 16), len: 3, pct: 0.1, by: "Emre Şahin" },
  { id: "kampanya-kis", kind: "kampanya", name: "Usta haftaları", family: "Yapıştırıcı", date: soon(11, 11), len: 2, pct: 0.08, by: "Emre Şahin" },
].sort((a, b) => (a.date < b.date ? -1 : 1))
const seedCell = (i, family, k, why, by, ago) => [`${MONTHS[i].key}|${family}`, { k, why, by, at: iso(addDays(today(), -ago)) }]
/** Tahminin dayandığı varsayım. Kilitli ay ve elle yazılan hücre konduğu andaki varsayımda durur: sonradan oynayan kol, olay ya da düzeltme onu kıpırdatmaz */
export const basisOf = (levers, events, fixes = {}, guards = {}) => ({ levers, events, fixes, guards })
const heldAt = (basis, keys) => Object.fromEntries(keys.map((k) => [k, basis])), here = (s) => basisOf(s.base, s.events, s.fixes, s.guards)
const SEED = { events: defaultEvents(), cells: Object.fromEntries([seedCell(3, "Dış Cephe", 0.95, "Rakip girdi", "Hakan Soylu", 6), seedCell(5, "Su Yalıtımı", 1.09, "Proje siparişi", "Rıza Dinç", 4), seedCell(8, "Zemin", 1.05, "Bayi sözü", "Poyraz Eren", 9)]), locks: { [MONTHS[0].key]: true } }
const first = () => ({
  levers: ZERO, // Ufuk'ta denenen kollar
  base: ZERO, // plana alınmış kollar
  adopted: null,
  events: SEED.events,
  fixes: {}, // kod → ln düzeltme (geçmiş sınava da uygulanır)
  guards: {}, // kod → ln pay (yalnız geleceğe)
  byCalendar: false, // hedef bu yılın takvimine uydu mu
  cells: SEED.cells,
  locks: SEED.locks,
  held: heldAt(basisOf(ZERO, SEED.events), [...Object.keys(SEED.locks), ...Object.keys(SEED.cells)]), // "2027-01" ya da "2027-04|Dış Cephe" → konduğu andaki varsayım
  round: { step: 0, log: [] }, // was: son onaydan önceki kilitler
  scenarios: [
    { id: "temkinli", name: "Temkinli", levers: { fiyat: 0, kur: 0.12, buyume: -0.04, kampanya: 0 }, extra: [], by: "Can Yıldız", made: iso(addDays(today(), -12)), ready: true },
    { id: "bahar", name: "Bahar atağı", levers: { fiyat: -0.02, kur: 0, buyume: 0.02, kampanya: 5 }, extra: [{ id: "ek-yalitim", kind: "kampanya", name: "Yalıtım baharı", family: "Su Yalıtımı", date: soon(4, 15), len: 3, pct: 0.08, by: "Emre Şahin" }], by: "Emre Şahin", made: iso(addDays(today(), -8)), ready: true },
    { id: "erken-zam", name: "Erken zam", levers: { fiyat: 0.05, kur: 0.04, buyume: 0, kampanya: 0 }, extra: [], by: ME.name, made: iso(addDays(today(), -3)), ready: true },
  ],
})
export const store = createStore(first(), { key: "tyroforecast.plan.v1" })
// Eski kayıtta çıpası olmayan kilit ve hücre bugünkü varsayımda durur
{ const s = store.get(), bare = [...Object.keys(s.locks), ...Object.keys(s.cells)].filter((k) => !s.held[k]); if (bare.length) store.set({ held: { ...s.held, ...heldAt(here(s), bare) } }) }
/** Görünüm tercihi: { unit: "lira" | "ton", months: 3 | 6 | 12, prism: bool } */
const LOOK = { unit: "lira", months: 12, prism: false }
export const view = createStore(LOOK, { key: "tyroforecast.view.v1" })
/** Kaydetmeden deneme (sürüklerken): { levers?, event?: { id, date?, len?, pct? } | null } */
export const draft = createStore({ levers: null, event: null })

/** Yalnız kendi değiştirdiğini geri alan eylem (sonrakilere dokunmaz); hiçbir şey değişmediyse null. Ad "… geri alındı" diye okunur */
function act(label, fn) {
  const was = store.get(), patch = fn(was) ?? {}, next = { ...was, ...patch }
  return Object.keys(patch).every((k) => JSON.stringify(next[k]) === JSON.stringify(was[k])) ? null : store.commit(next, label)
}
const without = (o, k) => { const { [k]: _, ...rest } = o; return rest }
/** Onaydan sonra değişen plan yeniden onay ister */
const reopen = (s) => (s.round.step > 0 ? { round: { ...s.round, step: 0 } } : {})
let serial = 0
const uid = (p) => `${p}-${Date.now().toString(36)}${(serial++).toString(36)}`
const inside = (date) => iso(ALL[clamp(weekIndex(date), N, N + H - 6)])

// ── Kollar ──
/** Kaydırırken: setLevers yalnız dener (geri alma geçmişine girmez) */
export const tryLevers = (patch) => draft.set((d) => ({ ...d, levers: patch ? { ...(d.levers ?? store.get().levers), ...patch } : null }))
export const commitLevers = (patch) => { const l = { ...store.get().levers, ...(draft.get().levers ?? {}), ...patch }; draft.set({ levers: null }); return act("Kol", () => ({ levers: l })) }
/** Denemeyi bırak: kollar plandaki hâline döner */
export const dropTrial = () => { draft.set({ levers: null }); return act("Bırakma", (s) => ({ levers: s.base })) }
/** Ufuk'taki denemeyi plana al */
export const adoptTrial = () => act("Plana alma", (s) => ({ base: s.levers, adopted: null, ...reopen(s) }))

// ── Olaylar ──
/** ev: { kind: "kampanya" | "zam", date | week (mutlak hafta), len, pct, name?, code?, family?, region? } → { id, undo } */
export function addEvent(ev) {
  const id = uid(ev.kind), date = inside(ev.date ?? iso(ALL[clamp(ev.week, N, N + H - 1)]))
  const undo = act(ev.kind === "zam" ? "Zam" : "Kampanya", (s) => ({ events: [...s.events, { len: ev.kind === "zam" ? 1 : 3, pct: ev.kind === "zam" ? 0.05 : 0.08, name: ev.kind === "zam" ? "Zam" : "Kampanya", by: ME.name, ...ev, week: undefined, id, date }].sort((a, b) => (a.date < b.date ? -1 : 1)), ...reopen(s) }))
  return { id, undo }
}
/** Sürüklerken dene: tryEvent(id, { weeks: +2 }) ya da { len, pct }; bırakınca commitEvent aynı yamayla */
const patched = (e, { weeks = 0, ...p }) => ({ ...e, ...p, ...(weeks ? { date: inside(addDays(new Date(`${e.date}T00:00`), weeks * 7)) } : null), ...(p.len ? { len: clamp(Math.round(p.len), 1, 12) } : null) })
export const tryEvent = (id, patch) => { const e = store.get().events.find((x) => x.id === id); draft.set({ event: e && patch ? patched(e, patch) : null }) }
export const commitEvent = (id, patch) => { draft.set({ event: null }); return act("Olay değişikliği", (s) => ({ events: s.events.map((e) => (e.id === id ? patched(e, patch) : e)), ...reopen(s) })) }
export const removeEvent = (id) => { draft.set({ event: null }); return act("Kaldırma", (s) => ({ events: s.events.filter((e) => e.id !== id), ...reopen(s) })) }

// ── Senaryolar ──
/** Ufuk'taki denemeyi adla kaydet → { id, undo } */
export function saveScenario(name, levers = store.get().levers, extra = []) { const id = uid("sen"); return { id, undo: act("Senaryo", (s) => ({ scenarios: [...s.scenarios, { id, name: name.trim() || "Adsız", levers: { ...levers }, extra, by: ME.name, made: iso(today()) }] })) } }
export const editScenario = (id, patch) => act("Senaryo değişikliği", (s) => ({ scenarios: s.scenarios.map((x) => (x.id === id ? { ...x, ...patch, levers: { ...x.levers, ...patch.levers } } : x)) }))
export const removeScenario = (id) => act("Senaryo silme", (s) => ({ scenarios: s.scenarios.filter((x) => x.id !== id) }))
/** Senaryoyu plana al: kolları ve ek olayları planın olur */
export const adoptScenario = (id) => act("Plana alma", (s) => { const x = s.scenarios.find((q) => q.id === id); return x && { base: x.levers, levers: x.levers, adopted: id, events: [...s.events, ...x.extra.filter((e) => !s.events.some((q) => q.id === e.id))], ...reopen(s) } })
/** Planı kolsuz hâline döndür */
export const clearBase = () => act("Sisteme dönüş", (s) => ({ base: ZERO, levers: ZERO, adopted: null, events: s.events.filter((e) => !s.scenarios.some((x) => x.extra.some((q) => q.id === e.id))), ...reopen(s) }))

// ── Plan ──
export const WHY = ["Proje siparişi", "Rakip girdi", "Bayi sözü", "Stok yok", "Hava koşulu", "Kampanya payı"]
/** Bir ayın hücrelerini tek eylemde düzelt. ks: { aile: k }, k sistem tahmininin çarpanı (değerden bulmak için dünya.factorFor; üst sınırı yok, alt sınırı o ayda gerçekleşen). Kilitli ayda null döner */
export function editCells(month, ks, why = WHY[0], label = "Hücre") {
  const list = Object.entries(ks).filter(([, k]) => Number.isFinite(k)), key = (f) => `${month}|${f}`
  return store.get().locks[month] || !list.length ? null : act(label, (s) => ({ cells: { ...s.cells, ...Object.fromEntries(list.map(([f, k]) => [key(f), { k: Math.max(0, k), why, by: ME.name, at: iso(today()) }])) }, held: { ...s.held, ...heldAt(here(s), list.map(([f]) => key(f))) }, ...reopen(s) }))
}
export const editCell = (month, family, k, why) => editCells(month, { [family]: k }, why)
export const clearCell = (month, family) => (store.get().locks[month] ? null : act("Sisteme dönüş", (s) => ({ cells: without(s.cells, `${month}|${family}`), held: without(s.held, `${month}|${family}`), ...reopen(s) })))
export const toggleLock = (month) => act("Kilit", (s) => (s.locks[month] ? { locks: without(s.locks, month), held: without(s.held, month) } : { locks: { ...s.locks, [month]: true }, held: { ...s.held, ...heldAt(here(s), [month]) } }))
/** Bütün aylar kilitli mi: kollar ve senaryolar artık bir şey oynatamaz */
export const allLocked = (s) => MONTHS.every((m) => s.locks[m.key])
/** Onay zinciri; ilk kişi planı hazırlar ve gönderir */
export const CHAIN = [["Ömer Gümüş", "Hazırladı"], ["Selin Aydın", "Satış"], ["Can Yıldız", "Finans"], ["Mert Aksoy", "Operasyon"], ["Haluk Erim", "Son onay"]].map(([name, duty]) => ({ person: person(name), duty }))
/** Sıradaki kişi onaylar (ilk basış: onaya gönder). Son onayda bütün aylar kilitlenir. */
export const approveNext = () => act("Onay", (s) => {
  const { step, log, was } = s.round; if (step >= CHAIN.length) return {}
  const signed = { was, step: step + 1, log: [...(step ? log : []), { who: CHAIN[step].person.name, at: iso(today()) }] }; if (signed.step < CHAIN.length) return { round: signed }
  const open = MONTHS.map((m) => m.key).filter((k) => !s.locks[k])
  return { round: { ...signed, was: open.length ? s.locks : was }, locks: { ...s.locks, ...Object.fromEntries(open.map((k) => [k, true])) }, held: { ...s.held, ...heldAt(here(s), open) } }
})
/** Planı geri çek: onay baştan başlar, son onayın koyduğu kilitler açılır, elle konanlar durur */
export const recallPlan = () => act("Geri çekme", (s) => { const locks = s.round.was ?? (allLocked(s) ? SEED.locks : s.locks); return { round: { step: 0, log: [] }, locks, held: Object.fromEntries(Object.entries(s.held).filter(([k]) => k.includes("|") || locks[k])) } })
/** Hedefin aylara dağılımını bu yılın bayram takvimine uydur */
export const followCalendar = (on = true) => act("Hedef takvimi", (s) => ({ byCalendar: on, ...reopen(s) }))

// ── TYRO düzeltmeleri ──
export const applyFix = (code, push) => act("Düzeltme", (s) => ({ fixes: { ...s.fixes, [code]: push }, ...reopen(s) }))
export const clearFix = (code) => act("Düzeltmeyi kaldırma", (s) => ({ fixes: without(s.fixes, code), ...reopen(s) }))
export const applyFixes = (map) => act("Düzeltmeler", (s) => ({ fixes: { ...s.fixes, ...map }, ...reopen(s) }))
/** Belirsiz üründe temkinli pay: ln çarpan (ör. −0,08) */
export const setGuard = (code, v) => act("Temkinli pay", (s) => ({ guards: v ? { ...s.guards, [code]: v } : without(s.guards, code), ...reopen(s) }))
/** Demoyu başa al: plan, denemeler ve ekran ayarı ilk hâline döner */
export const resetAll = () => { const was = view.get(), back = act("Sıfırlama", () => first()); draft.set({ levers: null, event: null }); view.set(LOOK); return () => { back?.(); view.set(was) } }
