// "React bilen ve martta boş olan": sözcüklerden beceri, dönem ve kişi/proje çıkarır. Ekip araması ve Sor ortak kullanır.
import { addDays, fold, month } from "@tyro/ui"
import { PORTFOLIO, TEAM } from "./build.js"
import { SKILLS } from "./seed.js"
import { LAST, TODAY, dOf, weekOf, weekOfD } from "./calendar.js"

const MONTHS = ["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik"]
const WORDS = { react: ["react", "arayuz"], mobil: ["mobil"], arkauc: ["arka uc", "servis", "backend"], veri: ["veri"], zeka: ["yapay", "zeka", "model"], erp: ["erp"], test: ["test", "sinama"], tasarim: ["tasarim"], mimari: ["mimar"], altyapi: ["altyapi"], analiz: ["analiz"], urun: ["urun"], kurulum: ["kurulum"], egitim: ["egitim"], finans: ["finans"], depo: ["depo"], kalite: ["kalite"], bayi: ["bayi"], satis: ["satis"], hukuk: ["hukuk"], pazarlama: ["pazarlama"] }

/** Dönem: { a, b (hafta), label } · plan dışındaysa { out: true, label } · yoksa null */
export function periodOf(q) {
  const f = fold(q)
  if (/\bbu hafta/.test(f)) return { a: 0, b: 0, label: "Bu hafta" }
  if (/(gelecek|onumuzdeki|haftaya) ?hafta|\bhaftaya/.test(f)) return { a: 1, b: 1, label: "Gelecek hafta" }
  const y = TODAY.getFullYear(), m0 = TODAY.getMonth()
  let i = MONTHS.findIndex((m) => new RegExp(`\\b${m.replace(/k$/, "[kg]")}`).test(f))
  if (/\bbu ay/.test(f)) i = m0
  if (/(gelecek|onumuzdeki) ay/.test(f)) i = (m0 + 1) % 12
  if (i < 0) return null
  const from = new Date(i < m0 ? y + 1 : y, i, 1), to = addDays(new Date(from.getFullYear(), i + 1, 1), -1)
  // Ayın haftaları: perşembesi o ayda olan haftalar
  const a = Math.max(0, weekOfD(dOf(from) + 3)), b = weekOf(addDays(to, -3))
  return a > LAST ? { out: true, a, b, label: month(from, true) } : { a, b: Math.min(LAST, Math.max(a, b)), label: month(from, true), date: from }
}
/** Tek başına proje anlatmayan sözcükler: "bütçe", "veri bilen" */
const COMMON = new Set(["butce", "veri", "gun", "ilk"])
/** { skill, period, p, pr, free, away } */
export function parse(q) {
  const f = fold(q), ws = f.split(/[^a-z0-9]+/).filter(Boolean)
  const pr = PORTFOLIO.map((x) => { const ns = fold(x.name).split(/[^a-z0-9]+/).filter((w) => w.length > 1); const hit = ns.filter((w) => ws.some((z) => z.startsWith(w.slice(0, Math.max(4, w.length - (w.length > 7 ? 2 : 1)))))); return { x, n: hit.length === 1 && ns.length > 1 && COMMON.has(hit[0]) ? 0 : hit.length / ns.length } }).sort((a, b) => b.n - a.n)[0]
  const p = TEAM.find((t) => f.includes(fold(t.name))) ?? TEAM.find((t) => ws.some((w) => w === fold(t.first) || (w.startsWith(fold(t.first)) && fold(t.first).length > 3 && w.length - fold(t.first).length < 4)))
  const project = pr.n >= 0.5 ? pr.x.id : null
  const skill = project ? null : Object.keys(WORDS).find((k) => WORDS[k].some((w) => new RegExp(`\\b${w}`).test(f))) ?? null
  return { skill, period: periodOf(q), p: p?.id ?? null, pr: project, free: /\b(bos|musait|uygun|yer)/.test(f), away: /\bizin|izne|izni|tatil/.test(f), text: f }
}
export const skillName = (k) => SKILLS[k] ?? k
