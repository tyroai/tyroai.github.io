// Taşın penceresi: önce ışığa ne yaptığı, sonra kolları (indirim, süre), en altta kaldır.
import { useEffect, useState } from "react"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import { Button, Icon, Pop, Slider, Tag, addDays, day, pct, signedPct, toast } from "@tyro/ui"
import { ITEMS, N, commitEvent, fmt, numOf, shortFamily, tryEvent } from "../state/index.js"
import { Dip, Signed } from "../ufuk/Mini.jsx"
import { iconOf } from "../ufuk/Stones.jsx"

const holidayOf = (s, w, sel, unit) => { const h = s.stone && !s.past ? w.holiday(s.stone.key, sel, unit) : null; return h && Math.abs(h.week - s.week) < 0.01 ? h : null }
export function stoneTip(s, w, sel, unit) {
  if (s.fixed) { const h = holidayOf(s, w, sel, unit); return `${s.label}, ${day(s.stone.from)}${h ? ` · ${signedPct(h.pct, 0)}` : ""}` }
  const e = s.past ? null : w.effect(s.id)
  return `${s.label} · ${s.kind === "zam" ? `+${pct(s.ev.pct, 1)}` : `${s.len} hafta, −${pct(s.ev.pct)}`}${e ? ` · ${e.lira >= 0 ? "+" : ""}${fmt("lira")(e.lira)}` : ""}`
}
const scopeOf = (e) => [e.code ? ITEMS.find((p) => p.code === e.code)?.name : e.family && shortFamily(e.family), e.region].filter(Boolean).join(", ") || "Bütün ürünler"

export function StonePop({ s, el, w, sel, unit, onClose, onDrop, side }) {
  const [name, setName] = useState(s.label), own = !s.fixed, free = own && !s.past, zam = s.kind === "zam"
  useEffect(() => () => tryEvent(s.id, null), [s.id])
  const save = (patch, text) => { const undo = commitEvent(s.id, patch); if (undo) toast(text, { undo }) }
  const rename = () => { if (own && name.trim() && name.trim() !== s.label) save({ name: name.trim() }, "Ad değişti") }
  const close = () => { rename(); onClose() }
  const h = s.fixed ? holidayOf(s, w, sel, unit) : null, fx = own && !s.past ? w.effect(s.id) : null, lira = unit === "ton" ? fx?.ton : fx?.lira
  return (
    <Pop anchor={{ current: el }} open onClose={close} side={side} align="center" pad label={s.label} width="17.5rem">
      <div className="uf-pop">
        <header><span className="uf-pop-mark" data-kind={s.kind}><Icon of={iconOf(s)} size={15} /></span>
          {free ? <input aria-label="Ad" value={name} onChange={(e) => setName(e.target.value)} onBlur={rename} onKeyDown={(e) => { if (e.key === "Enter") close() }} /> : <b>{s.label}</b>}
          <small>{s.fixed ? `${day(s.stone.from)} – ${day(addDays(s.stone.to, -1))}` : day(s.ev.date)}</small></header>
        {s.fixed && !s.past && s.week - N > 0.5 && <Dip w={w} sel={sel} unit={unit} stone={s} />}
        {h && <p className="uf-pop-num"><Signed className="ty-mid" v={h.v} {...numOf(unit)} /><Tag tone="off">{signedPct(h.pct, 0)}</Tag></p>}
        {fx && <p className="uf-pop-num"><Signed className="ty-mid" v={lira} {...numOf(unit)} plus still /><Tag tone={fx.kar >= 0 ? "good" : "warn"} tip="Kâra etkisi">{fx.kar >= 0 ? "+" : ""}{fmt("lira")(fx.kar)} kâr</Tag></p>}
        {free && <>
          <label className="uf-knob"><span>{zam ? "Zam" : "İndirim"}</span><Slider value={Math.round(s.ev.pct * 1000) / 10} min={zam ? 0.5 : 2} max={zam ? 15 : 25} step={0.5} onChange={(v) => tryEvent(s.id, { pct: v / 100 })} onCommit={(v) => save({ pct: v / 100 }, zam ? "Zam değişti" : "İndirim değişti")} label={zam ? "Zam" : "İndirim"} format={(v) => pct(v / 100, 1)} /><b>{pct(s.ev.pct, 1)}</b></label>
          {!zam && <label className="uf-knob"><span>Süre</span><Slider value={s.len} min={1} max={12} onChange={(len) => tryEvent(s.id, { len })} onCommit={(len) => save({ len }, "Süre değişti")} label="Süre" format={(v) => `${v} hafta`} /><b>{s.len} hf</b></label>}
          <footer><span className="ty-3 ty-s ty-cut">{scopeOf(s.ev)}</span><Button kind="ghost" size="sm" icon={Delete02Icon} onClick={() => onDrop(s.id)}>Kaldır</Button></footer>
        </>}
      </div>
    </Pop>
  )
}
