// Plan deposu ve eylemler. Her eylem kaydedilir, bildirim verir ve geri alınır.
import { createStore, sayRedo, sayUndo, toast } from "@tyro/ui"
import { INITIAL, MEMBER, PLAN_KEY, PROJECT, VERSION } from "./build.js"
import { derive } from "./derive.js"
import { balance } from "./balance.js"
import { when } from "./calendar.js"
import * as mv from "./moves.js"
import { freshView } from "./view.js"

try { if (JSON.parse(localStorage.getItem(PLAN_KEY) ?? "null")?.v !== VERSION) localStorage.removeItem(PLAN_KEY) } catch { /* bozuk kayıt: baştan */ }
export const plan = createStore(INITIAL, { key: PLAN_KEY })
// Kayıttan gelen ama değişmemiş plan ilk hâliyle aynı nesne olsun (bir kez hesaplanır)
if (JSON.stringify(plan.get()) === JSON.stringify(INITIAL)) plan.set(() => INITIAL)

/** Bileşende: const D = usePlan() · olay içinde: const D = now() */
export const usePlan = () => derive(plan.use())
export const now = () => derive(plan.get())

/** Yalnız bu eylemin dokunduğu satırları geri koyar; arada başka eylem yapıldıysa onlar kalır */
function revert(before, after) {
  if (plan.get() === after) { plan.undo(); return }
  const back = (list, a, b) => {
    const A = new Map(a.map((x) => [x.id, x])), B = new Map(b.map((x) => [x.id, x]))
    const kept = list.filter((x) => A.has(x.id) || !B.has(x.id)).map((x) => (B.get(x.id) !== A.get(x.id) && A.has(x.id) ? A.get(x.id) : x)), have = new Set(kept.map((x) => x.id))
    return [...kept, ...a.filter((x) => !B.has(x.id) && !have.has(x.id))]
  }
  plan.commit((s) => ({ ...s, segs: back(s.segs, before.segs, after.segs), stones: back(s.stones, before.stones, after.stones), leaves: back(s.leaves, before.leaves, after.leaves), tasks: back(s.tasks, before.tasks, after.tasks), step: before.step === after.step ? s.step : before.step, slide: before.slide === after.slide ? s.slide : before.slide, done: before.done === after.done ? s.done : before.done, check: before.check === after.check ? s.check : before.check, note: before.note === after.note ? s.note : before.note }), "Geri alındı")
}
/** Saf dönüşümü uygula. say: bildirim metni (false: sessiz) → geri alma işlevi ya da null (değişiklik yoksa) */
export function act(change, label, { say = label } = {}) {
  const before = plan.get(), after = typeof change === "function" ? change(before) : change
  if (!after || after === before) return null
  plan.commit(() => after, label)
  const undo = () => revert(before, after)
  if (say) toast(say, { undo })
  return undo
}
const who = (p) => (p ? MEMBER.get(p).first : "sahipsiz")
const pname = (pr) => PROJECT.get(pr).name
const segOf = (id) => plan.get().segs.find((x) => x.id === id)

export const actions = {
  /** İplik taşı: { to, by, part: [w0, w1], pct } */
  move: (id, o, opt) => { const x = segOf(id); return act((s) => mv.moveSeg(s, id, o), o.to !== undefined && o.to !== x?.p ? `${pname(x.pr)} artık ${who(o.to)} üzerinde` : `${pname(x.pr)} ${Math.abs(o.by)} hafta ${o.by > 0 ? "ileri" : "geri"}`, opt) },
  setPct: (id, pct, opt) => act((s) => mv.setPct(s, id, pct), `${pname(segOf(id).pr)}: %${Math.round(pct)}`, opt),
  assign: (seg, opt) => act((s) => mv.addSeg(s, seg), `${pname(seg.pr)}: ${who(seg.p)} eklendi`, opt),
  unassign: (id, opt) => act((s) => mv.dropSeg(s, id), `${pname(segOf(id).pr)}: atama kaldırıldı`, opt),
  addLeave: (p, d0, d1, kind, opt) => act((s) => mv.addLeave(s, p, d0, d1, kind), `${who(p)}: ${when(d0)} izni eklendi`, opt),
  dropLeave: (id, opt) => { const l = plan.get().leaves.find((x) => x.id === id); return act((s) => mv.dropLeave(s, id), `${who(l.p)}: ${when(l.d0)} izni silindi`, opt) },
  moveStone: (id, d, why, opt) => { const t = plan.get().stones.find((x) => x.id === id); return act((s) => mv.moveStone(s, id, d, why).state, `${t.name}: ${when(d)}`, opt) },
  shiftProject: (pr, by, why, opt) => act((s) => mv.shiftProject(s, pr, by, why), `${pname(pr)} ${Math.abs(by)} hafta ${by > 0 ? "ileri" : "geri"}`, opt),
  toggleTask: (id, opt) => { const s = plan.get(), t = s.tasks.find((x) => x.id === id), done = derive(s).taskDone(t); return act({ ...s, done: { ...s.done, [id]: !done } }, done ? `${t.name}: açıldı` : `${t.name}: bitti`, opt) },
  addTask: (t, opt) => act((s) => mv.addTask(s, t), `${t.name}: eklendi`, opt),
  /** Görevleri değiştir: { step, p, d, by (gün), name } */
  editTasks: (ids, patch, opt) => { const one = ids.length === 1 && plan.get().tasks.find((x) => x.id === ids[0]), what = patch.step ? { bitti: "bitti", suruyor: "sürüyor", kontrol: "kontrolde", yapilacak: "yapılacaklara döndü" }[patch.step] : patch.p ? `${who(patch.p)} üzerinde` : patch.by ? `${patch.by} gün ertelendi` : patch.d != null ? when(patch.d) : "güncellendi"; return act((s) => mv.editTasks(s, ids, patch), `${one ? one.name : `${ids.length} görev`}: ${what}`, opt) },
  checkTask: (id, i) => act((s) => { const t = s.tasks.find((x) => x.id === id), was = derive(s).taskChecks(t)[i]; return { ...s, check: { ...s.check, [id]: { ...s.check?.[id], [i]: !was } } } }, "Kontrol listesi", { say: false }),
  noteTask: (id, text) => act((s) => ({ ...s, note: { ...s.note, [id]: text } }), text ? "Not kaydedildi" : "Not silindi"),
  dropTasks: (ids, opt) => act((s) => mv.dropTasks(s, ids), ids.length === 1 ? "Görev silindi" : `${ids.length} görev silindi`, opt),
  /** Dengele: hesap = previewBalance(); uygula = applyBalance(hesap) */
  previewBalance: (o) => balance(plan.get(), o),
  applyBalance: (b, opt) => act(b.state, `${b.moves.length} atama değişti, ${b.before - b.after} sıkışma çözüldü`, opt),
  /** Sinyalin önerisini uygula (bildirimi çağıran verir) */
  applyFix: (fix) => act((s) => fix.apply(s), fix.done, { say: false }),
  undo: () => sayUndo(plan.undo()),
  redo: () => sayRedo(plan.redo()),
  excel: async () => { const { exportPlan } = await import("../export/xlsx.js"); await exportPlan(now()); toast("Excel hazır") },
  reset: () => { const plan = act(INITIAL, "Baştan başla", { say: false }), look = freshView(); return () => { plan?.(); look() } },
}
