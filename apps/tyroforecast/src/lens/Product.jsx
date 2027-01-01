// Ürün merceği: önce ürün ve durumu, sonra çizgisi, sonra bölge, fiyat ve mevsim; altta tek ana iş. Her sayfada açılır: { item, region?, onClose }
import "./Product.css"
import { useState } from "react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import Megaphone01Icon from "@hugeicons/core-free-icons/Megaphone01Icon"
import SaleTag01Icon from "@hugeicons/core-free-icons/SaleTag01Icon"
import Shield01Icon from "@hugeicons/core-free-icons/Shield01Icon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import { Button, Icon, Lens, Segmented, day, go, pct, signedPct, slug, toast } from "@tyro/ui"
import { Pic } from "../look/Pic.jsx"
import { Big, KEY, Key, Line, State, Up, monLong, rangeOf, stateOf } from "../look/parts.jsx"
import { ALL, N, addEvent, applyFix, bestWeek, fixesOf, fmt, numOf, openProduct, refocus, removeEvent, setGuard, store, usePlan, useView } from "../state/index.js"
import { Bridge, Signed } from "../ufuk/Mini.jsx"
import { PriceHill } from "./Product.Hill.jsx"
import { Dial, Places } from "./Product.Dial.jsx"

const PARTS = [{ id: "bolge", label: "Bölgeler" }, { id: "fiyat", label: "Fiyat" }, { id: "mevsim", label: "Mevsim" }, { id: "neden", label: "Neden" }]

export default function ProductLens({ item, region, onClose }) {
  const w = usePlan(), { unit, months } = useView(), [part, setPart] = useState("bolge"), [at, setAt] = useState(null), guards = store.use((s) => s.guards), sel = { code: item.code, region }, f = fmt(unit), guard = guards[item.code], p = w.products(unit, months, region).find((x) => x.code === item.code), [tone, word] = stateOf(p), rows = w.months(sel, unit), fix = fixesOf(w).find((x) => x.code === item.code)
  const events = w.stones(N).filter((s) => s.ev && (!s.ev.code || s.ev.code === item.code) && (!s.ev.family || s.ev.family === item.family) && (!s.ev.region || !region || s.ev.region === region)), best = bestWeek(w, sel)
  const campaign = (week = best, cut = 0.08) => { const { undo } = addEvent({ kind: "kampanya", code: item.code, region, week, len: 3, pct: cut, name: item.name }); toast(`Kampanya ${day(ALL[week])}`, { undo }) }
  const price = (q) => { if (q < 0) { campaign(best, -q); return } const week = N + 4, { undo } = addEvent({ kind: "zam", code: item.code, region, week, pct: q, name: item.name }); toast(`Zam ${day(ALL[week])}`, { undo }) }
  const back = () => refocus(".ty-lens .le-events button", ".ty-lens footer .ty-btn", ".ty-lens button")
  const drop = (id) => { const undo = removeEvent(id); if (undo) toast("Kaldırıldı", { undo }); back() }
  const loosen = () => { const undo = setGuard(item.code, null); if (undo) toast("Temkin kalktı", { undo }); back() }
  // Ürünün bugünkü işi: sapan tahmin, belirsiz talep, yoksa kampanya. Gerileme sapmadan büyükse önce kampanya. Cümle düğmenin nedenidir
  const job = fix && !(word === "Düşüyor" && -p.pulse > Math.abs(fix.sapma)) ? { say: `Tahmin hep ${pct(Math.abs(fix.sapma), 1)} ${fix.sapma > 0 ? "fazla" : "eksik"} çıkıyor`, label: "Tahmini düzelt", icon: Target02Icon, run: () => toast(`Tahmin düzeldi, isabet ${pct(fix.after)}`, { undo: applyFix(item.code, fix.push) }) }
    : word === "Belirsiz" && !guard ? { say: `Talep belirsiz, artı eksi ${pct(p.width)}`, label: "Temkinli al", icon: Shield01Icon, run: () => toast("Temkinli pay kondu", { undo: setGuard(item.code, -0.06) }) }
    : { say: word === "Düşüyor" ? `Son 3 ayda ${pct(-p.pulse)} geriledi` : word === "Hedef altı" ? `Hedefin ${f(-p.gap)} altında` : `Kampanyaya en uygun hafta ${day(ALL[best])}`, label: "Kampanya kur", icon: Megaphone01Icon, run: () => campaign() }

  return (
    <Lens open id={item.code} title={item.name} sub={[item.family, item.code].join(" · ")} onClose={onClose} width="29rem"
      foot={<><Button kind="ink" icon={job.icon} onClick={job.run}>{job.label}</Button><span className="ty-gap" /><Button kind="ghost" onClick={() => go("nedenler", { urun: item.code, ...(region && { bolge: slug(region) }) })}>Nedenlerini gör<Icon of={ArrowRight01Icon} size={14} /></Button></>}>
      <section className="le-top"><Pic code={item.code} s={104} /><div><State t={tone}>{word}</State><Big>{f(p.value)}</Big><p>{region ?? "Türkiye"}, {months} ay<span data-tip="Geçen yıla göre"><Up v={p.yoy} /></span></p><small>{job.say}</small></div></section>
      <section className="le-yol"><Line months={rows} m={months} band={rangeOf(w, sel, unit)} days={false} at={at} f={f} label={`${item.name}: geçen yıl, tahmin ve hedef`} onAt={setAt} card={(i) => <><h4>{monLong(i)}</h4><p className="ty-s">{f(rows[i].value)}, hedef {f(rows[i].target)}</p></>} /><Key items={[KEY.past, KEY.cast, KEY.goal]} /></section>
      <section className="le-kisim">
        <header><Segmented size="sm" label="Ayrıntı" value={part} onChange={setPart} options={PARTS} />{region && <Button size="sm" kind="ghost" onClick={() => go("urunler", { bolge: slug(region), gorunum: "liste" })}>Bölgenin ürünleri</Button>}</header>
        {part === "bolge" && <Places w={w} code={item.code} region={region} unit={unit} months={months} onPick={(r) => openProduct(item.code, r === region ? undefined : r)} />}
        {part === "fiyat" && <PriceHill key={`${item.code}${region ?? ""}`} w={w} sel={sel} onApply={price} />}
        {part === "mevsim" && <Dial w={w} sel={sel} family={item.family} unit={unit} />}
        {part === "neden" && <Bridge rows={w.bridge(sel, unit, months)} format={f} height={176} />}
      </section>
      {(events.length > 0 || guard) && (
        <section><h4 className="le-bas">Takvimde</h4><ul className="le-events">
          {guard && <li><Icon of={Shield01Icon} size={16} /><span>Temkinli pay</span><i>{signedPct(guard, 0)}</i><Button size="sm" kind="ghost" icon={Delete02Icon} tip="Kaldır" onClick={loosen} /></li>}
          {events.map((s) => { const e = w.effect(s.id), k = unit === "ton" ? "ton" : "lira"; return (
            <li key={s.id}><Icon of={s.kind === "zam" ? SaleTag01Icon : Megaphone01Icon} size={16} /><span>{s.kind === "zam" ? "Zam" : "Kampanya"} {pct(s.ev.pct)}<small>{day(ALL[s.week])}</small></span><i data-tip="Yıla etkisi">{e && <Signed plus v={e[k]} {...numOf(k)} still />}</i><Button size="sm" kind="ghost" icon={Delete02Icon} tip="Kaldır" aria-label={`${s.label}, kaldır`} onClick={() => drop(s.id)} /></li>) })}
        </ul></section>)}
    </Lens>
  )
}
