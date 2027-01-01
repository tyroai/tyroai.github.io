// Bugün yapılacaklar: plandan hesaplanan işler, önemliden başlar. fix verilen iş düğmeyle burada biter; biten iş listeden düşer.
import { go, money, pct, sum } from "@tyro/ui"
import { MEMBER, PROJECT } from "./build.js"
import { TODAY_D, when } from "./calendar.js"
import { actions, now, plan } from "./plan.js"
import { signals } from "./signals.js"
import { openPerson, openProject, openTask } from "./route.js"

export const KINDS = [{ id: "ekip", label: "Ekip" }, { id: "takvim", label: "Takvim" }, { id: "gorev", label: "Görev" }, { id: "para", label: "Bütçe" }]
const OF = { sikisan: "ekip", kopan: "ekip", kapasite: "takvim", kayan: "takvim" }
const first = (p) => MEMBER.get(p).first
/** [{ id, kind, p | pr (simgesi), name, text, value, tone, label, run() → geri alma ya da boş, done: bildirim, open }] */
export function jobsNow(D = now()) {
  const out = signals(plan.get()).map((x) => {
    const run = () => { const f = signals(plan.get()).find((y) => y.id === x.id)?.fix; return f && actions.applyFix(f) }, base = { id: x.id, kind: OF[x.kind], tone: x.tone === "bad" ? "kotu" : "uyari", label: x.fix?.label ?? "Aç", done: x.fix?.done, run: x.fix ? run : null }
    if (x.kind === "sikisan") return { ...base, p: x.p, name: `${first(x.p)} sıkışıyor`, text: x.brief[1], value: when(x.w0 * 7), open: () => openPerson(x.p) }
    if (x.kind === "kopan") return { ...base, p: x.p, name: `${first(x.p)} izindeyken iş duruyor`, text: `${PROJECT.get(x.pr).name} ${x.cut.days} gün gecikir`, value: when(x.cut.leave.d0), open: () => openProject(x.pr) }
    if (x.kind === "kapasite") return { ...base, pr: x.pr, name: PROJECT.get(x.pr).name, text: `İşin ${pct(x.gap.ratio)} kadarını yapacak kişi yok`, value: when(x.gap.w0 * 7), open: () => openProject(x.pr, "ekip") }
    const t = D.stone(x.stone); return { ...base, pr: x.pr, name: t.name, text: `${PROJECT.get(x.pr).name}, ${t.slips} kez ertelendi`, value: when(t.d), open: () => openProject(x.pr, "tarihler") }
  })
  const late = D.tasks().filter((t) => t.late), over = D.live().filter((p) => p.budget.bust).sort((a, b) => b.budget.over - a.budget.over)[0], soon = D.stones().filter((t) => !t.done && t.d <= TODAY_D + 10 && t.late <= 0.5), out7 = D.s.leaves.filter((l) => l.d0 > TODAY_D && l.d0 <= TODAY_D + 14)
  if (late.length) out.push({ id: "geciken", kind: "gorev", p: late[0].p, name: `${late.length} görevin günü geçti`, text: late.slice(0, 2).map((t) => t.name).join(", "), value: "", tone: "kotu", label: late.length > 1 ? "Listeyi aç" : "Görevi aç", open: () => (late.length > 1 ? go("gorevler", { gorunum: "liste", durum: "gecikti" }) : openTask(late[0].id)) })
  if (over) out.push({ id: `butce-${over.id}`, kind: "para", pr: over.id, name: over.name, text: "Bütçe tavanını aşacak", value: `+${money(over.budget.over)}`, tone: "kotu", label: "Bütçeyi aç", open: () => openProject(over.id, "butce") })
  for (const t of soon.slice(0, 2)) out.push({ id: `yakin-${t.id}`, kind: "takvim", pr: t.pr, name: t.name, text: `${PROJECT.get(t.pr).name}, yaklaşıyor`, value: when(t.d), tone: "iyi", label: "Projeyi aç", open: () => openProject(t.pr) })
  if (out7.length) out.push({ id: "izin", kind: "ekip", p: out7[0].p, name: `${out7.length} kişi iki hafta içinde izne çıkıyor`, text: out7.map((l) => first(l.p)).join(", "), value: when(out7[0].d0), label: "Ekibi aç", open: () => go("ekip", { gorunum: "doluluk" }) })
  return out
}
/** Açık iş saati, hafta hafta (pano çizgileri) */
export const openWork = (D, n = 12) => Array.from({ length: n }, (_, w) => sum(D.live(), (p) => sum(D.segsIn(p.id), (x) => (w >= x.w && w < x.w + x.n ? D.hours({ ...x, w, n: 1 }) : 0))))
