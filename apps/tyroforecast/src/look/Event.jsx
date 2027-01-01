// Kampanya ve zam: takvimdeki bir olaya basınca açılan pencere, bir de "Kampanya ekle" düğmesi.
import { useEffect, useMemo, useRef, useState } from "react"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import Megaphone01Icon from "@hugeicons/core-free-icons/Megaphone01Icon"
import Tag01Icon from "@hugeicons/core-free-icons/Tag01Icon"
import { Button, Icon, Num, Pop, Select, Slider, Tag, day, pct, toast } from "@tyro/ui"
import { ALL, FAMILIES, ITEMS, addEvent, bestWeek, commitEvent, fmt, numOf, removeEvent, shortFamily, tryEvent } from "../state/index.js"
import { Pic } from "./Pic.jsx"
import "./event.css"

const scopeOf = (e) => [e.code ? ITEMS.find((p) => p.code === e.code)?.name : e.family && shortFamily(e.family), e.region].filter(Boolean).join(", ") || "Bütün ürünler"
export const eventIcon = (kind) => (kind === "zam" ? Tag01Icon : Megaphone01Icon)
const Knob = ({ label, children, text }) => <label className="fv-knob"><span>{label}</span>{children}<b>{text}</b></label>

/** s: w.stones() satırı · el: basılan düğme. Kollar oynarken etkisi canlı hesaplanır, bırakınca yazılır */
export function EventPop({ s, el, w, onClose, side = "bottom" }) {
  const [name, setName] = useState(s.label), free = !s.past, hike = s.kind === "zam", fx = free ? w.effect(s.id) : null
  useEffect(() => () => tryEvent(s.id, null), [s.id])
  const save = (patch, text) => { const undo = commitEvent(s.id, patch); if (undo) toast(text, { undo }) }
  const rename = () => { if (free && name.trim() && name.trim() !== s.label) save({ name: name.trim() }, "Ad değişti") }
  const close = () => { rename(); onClose() }, drop = () => { onClose(); const undo = removeEvent(s.id); if (undo) toast("Takvimden kalktı", { undo }) }
  return (
    <Pop anchor={{ current: el }} open onClose={close} side={side} align="center" pad label={s.label} width="18rem">
      <div className="fv-event">
        <header><span data-kind={s.kind}><Icon of={eventIcon(s.kind)} size={15} /></span>{free ? <input aria-label="Ad" value={name} onChange={(e) => setName(e.target.value)} onBlur={rename} onKeyDown={(e) => { if (e.key === "Enter") close() }} /> : <b>{s.label}</b>}<small>{day(s.ev.date)}</small></header>
        {fx && <p><strong>{fx.lira > 0 ? "+" : ""}<Num v={fx.lira} {...numOf("lira", fx.lira)} still /></strong><Tag tone={fx.kar >= 0 ? "good" : "warn"} tip="Kâra etkisi">{fx.kar >= 0 ? "+" : ""}{fmt("lira")(fx.kar)} kâr</Tag></p>}
        {free && <>
          <Knob label={hike ? "Zam" : "İndirim"} text={pct(s.ev.pct, 1)}><Slider value={Math.round(s.ev.pct * 1000) / 10} min={hike ? 0.5 : 2} max={hike ? 15 : 25} step={0.5} onChange={(v) => tryEvent(s.id, { pct: v / 100 })} onCommit={(v) => save({ pct: v / 100 }, hike ? "Zam değişti" : "İndirim değişti")} label={hike ? "Zam" : "İndirim"} format={(v) => pct(v / 100, 1)} /></Knob>
          {!hike && <Knob label="Süre" text={`${s.len} hafta`}><Slider value={s.len} min={1} max={12} onChange={(len) => tryEvent(s.id, { len })} onCommit={(len) => save({ len }, "Süre değişti")} label="Süre" format={(v) => `${v} hafta`} /></Knob>}
          <footer><span>{scopeOf(s.ev)}</span><Button kind="ghost" size="sm" icon={Delete02Icon} onClick={drop}>Kaldır</Button></footer>
        </>}
      </div>
    </Pop>
  )
}
/** Kampanya ekle: aile, indirim ve süre seçilir; en uygun hafta satıştan hesaplanır */
export function AddEvent({ w, sel = {} }) {
  const box = useRef(null), [open, show] = useState(false), [family, setFamily] = useState(null), [cut, setCut] = useState(8), [len, setLen] = useState(3), code = sel.code && !family ? sel.code : undefined, kin = family ?? sel.family
  const week = useMemo(() => (open ? bestWeek(w, { family: kin, code, region: sel.region }, len) : 0), [open, w, kin, code, sel.region, len]), item = code && ITEMS.find((p) => p.code === code)
  const add = () => { show(false); toast(`Kampanya ${day(ALL[week])} haftasına kondu`, { undo: addEvent({ kind: "kampanya", name: item?.name ?? (kin ? `${shortFamily(kin)} kampanyası` : "Kampanya"), code, family: code ? undefined : kin, region: sel.region, week, len, pct: cut / 100 }).undo }) }
  return (
    <span ref={box}><Button kind="ink" icon={Megaphone01Icon} aria-expanded={open} onClick={() => { setFamily(null); show(!open) }}>Kampanya ekle</Button>
      <Pop anchor={box} open={open} onClose={() => show(false)} align="end" pad label="Kampanya ekle" width="19rem">
        <div className="fv-event">
          {item ? <div className="fv-uad"><Pic code={item.code} s={30} /><span><b>{item.name}</b><small>{sel.region ?? "Bütün bölgeler"}</small></span></div> : <Select label="Aile" all="Bütün aileler" options={FAMILIES.map((x) => ({ id: x, label: x, mark: <Pic family={x} s={22} /> }))} value={kin} onChange={(x) => setFamily(x)} />}
          <Knob label="İndirim" text={pct(cut / 100)}><Slider value={cut} min={2} max={25} onChange={setCut} label="İndirim" format={(v) => pct(v / 100)} /></Knob>
          <Knob label="Süre" text={`${len} hafta`}><Slider value={len} min={1} max={8} onChange={setLen} label="Süre" format={(v) => `${v} hafta`} /></Knob>
          <p className="fv-event-when"><span>En uygun hafta</span><b>{open && day(ALL[week])}</b></p>
          <Button kind="ink" onClick={add}>Takvime koy</Button>
        </div>
      </Pop></span>
  )
}
