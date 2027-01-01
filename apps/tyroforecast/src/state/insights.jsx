// TYRO'nun ipuçları: hiçbiri yazılı değil, hepsi dünyadan hesaplanır (stories.js, exam.js, reach.js). Işık ilgili satıra düşer, düğme işi yapar.
import { money, pct, slug } from "@tyro/ui"
import { MONTHS, N } from "../ufuk/calendar.js"
import { reach } from "../ufuk/reach.js"
import { addEvent, adoptTrial, applyFix, commitLevers, followCalendar, setGuard } from "./store.js"
import { fixesOf } from "./exam.js"
import { falling, hike, kurban, riskiest } from "./stories.js"
import { shortFamily, toMonth } from "./format.js"

const goTo = (hash) => () => { window.location.hash = hash }
const key = (d) => MONTHS.find((m) => m.date.getMonth() === d.getMonth())?.key

/** Dünyadan ipuçları; iş yapılınca (kampanya kondu, hedef uydu…) kendiliğinden düşer. levers: Deneme masasındaki ayarlar */
export function insightsOf(w, levers = w.what.levers) {
  const out = [], events = w.what.events, f = falling(w), k = kurban(w), h = hike(w), r = riskiest(w), g = reach(w), [fix] = fixesOf(w)
  if (!w.what.byCalendar && k.moved > 0 && k.days < 0) out.push({ id: "kurban", page: "plan", before: goTo("#/plan?gorunum=kart"), at: `ay-${key(k.up.date)}`, text: `Kurban ${-k.days} gün öne geldi; ${money(k.moved)} ${toMonth(k.up.date)} kayıyor.`, action: { label: "Hedefi uydur", done: "Hedef takvime uydu", run: () => followCalendar() } })
  // Denenmişse aynı denemeyi bir daha önermez: sonucu söyler, sıradaki işi verir
  const tried = g && Object.entries(g.levers).every(([q, v]) => Math.abs(levers[q] - v) < 1e-9)
  if (g) out.push({ id: "hedef", page: "senaryolar", before: goTo("#/senaryolar?gorunum=deneme"), at: "kollar", text: tried ? `Bu denemeyle hedefin tutma ihtimali ${pct(g.to)}.` : `Hedefin tutma ihtimali ${pct(g.from)}; yılda ${g.weeks} hafta kampanyayla ${pct(g.to)}.`, action: tried ? { label: "Plana al", done: "Deneme plana alındı", run: () => adoptTrial() } : { label: "Dene", done: "Ayarlar masada", run: () => commitLevers(g.levers) } })
  if (f.pulse < -0.15 && !events.some((e) => e.kind === "kampanya" && e.code === f.code)) out.push({ id: "dusen", page: "urunler", before: goTo(`#/urunler?gorunum=liste&bolge=${slug(f.region)}`), at: `urun-${f.code}`, text: `${f.region}: ${f.name} 13 haftada ${pct(-f.pulse)} geriledi.`, action: { label: "Kampanya koy", done: "Kampanya kondu", run: () => addEvent({ kind: "kampanya", name: `${f.region} atağı`, code: f.code, region: f.region, week: f.when, len: 3 }).undo } })
  if (h.kar > 0 && !events.some((e) => e.kind === "zam" && e.code === h.code)) out.push({ id: "zam", page: "urunler", before: goTo("#/urunler?gorunum=liste"), at: `urun-${h.code}`, text: `${h.name} ${pct(h.pct)} zamma dayanır: yılda ${money(h.kar)} kâr.`, action: { label: "Zammı ekle", done: "Zam takvime girdi", run: () => addEvent({ kind: "zam", name: `${shortFamily(h.family)} zammı`, code: h.code, week: N + 4, pct: h.pct }).undo } })
  if (!w.what.guards[r.code]) out.push({ id: "risk", page: "urunler", before: goTo("#/urunler?gorunum=liste"), at: `urun-${r.code}`, text: `${r.name} en belirsiz ürün: artı eksi ${pct(r.width)}.`, action: { label: "Temkinli al", done: "Temkinli pay kondu", run: () => setGuard(r.code, -0.06) } })
  if (fix) out.push({ id: `isabet-${fix.code}`, page: "isabet", before: goTo("#/isabet?gorunum=tahta"), at: `ok-${fix.code}`, text: `${fix.name} hep ${pct(Math.abs(fix.sapma))} ${fix.sapma > 0 ? "fazla" : "eksik"} tahmin edilmiş.`, action: { label: "Düzelt", done: `İsabet ${pct(fix.after)} oldu`, run: () => applyFix(fix.code, fix.push) } })
  return out
}
