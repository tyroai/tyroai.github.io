// Sor (⌘K): gezin, bul, sor, yap. (paket: tezgah) Hesap yapmaz; D ve parse() ne diyorsa onu çizer.
import { useMemo } from "react"
import CalendarRemove01Icon from "@hugeicons/core-free-icons/CalendarRemove01Icon"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import Fire02Icon from "@hugeicons/core-free-icons/Fire02Icon"
import FolderLibraryIcon from "@hugeicons/core-free-icons/FolderLibraryIcon"
import LayerAddIcon from "@hugeicons/core-free-icons/LayerAddIcon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import UndoIcon from "@hugeicons/core-free-icons/UndoIcon"
import { Face, Num, go, money, pct, startOver, toast } from "@tyro/ui"
import { LAST, MEMBER, NEAR, PORTFOLIO, SKILLS, SOON, TEAM, actions, addLeave, derive, focusProject, now, openPerson, openProject, openStone, parse, plan, scene, shiftProject, view, when } from "./index.js"
import { Cloths, Crowd, Finish, Free, Hot, Reel, Rings, Risk, Spend, Stretch } from "../loom/Answers.jsx"
import { offer } from "../loom/offer.js"

const COUNT = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, sekiz: 8 }
/** "iki hafta", "3 hafta", "bir ay" → hafta sayısı */
const lengthOf = (f) => { const m = f.match(/(\d+|bir|iki|uc|dort|bes|alti|sekiz) ?(hafta|ay)\b/); return m ? (COUNT[m[1]] ?? +m[1]) * (m[2] === "ay" ? 4 : 1) : null }
const lit = (pr) => () => { if (scene.get().pr !== pr) focusProject(pr) }
const balanceIt = () => { go("tezgah"); setTimeout(() => offer(), 60) }
const first = (p) => MEMBER.get(p).first
/** Cümle içinde beceri: "React bilen", "arka uç bilen" */
const knows = (k) => `${/^[A-Z]{2}|^React/.test(SKILLS[k]) ? SKILLS[k] : SKILLS[k].toLocaleLowerCase("tr")} bilen`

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
    light: [{ before: () => { go("tezgah"); lit(p.id)() }, at: `proje-${p.id}`, text: f.done ? `${p.name} burada bitti.` : `${p.name}: söz ${when(f.end)}.` }],
    actions: [{ label: "Projeyi aç", run: () => openProject(p.id) }],
  }
}
function risky(D) {
  const top = [...D.live()].sort((a, b) => b.risk.v - a.risk.v).slice(0, 5)
  return top[0] && { visual: <Risk rows={top} />, text: `En riskli proje ${top[0].name}: geç kalma olasılığı ${pct(top[0].finish.late)}.`, light: [{ before: () => { go("tezgah"); lit(top[0].id)() }, at: `proje-${top[0].id}`, text: `${top[0].name}, söz ${when(top[0].finish.end)}.` }], actions: [{ label: "Projeyi aç", run: () => openProject(top[0].id) }] }
}
/** Doluluk: Ekip sayfasındaki büyük rakam; dönem ya da beceri söylendiyse onun */
function fullness(D, x) {
  if (x.period?.out) return free(D, x)
  const { a, b } = x.period ?? { a: 0, b: NEAR - 1 }, label = x.period ? `${x.period.label}${x.period.date ? " ayında" : ""}` : "On iki haftada", ids = x.skill ? TEAM.filter((m) => m.skills[x.skill]).map((m) => m.id) : null, who = x.skill ? `${knows(x.skill)}ler` : "ekip", v = D.occupancy(a, b, ids)
  const wide = b - a < 5 ? { a: Math.max(0, a - 3), b: Math.min(LAST, b + 3) } : { a, b }, ws = Array.from({ length: b - a + 1 }, (_, i) => a + i), top = ws.reduce((m, w) => (D.occupancy(w, w, ids) > D.occupancy(m, m, ids) + 1e-4 ? w : m), a)
  return {
    visual: <div className="pl-full"><Num className="ty-big" v={v} kind="pct" still /><Reel D={D} {...wide} ids={ids} mark={top} /></div>,
    text: b > a ? `${label} ${who} ${pct(v)} dolu; en dolu hafta ${when(top * 7)}, ${pct(D.occupancy(top, top, ids))}.` : `${label} ${who} ${pct(v)} dolu.`,
    light: [{ before: () => go("ekip"), at: "doluluk", text: `On iki haftada ${pct(D.totals().occupancy)}; her makaranın kalınlığı bir kişinin doluluğu.` }],
    actions: [{ label: "Ekibi aç", run: () => go("ekip") }],
  }
}
/** Kayabilecek taşlar: Taşlar'daki büyük rakamın saydıkları */
function shaky(D) {
  const rows = D.atRisk(), t = [...rows].sort((a, b) => b.late - a.late)[0]
  if (!t) return { visual: null, text: `${SOON} günde kayabilecek taş yok.` }
  return { visual: <Rings rows={rows.slice(0, 5)} />, text: `${SOON} günde ${rows.length} taş kayabilir; en olası ${t.name}, ${pct(t.late)}.`, light: [{ before: () => go("taslar"), at: `tas-${t.id}`, text: `${t.name}: ${when(t.d)}, kayma ihtimali ${pct(t.late)}.` }], actions: [{ label: "Taşı aç", run: () => openStone(t.id) }] }
}
function squeezed(D) {
  const m = new Map(); for (const b of D.bulges()) if (!m.has(b.p)) m.set(b.p, b)
  const list = [...m.values()].sort((a, b) => b.over - a.over), b = list[0]
  if (!b) return { visual: null, text: "Kimse payını aşmıyor." }
  return { visual: <Hot D={D} bulges={list} />, text: `${list.length} kişi sıkışıyor; en çok ${first(b.p)}, ${when(b.w0 * 7)} haftasında ${pct(b.peak)}.`, light: [{ before: () => go("tezgah"), at: `kabarma-${b.p}`, text: `${first(b.p)} burada ${pct(b.peak)} dolu.` }], actions: [{ label: "Dengele", run: balanceIt }] }
}
function free(D, x) {
  if (x.period?.out) return { visual: null, text: `Plan ${when(LAST * 7)} haftasında bitiyor; ${x.period.label} için atama yok.` }
  const { a, b } = x.period ?? { a: 0, b: 3 }, label = x.period ? `${x.period.label} için` : "Dört haftada", rows = D.whoIsFree({ skill: x.skill, a, b, min: 15 }).slice(0, 5), know = x.skill ? `${knows(x.skill)} ` : ""
  if (!rows.length) return { visual: null, text: `${label}: ${know}boş kimse yok.` }
  return { visual: <Free D={D} rows={rows} a={a} b={b} />, text: `${label} ${know}en boş kişi ${first(rows[0].p)}.`, light: [{ before: () => go("tezgah"), at: `kisi-${rows[0].p}`, text: `${first(rows[0].p)} burada boş.` }], actions: [{ label: "Kişiyi aç", run: () => openPerson(rows[0].p) }] }
}
function slipped(D) {
  const t = D.stones().filter((q) => !q.done && q.slips > 0).sort((a, b) => b.slipDays - a.slipDays), seen = new Set(), rows = t.filter((q) => !seen.has(q.pr) && seen.add(q.pr)).slice(0, 5)
  if (!rows.length) return { visual: null, text: "Kayan taş yok." }
  return { visual: <Stretch rows={rows.map((q) => ({ id: q.pr, from: q.first, to: q.d }))} />, text: `${t.length} taş kaydı; en çok ${rows[0].name}, ${rows[0].slipDays} gün.`, light: [{ before: () => go("taslar"), at: `tas-${rows[0].id}`, text: `${rows[0].name} ${rows[0].slips} kez kaydı.` }], actions: [{ label: "Taşı aç", run: () => openStone(rows[0].id) }] }
}
/** Bütçe: proje sorulduysa o, yoksa tavana en yakın beşi */
function spend(D, x) {
  const one = x.pr && D.project(x.pr), list = [...D.live()].sort((a, b) => b.budget.ratio - a.budget.ratio), over = list.filter((p) => p.budget.bust), t = D.totals(), p = one || (/\bas(an|iyor|ti|ar)/.test(x.text) ? over[0] : null) || list[0], b = p.budget
  const text = one || /\bas(an|iyor|ti|ar)/.test(x.text) ? (b.bust ? `${p.name} tavanı ${money(b.over)} aşıyor.` : one ? `${p.name} ${money(b.eac)} ile ${b.ratio > 0.995 ? "tam tavanda" : "tavanın altında"} bitiyor.` : "Hiçbir proje tavanı aşmıyor.") : `Süren ve sıradaki işlerde ${money(t.spent)} harcandı; ${money(t.eac)} bekleniyor.`
  return { visual: <Spend rows={one ? [one] : list.slice(0, 5)} />, text, light: [{ before: () => openProject(p.id), at: () => document.querySelector(".ty-lens svg[aria-label^='Beklenen']")?.getBoundingClientRect() ?? null, text: `${p.name}: tavan ${money(b.cap)}, beklenen ${money(b.eac)}.` }], actions: [{ label: "Bütçeye göre diz", run: () => { view.set({ sort: "butce" }); go("projeler") } }] }
}
/** İzinde olanlar */
function leaves(D, x) {
  if (x.period?.out) return free(D, x)
  const { a, b, label } = x.period ?? { a: 0, b: 3, label: "Dört haftada" }, rows = D.s.leaves.filter((l) => l.d1 >= a * 7 && l.d0 <= b * 7 + 6).sort((u, v) => u.d0 - v.d0).slice(0, 5)
  if (!rows.length) return { visual: null, text: `${label}: izinli kimse yok.` }
  return { visual: <Free D={D} a={a} b={b} rows={rows.map((l) => ({ p: l.p, text: when(l.d0) }))} />, text: `${label} ${rows.length} kişi izinli; ilki ${first(rows[0].p)}, ${when(rows[0].d0)}.`, light: [{ before: () => go("tezgah"), at: `kisi-${rows[0].p}`, text: `${first(rows[0].p)}: ${when(rows[0].d0)} – ${when(rows[0].d1)} izinli.` }], actions: [{ label: "Kişiyi aç", run: () => openPerson(rows[0].p) }] }
}
/** Projede kim var */
function crew(D, x) {
  const p = D.project(x.pr), team = p.team.filter((t) => t.ahead > 0), list = (team.length ? team : p.team).slice(0, 5), a = Math.max(0, p.w0), b = Math.min(LAST, Math.max(a, Math.min(p.w1, a + 11)))
  return { visual: <Free D={D} a={a} b={b} rows={list.map((t) => ({ p: t.p, text: `%${t.pct}` }))} />, text: `${p.name}: ${first(p.lead)} yürütüyor, ${(team.length ? team : p.team).length} kişi görevli.`, light: [{ before: () => { go("tezgah"); lit(p.id)() }, at: `proje-${p.id}`, text: `${p.name} ipliği bu ellerde.` }], actions: [{ label: "Projeyi aç", run: () => openProject(p.id) }] }
}
/** Geç kalabilecekler */
function late(D) {
  const rows = D.live().filter((p) => p.finish.late > 0.5).sort((a, b) => b.finish.late - a.finish.late), p = rows[0]
  if (!p) return { visual: null, text: "Bütün projeler sözünde duruyor." }
  return { visual: <Stretch rows={rows.slice(0, 5).map((q) => ({ id: q.id, from: q.finish.end, to: q.finish.p80 }))} />, text: `${rows.length} proje geç kalabilir; en olası ${p.name}, ${pct(p.finish.late)}.`, light: [{ before: () => { go("tezgah"); lit(p.id)() }, at: `proje-${p.id}`, text: `${p.name}: söz ${when(p.finish.end)}, olası ${when(p.finish.p80)}.` }], actions: [{ label: "Projeyi aç", run: () => openProject(p.id) }] }
}
function count(D) { const t = D.totals(); return { visual: <Cloths rows={D.live()} />, text: `${t.active} proje sürüyor, ${t.waiting} proje sırada, ${t.done} proje bitti.`, actions: [{ label: "Projeleri aç", run: () => go("projeler") }] } }
/** Ekip kaç kişi: yan çubuktaki sayı, bölüm bölüm */
function people() {
  const m = new Map(); for (const t of TEAM) m.set(t.unit, [...(m.get(t.unit) ?? []), t])
  const teams = [...m].sort((a, b) => b[1].length - a[1].length)
  return { visual: <Crowd teams={teams} />, text: `Ekip ${TEAM.length} kişi; en kalabalık bölüm ${teams[0][0]}.`, actions: [{ label: "Ekibi aç", run: () => go("ekip") }] }
}
function person(D, x) {
  const q = D.person(x.p), b = q.bulges?.[0]
  return { visual: <Free D={D} rows={[{ p: x.p, text: pct(q.occupancy) }]} a={0} b={11} />, text: b ? `${first(x.p)} ${when(b.w0 * 7)} haftasında ${pct(b.peak)} dolu.` : `${first(x.p)} on iki haftada ortalama ${pct(q.occupancy)} dolu.`, light: [{ before: () => go("tezgah"), at: `kisi-${x.p}`, text: `${first(x.p)} bu satırda.` }], actions: [{ label: "Kişiyi aç", run: () => openPerson(x.p) }] }
}

function answer(q) {
  const x = parse(q), D = now(), f = x.text
  if (x.p && (x.away || /\byok(sa|ken)|ayril/.test(f))) return away(D, x)
  if (/butce|harca|maliyet|para\b|tavan/.test(f.replace(/butce masas\w*/g, ""))) return spend(D, x)
  if (x.pr && /\bkim(ler|de|in)?\b|ekip/.test(f)) return crew(D, x)
  if (x.pr) { const n = /kay|ertele|otele|gecik/.test(f) && (lengthOf(f) ?? (/(s[ae])\b|(s[ae])( |$)/.test(f) ? 2 : 0)); return n && !D.finish(x.pr).done ? slide(D, x, n) : finish(D, x) }
  if (x.away && !x.p) return leaves(D, x)
  if (/gecik|gec kal|yetis/.test(f) && !x.p) return late(D)
  if (/\bkay(abil|acak)|\btas.*(risk|tehlike)|(risk|tehlike).*\btas/.test(f) && !x.p) return shaky(D)
  if (/risk|tehlike|sorunlu/.test(f)) return risky(D)
  if (/\bkac (proje|is)\b/.test(f)) return count(D)
  if (/dolulu[kg]|(kac|kadar|yuzde) dolu|yuzde kac|\bdolu (mu|muyuz)/.test(f) && !x.p) return fullness(D, x)
  if (/sikis|yogun|kabar|denge|dolu|asiri/.test(f) && !x.p) return squeezed(D)
  if (/\bkay(an|di|iyor|ma)|\btas(lar|i)?\b/.test(f) && !x.p) return slipped(D)
  if (x.p) return person(D, x)
  if (x.free || x.skill || x.period) return free(D, x)
  if (/\bkac kisi|\bekip(te|imizde)? (kim|kac)/.test(f)) return people()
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
      { id: "sifirla", group: "Yap", label: "Baştan başla", icon: RefreshIcon, deep: true, run: () => startOver("project", actions.reset) },
      ...PORTFOLIO.map((p) => ({ id: `p-${p.id}`, group: "Projeler", label: p.name, hint: p.areaName, icon: FolderLibraryIcon, deep: true, run: () => openProject(p.id) })),
      ...TEAM.map((t) => ({ id: `k-${t.id}`, group: "Kişiler", label: t.name, hint: t.role, words: Object.keys(t.skills).map((k) => SKILLS[k]).join(" "), mark: <Face name={t.name} photo={t.photo} size={22} tip={false} />, deep: true, run: () => openPerson(t.id) })),
      ...TEAM.map((t) => ({ id: `i-${t.id}`, group: "İzin ver", label: `${t.first} gelecek hafta izinli`, words: "izin", icon: CalendarRemove01Icon, deep: true, run: () => actions.addLeave(t.id, 7, 11) })),
    ],
  }), [])
}
