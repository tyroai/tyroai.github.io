// Dışa aktarma. exportPlan(D): planın tamamı tek dosyada; rakamlar ekranlarla aynı D'den gelir, tarih ve para gerçek hücre.
import { downloadXlsx, iso } from "@tyro/ui"
import { FULL, LAST, MEMBER, PHASES, PROJECT, SKILLS, SOON, TODAY, TODAY_D, dateAt, signals, when } from "../state/index.js"

/** Gün sırası → Excel tarihi (saat dilimi karışmaz) */
const serial = (d) => { const t = dateAt(Math.round(d)); return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5 + 25569 }
const c = (key, title, width, format) => ({ key, title, width, format })
const DATE = "dd\\.mm\\.yyyy", TL = '"₺"#,##0', PCT = "0%"
const date = (key, title) => c(key, title, 12, DATE), lira = (key, title) => c(key, title, 14, TL), pct = (key, title, w = 12) => c(key, title, w, PCT)
const STATE = { suruyor: "Sürüyor", sirada: "Sırada", bitti: "Bitti" }, name = (pr) => PROJECT.get(pr).name, who = (p) => (p ? MEMBER.get(p).name : "Açık")

export function sheetsOf(D) {
  const t = D.totals(), weeks = Array.from({ length: LAST + 1 }, (_, w) => w)
  return [
    { name: "Özet", columns: [c("k", "Gösterge", 28), c("v", "Değer", 16)], rows: [["Tarih", iso(TODAY)], ["Süren proje", t.active], ["Sıradaki proje", t.waiting], ["Biten proje", t.done], ["Kişi", t.people], ["Doluluk, 12 hafta (%)", Math.round(t.occupancy * 1000) / 10], ["Sıkışan kişi", t.squeezed], ["Geç kalabilecek proje", t.late], [`Gecikebilecek kilometre taşı, ${SOON} gün`, t.atRisk], ["Ertelenen kilometre taşı", t.slipped], ["Sahipsiz iş", t.open], ["Bütçe tavanı (₺)", Math.round(t.cap)], ["Harcanan (₺)", Math.round(t.spent)], ["Beklenen (₺)", Math.round(t.eac)]].map(([k, v]) => ({ k, v })) },
    { name: "Projeler", columns: [c("name", "Proje", 28), c("state", "Durum"), c("area", "Konu", 18), c("owner", "Sahibi", 18), c("lead", "Yürüten", 18), date("a", "Başlangıç"), date("end", "Planlanan bitiş"), date("p50", "Olası bitiş"), date("p80", "%80 bitiş"), date("p90", "%90 bitiş"), pct("late", "Geç kalma"), pct("progress", "İlerleme"), c("hours", "Saat", 10, "#,##0"), lira("cap", "Tavan"), lira("spent", "Harcanan"), lira("eac", "Beklenen"), lira("over", "Fark"), pct("risk", "Risk")],
      rows: D.projects().map((p) => ({ name: p.name, state: STATE[p.state], area: p.areaName, owner: who(p.owner), lead: who(p.lead), a: serial(p.start), end: serial(p.end), p50: serial(p.finish.p50), p80: serial(p.finish.p80), p90: serial(p.finish.p90), late: p.finish.late, progress: p.progress, hours: Math.round(p.hours), cap: p.budget.cap, spent: Math.round(p.budget.spent), eac: Math.round(p.budget.eac), over: Math.round(p.budget.over), risk: p.risk.v })) },
    { name: "Kilometre taşları", columns: [c("pr", "Proje", 28), c("name", "Kilometre taşı", 24), c("k", "Aşama"), date("first", "İlk plan"), date("d", "Bugünkü plan"), c("slips", "Erteleme", 10), c("days", "Ertelenen gün", 10), date("p50", "Olası"), date("p80", "%80"), pct("late", "Gecikme olasılığı", 15), c("done", "Bitti", 8), c("wait", "Beklediği", 34)],
      rows: D.stones().map((x) => ({ pr: name(x.pr), name: x.name, k: PHASES[x.k], first: serial(x.first), d: serial(x.d), slips: x.slips, days: x.slipDays, p50: serial(x.p50), p80: serial(x.p80), late: x.late, done: x.done ? "Evet" : "", wait: x.before.map((b) => { const o = D.stone(b.id); return `${name(o.pr)}: ${o.name}` }).join("; ") })) },
    { name: "Ertelemeler", columns: [c("pr", "Proje", 28), c("name", "Kilometre taşı", 24), date("at", "Karar günü"), date("from", "Eski tarih"), date("to", "Yeni tarih"), c("days", "Gün", 8), c("why", "Neden", 36)], rows: D.slipLog().map((x) => ({ pr: name(x.pr), name: D.stone(x.stone).name, at: serial(Math.min(x.at, TODAY_D)), from: serial(x.from), to: serial(x.to), days: x.to - x.from, why: x.why })) },
    { name: "Doluluk", columns: [c("name", "Kişi", 20), c("dept", "Bölüm", 18), ...weeks.map((w) => pct(`w${w}`, when(w * 7), 8))], rows: D.people().map((p) => ({ name: p.name, dept: p.dept, ...Object.fromEntries(weeks.map((w) => [`w${w}`, Math.round(D.cell(p.id, w).v * 100) / 100])) })) },
    { name: "Sıkışmalar", columns: [c("name", "Kişi", 20), date("a", "İlk hafta"), c("weeks", "Hafta", 8), pct("peak", "En yüksek"), c("prs", "Projeler", 48)], rows: D.bulges().filter((b) => b.peak > FULL).map((b) => ({ name: who(b.p), a: serial(b.w0 * 7), weeks: b.weeks, peak: Math.round(b.peak * 100) / 100, prs: [...new Set(b.segs.map((x) => name(x.pr)))].join("; ") })) },
    { name: "Atamalar", columns: [c("pr", "Proje", 28), c("k", "Aşama"), c("p", "Kişi", 20), c("skill", "Beceri", 14), date("a", "Başlangıç"), date("b", "Bitiş"), pct("pct", "Yüzde", 9), c("hours", "Saat", 9, "#,##0")], rows: [...D.s.segs].sort((x, y) => x.w - y.w).map((x) => ({ pr: name(x.pr), k: PHASES[x.k], p: who(x.p), skill: SKILLS[x.skill], a: serial(x.w * 7), b: serial((x.w + x.n) * 7 - 3), pct: x.pct / 100, hours: Math.round(D.hours(x)) })) },
    { name: "Kararlar", columns: [c("text", "Bulgu", 72), c("fix", "Öneri", 24)], rows: signals(D.s).map((x) => ({ text: x.text, fix: x.fix?.label ?? "" })) },
  ]
}
export const exportPlan = (D) => downloadXlsx(`tyro-project-${iso(TODAY)}`, sheetsOf(D))
