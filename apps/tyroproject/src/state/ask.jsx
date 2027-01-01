// Sor (⌘K): gezin, bul, sor, yap. (paket: tezgah) Hesap yapmaz; D ve parse() ne diyorsa onu çizer.
import { useMemo } from "react"
import CalendarRemove01Icon from "@hugeicons/core-free-icons/CalendarRemove01Icon"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import Fire02Icon from "@hugeicons/core-free-icons/Fire02Icon"
import FolderLibraryIcon from "@hugeicons/core-free-icons/FolderLibraryIcon"
import LayerAddIcon from "@hugeicons/core-free-icons/LayerAddIcon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import UndoIcon from "@hugeicons/core-free-icons/UndoIcon"
import { Face, go, pct, toast } from "@tyro/ui"
import { MEMBER, PORTFOLIO, SKILLS, TEAM, actions, addLeave, derive, focusProject, now, openPerson, openProject, openStone, parse, plan, scene, shiftProject, view, when } from "./index.js"
import { Finish, Free, Hot, Risk, Stretch } from "../loom/Answers.jsx"
import { offer } from "../loom/offer.js"

const COUNT = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, sekiz: 8 }
/** "iki hafta", "3 hafta", "bir ay" → hafta sayısı */
const lengthOf = (f) => { const m = f.match(/(\d+|bir|iki|uc|dort|bes|alti|sekiz) ?(hafta|ay)\b/); return m ? (COUNT[m[1]] ?? +m[1]) * (m[2] === "ay" ? 4 : 1) : null }
const lit = (pr) => () => { if (scene.get().pr !== pr) focusProject(pr) }
const balanceIt = () => { go("tezgah"); setTimeout(() => offer(), 60) }
const first = (p) => MEMBER.get(p).first

/** İzne çıkarsa: kim beklemeye başlar */
function away(D, x) {
  const n = Math.min(6, lengthOf(x.text) ?? 2), a = x.period?.a ?? 1, d0 = a * 7, d1 = (a + n - 1) * 7 + 4, D2 = derive(addLeave(plan.get(), x.p, d0, d1)), name = first(x.p)
  const late = D.live().map((p) => ({ id: p.id, name: p.name, from: p.finish.p80, to: D2.finish(p.id).p80 })).filter((r) => r.to > r.from).sort((u, v) => v.to - v.from - (u.to - u.from)).slice(0, 5)
  return {
    visual: late.length ? <Stretch rows={late} /> : <Free D={D2} rows={[{ p: x.p, text: "izinli" }]} a={a} b={a + n - 1} />,
    text: late.length ? `${name} ${when(d0)} haftasından ${n} hafta yoksa en çok ${late[0].name} gecikir.` : `${name} ${n} hafta yokken hiçbir bitiş oynamıyor.`,
    light: [{ page: "tezgah", before: () => go("tezgah"), at: `kisi-${x.p}`, text: `${name}: ${when(d0)} – ${when(d1)} izin.`, action: { label: "İzni ekle", done: `${name}: ${when(d0)} izni eklendi`, run: () => actions.addLeave(x.p, d0, d1, undefined, { say: false }) } }],
    actions: [{ label: "İzni ekle", run: () => actions.addLeave(x.p, d0, d1) }, { label: "Kişiyi aç", run: () => openPerson(x.p) }],
  }
}
/** Proje kayarsa: söz ve kabarmalar */
function slide(D, x, n) {
  const p = D.project(x.pr), D2 = derive(shiftProject(plan.get(), x.pr, n)), hot = (d) => new Set(d.bulges().map((b) => b.p)).size, u = hot(D), v = hot(D2)
  const rows = D.live().map((q) => ({ id: q.id, from: q.finish.p80, to: D2.finish(q.id).p80 })).filter((r) => r.to !== r.from).sort((m, q) => (q.id === p.id) - (m.id === p.id) || Math.abs(q.to - q.from) - Math.abs(m.to - m.from)).slice(0, 4)
  return {
    visual: rows.length ? <Stretch rows={rows} /> : null,
    text: u === v ? `${p.name} ${n} hafta kayarsa sıkışan sayısı değişmiyor.` : `${p.name} ${n} hafta kayarsa sıkışan ${u} yerine ${v} kişi.`,
    light: [{ before: () => { go("tezgah"); lit(p.id)() }, at: `proje-${p.id}`, text: `${p.name} şimdi burada.` }],
    actions: [{ label: `${n} hafta kaydır`, run: () => actions.shiftProject(x.pr, n) }, { label: "Projeyi aç", run: () => openProject(p.id) }],
  }
}
function finish(D, x) {
  const p = D.project(x.pr), f = p.finish
  return {
    visual: <Finish D={D} pr={x.pr} />,
    text: f.done ? `${p.name} ${when(f.end)} günü bitti.` : `Büyük olasılıkla ${when(f.p50)} ile ${when(f.p90)} arası; geç kalma ${pct(f.late)}.`,
    light: [{ before: () => { go("tezgah"); lit(p.id)() }, at: `proje-${p.id}`, text: f.done ? `${p.name} burada dokundu.` : `${p.name}: söz ${when(f.end)}.` }],
    actions: [{ label: "Projeyi aç", run: () => openProject(p.id) }],
  }
}
function risky(D) {
  const top = [...D.live()].sort((a, b) => b.risk.v - a.risk.v).slice(0, 5)
  return top[0] && { visual: <Risk rows={top} />, text: `En riskli proje ${top[0].name}: geç kalma olasılığı ${pct(top[0].finish.late)}.`, light: [{ before: () => { go("tezgah"); lit(top[0].id)() }, at: `proje-${top[0].id}`, text: `${top[0].name}, söz ${when(top[0].finish.end)}.` }], actions: [{ label: "Projeyi aç", run: () => openProject(top[0].id) }] }
}
function squeezed(D) {
  const m = new Map(); for (const b of D.bulges()) if (!m.has(b.p)) m.set(b.p, b)
  const list = [...m.values()].sort((a, b) => b.over - a.over), b = list[0]
  if (!b) return { visual: null, text: "Kimse payını aşmıyor." }
  return { visual: <Hot D={D} bulges={list} />, text: `${list.length} kişi sıkışıyor; en çok ${first(b.p)}, ${when(b.w0 * 7)} haftasında ${pct(b.peak)}.`, light: [{ before: () => go("tezgah"), at: `kabarma-${b.p}`, text: `${first(b.p)} burada ${pct(b.peak)} dolu.` }], actions: [{ label: "Dengele", run: balanceIt }] }
}
function free(D, x) {
  const { a, b } = x.period ?? { a: 0, b: 3 }, label = x.period ? `${x.period.label} için` : "Dört haftada", rows = D.whoIsFree({ skill: x.skill, a, b, min: 15 }).slice(0, 5), know = x.skill ? `${SKILLS[x.skill]} bilen ` : ""
  if (!rows.length) return { visual: null, text: `${label}: ${know}boş kimse yok.` }
  return { visual: <Free D={D} rows={rows} a={a} b={b} />, text: `${label} ${know}en boş kişi ${first(rows[0].p)}.`, light: [{ before: () => go("tezgah"), at: `kisi-${rows[0].p}`, text: `${first(rows[0].p)} burada boş.` }], actions: [{ label: "Kişiyi aç", run: () => openPerson(rows[0].p) }] }
}
function slipped(D) {
  const t = D.stones().filter((q) => !q.done && q.slips > 0).sort((a, b) => b.slipDays - a.slipDays), seen = new Set(), rows = t.filter((q) => !seen.has(q.pr) && seen.add(q.pr)).slice(0, 5)
  if (!rows.length) return { visual: null, text: "Kayan taş yok." }
  return { visual: <Stretch rows={rows.map((q) => ({ id: q.pr, from: q.first, to: q.d }))} />, text: `En çok kayan taş ${PORTFOLIO.find((p) => p.id === rows[0].pr).name}, ${rows[0].name}: ${rows[0].slipDays} gün.`, light: [{ before: () => go("taslar"), at: `tas-${rows[0].id}`, text: `${rows[0].name} ${rows[0].slips} kez kaydı.` }], actions: [{ label: "Taşı aç", run: () => openStone(rows[0].id) }] }
}
function person(D, x) {
  const q = D.person(x.p), b = q.bulges?.[0]
  return { visual: <Free D={D} rows={[{ p: x.p, text: pct(q.occupancy) }]} a={0} b={11} />, text: b ? `${first(x.p)} ${when(b.w0 * 7)} haftasında ${pct(b.peak)} dolu.` : `${first(x.p)} on iki haftada ortalama ${pct(q.occupancy)} dolu.`, light: [{ before: () => go("tezgah"), at: `kisi-${x.p}`, text: `${first(x.p)} bu satırda.` }], actions: [{ label: "Kişiyi aç", run: () => openPerson(x.p) }] }
}

function answer(q) {
  const x = parse(q), D = now(), f = x.text
  if (x.p && (x.away || /\byok(sa|ken)|ayril/.test(f))) return away(D, x)
  if (x.pr) { const n = /kay|ertele|otele/.test(f) && lengthOf(f); return n && !D.finish(x.pr).done ? slide(D, x, n) : finish(D, x) }
  if (/risk|tehlike|sorunlu/.test(f)) return risky(D)
  if (/sikis|yogun|kabar|denge|dolu|asiri/.test(f) && !x.p) return squeezed(D)
  if (/\bkay(an|di|iyor|ma)|gecik|\btas(lar|i)?\b/.test(f) && !x.p) return slipped(D)
  if (x.p) return person(D, x)
  if (x.free || x.skill || x.period) return free(D, x)
  return null
}

export function useAsk() {
  return useMemo(() => ({
    chips: ["Mart ayında kim boş?", "Bayi portalı ne zaman biter?", "En riskli proje", "Elif izne çıkarsa"],
    answer,
    items: [
      { id: "dengele", group: "Yap", label: "Dengele", words: "kabarma yük dağıt", icon: LayerAddIcon, run: balanceIt },
      { id: "sikisan", group: "Yap", label: "Yalnız sıkışanlar", icon: Fire02Icon, run: () => { view.set({ tight: true }); go("tezgah") } },
      { id: "geri", group: "Yap", label: "Son değişikliği geri al", hint: "⌘Z", icon: UndoIcon, run: () => { if (!actions.undo()) toast("Geri alınacak bir şey yok") } },
      { id: "excel", group: "Yap", label: "Excel indir", words: "dışa aktar xlsx dosya rapor", icon: Download04Icon, run: actions.excel },
      { id: "sifirla", group: "Yap", label: "Planı sıfırla", icon: RefreshIcon, deep: true, run: () => { if (!actions.reset()) toast("Plan zaten ilk hâlinde") } },
      ...PORTFOLIO.map((p) => ({ id: `p-${p.id}`, group: "Projeler", label: p.name, hint: p.areaName, icon: FolderLibraryIcon, deep: true, run: () => openProject(p.id) })),
      ...TEAM.map((t) => ({ id: `k-${t.id}`, group: "Kişiler", label: t.name, hint: t.role, words: Object.keys(t.skills).map((k) => SKILLS[k]).join(" "), mark: <Face name={t.name} photo={t.photo} size={22} tip={false} />, deep: true, run: () => openPerson(t.id) })),
      ...TEAM.map((t) => ({ id: `i-${t.id}`, group: "İzin ver", label: `${t.first} gelecek hafta izinli`, words: "izin", icon: CalendarRemove01Icon, deep: true, run: () => actions.addLeave(t.id, 7, 11) })),
    ],
  }), [])
}
