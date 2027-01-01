// Ürün merceği: ürünün ufku, bölgeleri, fiyat tepesi ve mevsimi. Her sayfada açılır: { item, region?, onClose }
import "./Product.css"
import { useState } from "react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import Megaphone01Icon from "@hugeicons/core-free-icons/Megaphone01Icon"
import SaleTag01Icon from "@hugeicons/core-free-icons/SaleTag01Icon"
import Shield01Icon from "@hugeicons/core-free-icons/Shield01Icon"
import { Button, Delta, Icon, Lens, Num, day, go, pct, signedPct, slug, toast } from "@tyro/ui"
import { ALL, N, addEvent, bestWeek, fmt, numOf, openProduct, refocus, removeEvent, seriesOf, setGuard, store, usePlan, useView } from "../state/index.js"
import { Bridge, MiniHorizon, Signed } from "../ufuk/Mini.jsx"
import { PriceHill } from "./Product.Hill.jsx"
import { Dial, Places } from "./Product.Dial.jsx"

export default function ProductLens({ item, region, onClose }) {
  const w = usePlan(), { unit, months } = useView(), [why, setWhy] = useState(false), guards = store.use((s) => s.guards), sel = { code: item.code, region }, t = w.total(sel, unit, months), f = fmt(unit), guard = guards[item.code]
  const events = w.stones(N).filter((s) => s.ev && (!s.ev.code || s.ev.code === item.code) && (!s.ev.family || s.ev.family === item.family) && (!s.ev.region || !region || s.ev.region === region))
  const best = bestWeek(w, sel)
  const campaign = (week = best, cut = 0.08) => { const { undo } = addEvent({ kind: "kampanya", code: item.code, region, week, len: 3, pct: cut, name: item.name }); toast(`Kampanya ${day(ALL[week])}`, { undo }) }
  const price = (p) => { if (p < 0) { campaign(best, -p); return } const week = N + 4, { undo } = addEvent({ kind: "zam", code: item.code, region, week, pct: p, name: item.name }); toast(`Zam ${day(ALL[week])}`, { undo }) }
  const drop = (id) => { const undo = removeEvent(id); if (undo) toast("Kaldırıldı", { undo }); refocus(".ty-lens .le-events button", ".ty-lens footer .ty-btn", ".ty-lens button") }
  const loosen = () => { const undo = setGuard(item.code, null); if (undo) toast("Temkin kalktı", { undo }); refocus(".ty-lens .le-events button", ".ty-lens footer .ty-btn", ".ty-lens button") }

  return (
    <Lens open id={item.code} title={item.name} sub={[item.family, region, `${months} ayda beklenen`].filter(Boolean).join(" · ")} onClose={onClose} width="26rem"
      foot={<><Button kind="ink" icon={Megaphone01Icon} tip={`En verimli hafta ${day(ALL[best])}`} onClick={() => campaign()}>Kampanya ekle</Button><span className="ty-gap" /><Button kind="ghost" onClick={() => go("nedenler", { urun: item.code, ...(region && { bolge: slug(region) }) })}>Nedenlerini gör<Icon of={ArrowRight01Icon} size={14} /></Button></>}>
      <section className="le-top">
        <div className="le-sum"><Num className="ty-mid" v={t.mid} {...numOf(unit, t.mid)} /><span data-tip="Geçen yıla göre"><Delta v={t.yoy} /></span><span className="ty-tab" data-tip="On olasılıktan sekizi bu arada">{f(t.lo)} – {f(t.hi)}</span><Button size="sm" kind="ghost" aria-expanded={why} lit={why} onClick={() => setWhy((v) => !v)}>Neden?</Button></div>
        {why ? <div className="le-why"><Bridge rows={w.bridge(sel, unit, months)} format={f} height={132} /></div> : <MiniHorizon past={seriesOf(sel, unit).v} run={w.run(sel, unit)} back={40} ahead={52} height={132} n={44} label={`${item.name}: geçen aylar ve tahmin`} />}
      </section>
      <Places w={w} code={item.code} region={region} unit={unit} months={months} onPick={(r) => openProduct(item.code, r === region ? undefined : r)} />
      <PriceHill key={`${item.code}${region ?? ""}`} w={w} sel={sel} onApply={price} />
      <Dial w={w} sel={sel} family={item.family} unit={unit} />
      {(events.length > 0 || guard) && (
        <ul className="le-events">
          {guard && <li><Icon of={Shield01Icon} size={15} /><span>Temkinli pay</span><i>{signedPct(guard, 0)}</i><Button size="sm" kind="ghost" icon={Delete02Icon} tip="Kaldır" onClick={loosen} /></li>}
          {events.map((s) => { const e = w.effect(s.id), k = unit === "ton" ? "ton" : "lira"; return (
            <li key={s.id}><Icon of={s.kind === "zam" ? SaleTag01Icon : Megaphone01Icon} size={15} /><span>{day(ALL[s.week])}<small>{s.kind === "zam" ? "Zam" : "Kampanya"} {pct(s.ev.pct)}</small></span><i data-tip="Yıla etkisi">{e && <Signed plus v={e[k]} {...numOf(k)} still />}</i><Button size="sm" kind="ghost" icon={Delete02Icon} tip="Kaldır" aria-label={`${s.label}, kaldır`} onClick={() => drop(s.id)} /></li>) })}
        </ul>)}
    </Lens>
  )
}
