// TYRO'nun ışığı: hiçbiri yazılı değil, hepsi dünyadan hesaplanır (stories.js, exam.js, reach.js). Işık çizimin tam o yerine düşer, düğme işi yapar.
import { money, pct, slug } from "@tyro/ui"
import { N } from "../ufuk/calendar.js"
import { reach } from "../ufuk/reach.js"
import { addEvent, applyFix, commitLevers, followCalendar, setGuard, view } from "./store.js"
import { fixesOf } from "./exam.js"
import { falling, hike, kurban, riskiest } from "./stories.js"
import { shortFamily, toMonth } from "./format.js"

/** Uzun ürün adını kısalt: "Akrilik Dış Cephe Boyası" → "Akrilik Dış Cephe" */
const brief = (s) => s.split(" ").slice(0, 3).join(" ")
const daylight = () => view.set({ prism: false })
const goTo = (hash) => () => { window.location.hash = hash }

/** Dünyadan içgörüler; iş yapılınca (kampanya kondu, hedef uydu…) kendiliğinden düşer. Aynı sayfadakiler art arda gelir. */
export function insightsOf(w) {
  const out = [], events = w.what.events, f = falling(w), k = kurban(w), h = hike(w), r = riskiest(w), g = reach(w), [fix] = fixesOf(w)
  if (!w.what.byCalendar && k.moved > 0 && k.days < 0) out.push({ id: "kurban", page: "ufuk", before: daylight, at: `olay-kurban-${k.next.getFullYear()}`, text: `Kurban ${-k.days} gün öne geldi; ${money(k.moved)} ${toMonth(k.up.date)} kayıyor.`, action: { label: "Hedefi uydur", done: "Hedef takvime uydu", run: () => followCalendar() } })
  if (g) out.push({ id: "hedef", page: "ufuk", before: daylight, at: "gelecek", text: `Hedef ${pct(g.from)} ihtimalle tutuyor; yılda ${g.weeks} hafta kampanya ${pct(g.to)} yapar.`, action: { label: "Dene", done: "Yeni ışık yandı, eskisi gümüş", run: () => commitLevers(g.levers) } })
  if (f.pulse < -0.15 && !events.some((e) => e.kind === "kampanya" && e.code === f.code)) out.push({ id: "dusen", page: "urunler", before: goTo("#/urunler?gorunum=kabartma"), at: [`hucre-${f.code}-${slug(f.region)}`, `urun-${f.code}`], text: `${f.region}: ${brief(f.name)} 13 haftada ${pct(-f.pulse)} geriledi.`, action: { label: "Kampanya koy", done: "Kampanya kondu", run: () => addEvent({ kind: "kampanya", name: `${f.region} atağı`, code: f.code, region: f.region, week: f.when, len: 3 }).undo } })
  if (h.kar > 0 && !events.some((e) => e.kind === "zam" && e.code === h.code)) out.push({ id: "zam", page: "urunler", before: goTo("#/urunler"), at: `urun-${h.code}`, text: `${brief(h.name)} ${pct(h.pct)} zamma dayanır: yılda ${money(h.kar)} kâr.`, action: { label: "Zammı ekle", done: "Zam takvime girdi", run: () => addEvent({ kind: "zam", name: `${shortFamily(h.family)} zammı`, code: h.code, week: N + 4, pct: h.pct }).undo } })
  if (!w.what.guards[r.code]) out.push({ id: "risk", page: "urunler", before: goTo("#/urunler"), at: `urun-${r.code}`, text: `${brief(r.name)} en belirsiz ürün: artı eksi ${pct(r.width)}.`, action: { label: "Temkinli al", done: "Temkinli pay kondu", run: () => setGuard(r.code, -0.06) } })
  if (fix) out.push({ id: `isabet-${fix.code}`, page: "isabet", at: `ok-${fix.code}`, text: `${brief(fix.name)} hep ${pct(Math.abs(fix.sapma))} ${fix.sapma > 0 ? "fazla" : "eksik"} tahmin edilmiş.`, action: { label: "Düzelt", done: `İsabet ${pct(fix.after)} oldu`, run: () => applyFix(fix.code, fix.push) } })
  return out
}
