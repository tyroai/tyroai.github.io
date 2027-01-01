// Bugün bakılacaklar: dünyadan hesaplanan işler. Düğme işi yapar, bildirimden geri alınır.
import { Button, money, pct, toast } from "@tyro/ui"
import { N } from "../ufuk/calendar.js"
import { PRODUCTS } from "../ufuk/data.js"
import { fixesOf } from "../state/exam.js"
import { openProduct } from "../state/hooks.js"
import { falling, hike, riskiest } from "../state/stories.js"
import { addEvent, applyFix, setGuard } from "../state/store.js"
import { Pic } from "./Pic.jsx"

/** [{ id, p, text, value, tone, label, run }]: biten iş kendiliğinden listeden düşer */
export function jobsOf(w) {
  const rows = new Map(w.products().map((p) => [p.code, p])), ev = w.what.events, F = falling(w), Z = hike(w), B = riskiest(w), lira = (v) => money(v, "TRY", Math.abs(v) >= 1e9 ? 2 : undefined), out = []
  if (F.pulse < -0.1 && !ev.some((e) => e.kind === "kampanya" && e.code === F.code)) out.push({ id: "dusen", p: F, region: F.region, text: `${F.region} bölgesinde satış ${pct(-F.pulse)} düştü`, value: lira(F.lost), tone: "kotu", label: "Kampanya kur", run: () => toast(`${F.region} için kampanya kondu`, { undo: addEvent({ kind: "kampanya", name: `${F.region} atağı`, code: F.code, region: F.region, week: F.when, len: 3 }).undo }) })
  for (const d of fixesOf(w).slice(0, 2)) out.push({ id: `fix-${d.code}`, p: d, text: `Tahmin hep ${pct(Math.abs(d.sapma), 1)} ${d.sapma > 0 ? "fazla" : "eksik"} çıkıyor`, value: `${d.sapma > 0 ? "−" : "+"}${lira(Math.abs(rows.get(d.code).value * d.sapma))}`, tone: "uyari", label: "Düzelt", run: () => toast(`Tahmin düzeldi, isabet ${pct(d.after)}`, { undo: applyFix(d.code, d.push) }) })
  if (!w.what.guards?.[B.code]) out.push({ id: "risk", p: B, text: `Talep belirsiz, artı eksi ${pct(B.width)}`, value: `±${lira(B.value * B.width)}`, tone: "uyari", label: "Temkinli al", run: () => toast("Temkinli pay kondu", { undo: setGuard(B.code, -0.06) }) })
  if (Z.kar > 0 && !ev.some((e) => e.kind === "zam" && e.code === Z.code)) out.push({ id: "zam", p: Z, text: `${pct(Z.pct)} zammı kaldırıyor`, value: `+${lira(Z.kar)} kâr`, tone: "iyi", label: "Zammı ekle", run: () => toast("Zam takvime girdi", { undo: addEvent({ kind: "zam", name: "Ek zam", code: Z.code, week: N + 4, pct: Z.pct }).undo }) })
  return out.map((j) => ({ ...j, p: PRODUCTS.find((x) => x.code === j.p.code) }))
}
export const Jobs = ({ list }) => list.length ? (
  <ul className="fv-jobs">{list.map((j) => <li key={j.id} data-light={`is-${j.id}`}><button type="button" className="fv-job-go" onClick={() => openProduct(j.p.code, j.region)}><Pic code={j.p.code} s={42} /><span><b>{j.p.name}</b><small>{j.text}</small></span></button><em data-t={j.tone}>{j.value}</em><Button size="sm" onClick={j.run}>{j.label}</Button></li>)}</ul>
) : <div className="fv-none"><span>Bugün bakılacak iş kalmadı</span></div>
