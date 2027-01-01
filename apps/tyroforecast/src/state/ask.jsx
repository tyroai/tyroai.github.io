// Sor (⌘K): soru dünyaya sorulur, cevap önce küçük bir çizim. Kural: çizim, tek satır, tek iş.
import FileExportIcon from "@hugeicons/core-free-icons/FileExportIcon"
import Megaphone01Icon from "@hugeicons/core-free-icons/Megaphone01Icon"
import PaintBucketIcon from "@hugeicons/core-free-icons/PaintBucketIcon"
import PrismIcon from "@hugeicons/core-free-icons/PrismIcon"
import SlidersHorizontalIcon from "@hugeicons/core-free-icons/SlidersHorizontalIcon"
import { FAMILIES, PRODUCTS, REGIONS } from "@tyro/world"
import { Bars, clamp, day, fold, month, pct, signedPct, slug, toast } from "@tyro/ui"
import { ALL, N, STONES } from "../ufuk/calendar.js"
import { seriesOf } from "../ufuk/data.js"
import { Bridge, Dip, LeverCurve, MiniHorizon, Odds } from "../ufuk/Mini.jsx"
import { reach } from "../ufuk/reach.js"
import { exportPlan } from "./commands.js"
import { board, exam, lastYear } from "./exam.js"
import { LEVERS, fmt, shortFamily } from "./format.js"
import { openProduct } from "./hooks.js"
import { bestWeek, falling, hike, riskiest, rising } from "./stories.js"
import { addEvent, commitLevers, view } from "./store.js"
import { worldOf } from "./world.js"

const MONTH = ["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik"]
const KEY = { ramazan: "ramazan", kurban: "kurban", bayram: "bayram", yilbasi: "yilbasi" }
/** "%8", "yüzde 8", "8 hafta" → sayı */
const words = (s) => fold(s).split(/[^a-z0-9]+/).filter(Boolean), wordsOf = new Map(PRODUCTS.map((p) => [p.code, words(p.name)]))
/** Aileyi anlatan ya da hepsinde geçen sözcük tek başına ürünü seçmez */
const COMMON = new Set([...FAMILIES.flatMap(words), "boyasi", "boya", "kaplamasi", "dolgusu", "esasli", "yalitim", "yapistiricisi", "levha"]), rare = new Map()
for (const list of wordsOf.values()) for (const t of new Set(list)) rare.set(t, (rare.get(t) ?? 0) + 1)
const same = (a, b) => a === b || (b.length > 3 && (a.startsWith(b) || (b.endsWith("k") && a.startsWith(`${b.slice(0, -1)}g`)))) || (a.length > 3 && b.startsWith(a))
/** Ürünü ayırt eden sözcüğünden bul: "akrilik ege" → Akrilik Dış Cephe Boyası. İki ürüne eşit uyuyorsa seçmez */
function productIn(q) {
  const ask = words(q), rows = PRODUCTS.map((p) => { const hit = wordsOf.get(p.code).filter((t) => ask.some((a) => same(a, t))); return { p, own: q.includes(p.code) || hit.some((t) => !COMMON.has(t)), n: q.includes(p.code) ? 99 : hit.reduce((s, t) => s + 1 / rare.get(t), 0) } }).filter((r) => r.own).sort((a, b) => b.n - a.n)
  return rows[0] && rows[0].n > (rows[1]?.n ?? 0) + 1e-6 ? rows[0].p : undefined
}
const KIN = [["Dış Cephe", /\bdis\b/], ["İç Cephe", /\bic\b/], ["Tavan", /\btavan/], ["Ahşap ve Metal", /ahsap|ahsab|\bmetal/], ["Yapıştırıcı", /yapistir/], ["Derz Dolgusu", /\bderz/], ["Su Yalıtımı", /\bsu\b/], ["Isı Yalıtımı", /\bisi\b|mantolama/], ["Zemin", /\bzemin/]]
const share = (q) => { const m = q.match(/%\s*(\d+(?:[.,]\d+)?)|yuzde\s*(\d+)|(\d+)\s*%/); return m ? Number((m[1] ?? m[2] ?? m[3]).replace(",", ".")) / 100 : null }
const weeksIn = (q) => { const m = q.match(/(\d+)\s*hafta/); return m ? Math.min(12, Number(m[1])) : null }
const beam = (w, sel, unit) => <MiniHorizon past={seriesOf(sel, unit).v} run={w.run(sel, unit)} height={104} back={30} n={60} from={0.6} />
/** Kol bütün boyunca oynasa kâr nereye giderdi: dokuz dünya, tek eğri */
const along = (w, sel, id) => { const l = LEVERS.find((x) => x.id === id); return Array.from({ length: 9 }, (_, i) => { const p = l.kind === "week" ? Math.round(l.min + ((l.max - l.min) * i) / 8) : l.min + ((l.max - l.min) * i) / 8; return { p, v: worldOf({ ...w.what, levers: { ...w.what.levers, [id]: p } }).measures(sel).kar } }).filter((q, i, a) => !i || q.p !== a[i - 1].p) }
const readLever = (id) => (p) => (id === "kampanya" ? `${p} hafta` : signedPct(p, 0))
const scope = (s) => Object.fromEntries(Object.entries({ aile: s.family && slug(s.family), bolge: s.region && slug(s.region), urun: s.code }).filter(([, v]) => v))

export const askOf = (w, go) => {
  const put = (sel, name) => { const week = bestWeek(w, sel); toast(`Kampanya ${day(ALL[week])} haftasına kondu`, { undo: addEvent({ kind: "kampanya", ...sel, week, name }).undo }) }
  const open = (label, sel, query) => ({ label, run: () => go("ufuk", { ...scope(sel), ...query }) })
  return {
    chips: ["Ramazan etkisi", "Ege büyür mü", "Zam yapsak", "En riskli ürün", "Hedef tutar mı", "Geçen yıl tutturduk mu"],
    items: [
      ...PRODUCTS.map((p) => ({ id: p.code, group: "Ürün", label: p.name, hint: p.family, words: p.code, icon: PaintBucketIcon, deep: true, run: () => openProduct(p.code) })),
      ...FAMILIES.map((f) => ({ id: `a-${f}`, group: "Aile", label: f, deep: true, run: () => go("ufuk", { aile: slug(f) }) })),
      ...REGIONS.map((f) => ({ id: `b-${f}`, group: "Bölge", label: f, deep: true, run: () => go("ufuk", { bolge: slug(f) }) })),
      { id: "tayf", group: "Komut", label: "Işığı ayır", words: "tayf prizma katman neden", icon: PrismIcon, run: () => go("ufuk", { tayf: 1 }) },
      { id: "kol", group: "Komut", label: "Kolları aç", words: "fiyat kur büyüme kampanya deneme", icon: SlidersHorizontalIcon, run: () => go("ufuk", { kol: 1 }) },
      { id: "kampanya", group: "Komut", label: "Kampanya koy", words: "en iyi hafta", icon: Megaphone01Icon, run: () => { go("ufuk"); put({}, "Kampanya") } },
      { id: "xlsx", group: "Komut", label: "Planı indir", words: "excel xlsx", icon: FileExportIcon, run: exportPlan },
    ],
    answer: (_, q) => {
      const unit = /\bton/.test(q) ? "ton" : /\blira|\bciro/.test(q) ? "lira" : view.get().unit, f = fmt(unit), lira = fmt("lira")
      const region = [...REGIONS].sort((a, b) => b.length - a.length).find((r) => q.includes(fold(r))), rest = region ? q.replace(fold(region), " ") : q, item = productIn(rest), family = item ? undefined : KIN.find(([, test]) => test.test(rest))?.[0]
      const sel = { ...(item && { code: item.code }), ...(family && { family }), ...(region && { region }) }, who = [item?.name ?? (family && shortFamily(family)), region].filter(Boolean).join(", "), p = share(q), down = /dus|azal|indir|ucuz/.test(q) ? -1 : 1, at = MONTH.findIndex((m) => q.includes(m))

      // Bayram: olmasaydı çizgisi ile beklenen arasındaki çukur
      const feast = Object.keys(KEY).find((k) => q.includes(k))
      if (feast) { const key = KEY[feast], h = w.holiday(key, sel, unit), stone = h && STONES.find((s) => s.key === key && Math.abs(s.week - h.week) < 0.01)
        if (h) return { visual: <Dip w={w} sel={sel} unit={unit} stone={stone} height={112} />, text: `${h.label} satıştan ${f(-h.v)} alıyor (${signedPct(h.pct, 0)}).`, light: [{ page: "ufuk", before: () => { view.set({ prism: false }); go("ufuk", scope(sel)) }, at: `olay-${stone.id}`, text: `${h.label} çukuru burada.` }] } }

      // "Yapsak": kolların dünyası; gümüş plan, amber deneme
      const kampanya = /kampanya/.test(q) ? weeksIn(q) : null, what = kampanya ? { kampanya } : p && /kur|dolar|doviz/.test(q) ? { kur: p * down } : p && /buyu/.test(q) ? { buyume: p * down } : p && !item && /\bzam(?!an)|fiyat|indirim/.test(q) ? { fiyat: p * (/indirim/.test(q) ? -1 : down) } : null
      if (what) { const [id, asked] = Object.entries(what)[0], l = LEVERS.find((x) => x.id === id), to = clamp(asked, l.min, l.max), levers = { ...w.what.levers, [id]: to }, cap = to !== asked ? `En çok ${readLever(id)(to)}: ` : "", o = worldOf({ ...w.what, levers }), a = o.sums(sel, unit).mid - w.sums(sel, unit).mid, k = o.measures(sel).kar - w.measures(sel).kar
        return { visual: <LeverCurve pts={along(w, sel, id)} now={w.what.levers[id]} to={to} read={readLever(id)} height={112} label="Kâra etkisi" />, text: `${cap}${unit === "ton" ? "satış" : "ciro"} ${a >= 0 ? "+" : ""}${f(a)}, kâr ${k >= 0 ? "+" : ""}${lira(k)}.`.replace(/^./, (x) => x.toLocaleUpperCase("tr")), actions: [{ label: "Dene", run: () => { go("ufuk", { ...scope(sel), kol: 1 }); toast("Yeni ışık yandı", { undo: commitLevers(levers) }) } }] } }
      if (/\bzam(?!an)|fiyat|indirim/.test(q)) { const cut = /indirim|dusur|dusse|ucuz/.test(q), to = clamp(p ?? 0.05, 0.01, cut ? 0.2 : 0.3) * (cut ? -1 : 1), gain = (x) => { const c = w.curve({ code: x.code, region }); return c.points[20 + Math.round(to * 100)].kar - c.now.kar }, best = item ?? (cut ? PRODUCTS.reduce((a, b) => (gain(b) > gain(a) ? b : a)) : hike(w)), c = w.curve({ code: best.code, region }), kar = (c.points[20 + Math.round(to * 100)] ?? c.now).kar - c.now.kar
        return { visual: <LeverCurve pts={c.points.map((q) => ({ p: q.p, v: q.kar }))} to={to} read={readLever("fiyat")} height={112} label="Fiyat ve kâr" />, text: `${item ? item.name : `${kar < 0 ? "En az kaybettiren" : "En rahatı"} ${best.name}`}: ${to < 0 ? `${pct(-to)} indirim` : `${pct(to)} zam`}, ${kar >= 0 ? "+" : ""}${lira(kar)} kâr.`, actions: [{ label: "Ürünü aç", run: () => openProduct(best.code, region) }, ...(to > 0 ? [{ label: "Zammı koy", run: () => toast("Zam takvime girdi", { undo: addEvent({ kind: "zam", name: "Ek zam", code: best.code, week: N + 4, pct: to }).undo }) }] : [])] } }

      if (/isabet|dogruluk/.test(q) && !/gecen/.test(q) && !who) { const b = board(w), x = lastYear(w, {}, unit); return { visual: <MiniHorizon past={seriesOf({}, unit).v} run={x.run} at={N - 52} actual={x.actual} height={112} back={30} n={60} from={0.6} />, text: `Son altı sınavda isabet ${pct(b.all.isabet, 1)}.`, actions: [{ label: "İsabeti aç", run: () => go("isabet") }] } }
      if (/gecen yil|gecen sene|tutturdu|isabet|dogru/.test(q)) { const x = who ? exam(w, sel, unit, N - 52, 52) : lastYear(w, {}, unit), ok = Math.abs(x.sapma) < 0.05
        return { visual: <MiniHorizon past={seriesOf(sel, unit).v} run={x.run} at={N - 52} actual={x.actual} height={112} back={30} n={60} from={0.6} />, text: `${ok ? "Evet" : "Tam değil"}: tahmin ${f(x.sum.tahmin)}, gerçek ${f(x.sum.gercek)}.`, actions: [{ label: "Işığı gör", run: () => go("ufuk", { ...scope(sel), an: N - 52 }) }, { label: "İsabet", run: () => go("isabet") }] } }
      if (/hedef|tutar mi|tuttur/.test(q)) { const t = w.total(sel, unit), r = reach(w, sel, unit)
        return { visual: <Odds t={t} format={f} height={112} />, text: `${pct(t.odds)} ihtimal; ${t.gap < 0 ? `${f(-t.gap)} açık var` : `${f(t.gap)} fazlası var`}.`, actions: r ? [{ label: "Hedefe götür", run: () => { go("ufuk", { ...scope(sel), kol: 1 }); toast(`Yılda ${r.weeks} hafta kampanya`, { undo: commitLevers(r.levers) }) } }] : [open("Ufukta aç", sel)] } }
      if (/neden|niye|nicin|sebep/.test(q)) { const b = w.bridge(sel, unit), top = b.slice(1, -1).reduce((a, x) => (Math.abs(x.v) > Math.abs(a.v) ? x : a)); return { visual: <Bridge rows={b} format={f} />, text: `En büyük pay: ${top.label.toLocaleLowerCase("tr")}, ${top.v > 0 ? "+" : ""}${f(top.v)}.`, actions: [open("Işığı ayır", sel, { tayf: 1 })] } }
      if (/risk|belirsiz/.test(q)) { const r = riskiest(w); return { visual: beam(w, { code: r.code }, unit), text: `${r.name}: artı eksi ${pct(r.width)}.`, actions: [{ label: "Ürünü aç", run: () => openProduct(r.code) }] } }
      if (/dusen|dusuyor|gerile|kotu|kaybed/.test(q)) { const x = falling(w), s = { code: x.code, region: x.region }; return { visual: beam(w, s, unit), text: `${x.region}: ${x.name}, 13 haftada ${signedPct(x.pulse, 0)}.`, actions: [{ label: "Ürünü aç", run: () => openProduct(x.code, x.region) }, { label: "Kampanya koy", run: () => put(s, `${x.region} atağı`) }] } }
      if (/buyuyen|artan|yukselen|parla/.test(q)) { const x = rising(w), s = { code: x.code, region: x.region }; return { visual: beam(w, s, unit), text: `${x.region}: ${x.name}, 13 haftada ${signedPct(x.pulse, 0)}.`, actions: [{ label: "Ürünü aç", run: () => openProduct(x.code, x.region) }] } }
      if (/kampanya/.test(q)) { const i = bestWeek(w, sel); return { visual: <Bars height={112} data={w.weekly(sel, unit).slice(2, 26).map((v, j) => ({ label: ALL[N + 2 + j].getDate() <= 7 ? month(ALL[N + 2 + j]) : "", v, tip: `${day(ALL[N + 2 + j])} · ${f(v)}`, color: N + 2 + j >= i && N + 2 + j < i + 3 ? "var(--ty-light)" : "var(--ty-ink-4)" }))} format={f} />, text: `En çok kazandıran hafta ${day(ALL[i])}.`, actions: [{ label: "Oraya koy", run: () => { go("ufuk", scope(sel)); put(sel, family ?? "Kampanya") } }] } }
      if (at >= 0 || /zirve|en iyi ay|hangi ay/.test(q)) { const ms = w.months(sel, unit), i = at >= 0 ? ms.findIndex((m) => m.date.getMonth() === at) : ms.indexOf(ms.reduce((a, b) => (b.value > a.value ? b : a))), m = ms[i]
        return { visual: <Bars height={124} data={ms.map((x, j) => ({ label: month(x.date), v: x.value, on: j === i }))} format={f} />, text: `${month(m.date, true)}: ${f(m.value)}, geçen yıla göre ${signedPct(m.value / m.last - 1, 0)}.`, actions: [{ label: "Planda aç", run: () => go("plan", { ay: m.key }) }] } }
      if (who || /ne sat|toplam|tahmin|kac|buyur|bu yil|ciro/.test(q)) { const t = w.total(sel, unit), fall = /duser|azalir|kuculur/.test(q), yes = fall || /buyu|artar/.test(q) ? (t.yoy > 0 !== fall ? "Evet, " : "Hayır, ") : ""
        return { visual: beam(w, sel, unit), text: `${yes}12 ayda ${f(t.mid)}, geçen yıla göre ${signedPct(t.yoy)}.`, actions: [item ? { label: "Ürünü aç", run: () => openProduct(item.code, region) } : open("Ufukta aç", sel)] } }
      return null
    },
  }
}
