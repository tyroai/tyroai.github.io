// Işık masası: her senaryo bir kanal. Lambası sahnede mi, dört sürgüsü kolları, şeridi adı. Sürgü oynadıkça demet bükülür.
import { useEffect, useRef, useState } from "react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import ChartUpIcon from "@hugeicons/core-free-icons/ChartUpIcon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import Megaphone01Icon from "@hugeicons/core-free-icons/Megaphone01Icon"
import MoneyExchange03Icon from "@hugeicons/core-free-icons/MoneyExchange03Icon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import Tag01Icon from "@hugeicons/core-free-icons/Tag01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, Icon, Menu, clamp, pct, signedPct } from "@tyro/ui"
import { LEVERS } from "../state/index.js"

const ICON = { fiyat: Tag01Icon, kur: MoneyExchange03Icon, buyume: ChartUpIcon, kampanya: Megaphone01Icon }
export const read = (l, v) => (l.kind === "week" ? `${v} hf` : v ? signedPct(v, 0) : "%0")
const snap = (l, v) => clamp(Math.round(v / l.step) * l.step, l.min, l.max)
const round = (v) => Math.round(v * 100) / 100

/** Dikey sürgü: ışık sıfırdan başlığa dolar. Çift basınca sıfıra döner */
function Fader({ l, v, onTry, onCommit, who }) {
  const ref = useRef(null), drag = useRef(null), at = (q) => ((q - l.min) / (l.max - l.min)) * 100, a = at(0), b = at(v)
  const put = (e) => { const r = ref.current.getBoundingClientRect(); return round(snap(l, l.min + clamp((r.bottom - (e.clientY - drag.current.off)) / r.height, 0, 1) * (l.max - l.min))) }
  const keys = (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key], n = e.key === "Home" ? 0 : d ? round(snap(l, v + d * l.step)) : null; if (n === null) return; e.preventDefault(); e.stopPropagation(); if (n !== v) onCommit(n) }
  return (
    <span className="sn-fader" data-set={v !== 0 || undefined}>
      <b>{v ? read(l, v) : ""}</b>
      <span ref={ref} className="sn-slot" role="slider" tabIndex={0} aria-orientation="vertical" aria-label={`${who}: ${l.label}`} aria-valuemin={l.min} aria-valuemax={l.max} aria-valuenow={v} aria-valuetext={read(l, v)} onKeyDown={keys} onDoubleClick={() => v && onCommit(0)}
        onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); const r = ref.current.getBoundingClientRect(), cap = r.bottom - (b / 100) * r.height, near = Math.abs(e.clientY - cap) < 13; drag.current = { off: near ? e.clientY - cap : 0, v }; if (!near) { drag.current.v = put(e); onTry(drag.current.v) } }}
        onPointerMove={(e) => { if (!drag.current) return; const n = put(e); if (n !== drag.current.v) { drag.current.v = n; onTry(n) } }}
        onPointerUp={() => { const d = drag.current; drag.current = null; if (d) onCommit(d.v) }} onPointerCancel={() => { drag.current = null; onTry(null) }}>
        <i style={{ bottom: `${Math.min(a, b)}%`, height: `${Math.abs(b - a)}%` }} /><u style={{ bottom: `${a}%` }} /><em style={{ bottom: `${b}%` }} />
      </span>
      <span className="sn-icon" data-tip={l.label}><Icon of={ICON[l.id]} size={15} /></span>
    </span>
  )
}

function Strip({ x, n, on, lit, adopted, naming, onLamp, onFocus, onTry, onCommit, onName, onAdopt, onCopy, onRemove }) {
  const [text, setText] = useState(null), undo = useRef(false)
  const done = () => { if (text != null && !undo.current && text.trim() && text !== x.name) onName(text.trim()); undo.current = false; setText(null); e?.currentTarget?.scrollTo?.(0) }
  return (
    <section className="sn-strip" aria-label={x.name} data-on={on || undefined} data-lit={lit || undefined} data-light={`senaryo-${x.id}`} onClick={(e) => { if (!e.target.closest("button, input, .sn-slot, .ty-pop")) onFocus() }}>
      <header>
        <button type="button" className="sn-lamp" role="switch" aria-checked={on} aria-label={`${x.name} sahnede`} data-tip={on ? "Söndür" : "Yak"} onClick={onLamp}><i /></button>
        <input aria-label="Senaryonun adı" value={text ?? x.name} maxLength={22} autoFocus={naming} onFocus={(e) => { setText(x.name); e.target.select() }} onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); undo.current = true; e.currentTarget.blur() } }} />
        <Menu align="end" side="top" label={x.name} items={[{ label: "Kopyala", icon: Copy01Icon, run: onCopy }, { label: "Sil", icon: Delete02Icon, tone: "bad", run: onRemove }]}><Button kind="ghost" size="sm" icon={MoreHorizontalIcon} aria-label={`${x.name} menüsü`} /></Menu>
      </header>
      <div className="sn-bank">{LEVERS.map((l) => <Fader key={l.id} l={l} v={x.levers[l.id]} who={x.name} onTry={(v) => onTry(v === null ? null : { [l.id]: v })} onCommit={(v) => onCommit({ [l.id]: v }, `${l.label} ${read(l, v)}`)} />)}</div>
      <div className="sn-out">
        <b data-down={n.diff < 0 || undefined}>{n.text}</b>
        {n.odds != null && <span className="sn-odds" data-tip="Hedefi aşma olasılığı"><i style={{ "--v": n.odds }} />{pct(n.odds)}</span>}
        {x.extra.map((e) => <span key={e.id} className="sn-stone" data-tip={`${e.name}, ${e.len} hafta`}><Icon of={Megaphone01Icon} size={12} /></span>)}
        <Button size="sm" kind={adopted ? "ghost" : "soft"} icon={adopted ? Tick02Icon : undefined} disabled={adopted} onClick={onAdopt}>{adopted ? "Planda" : "Plana al"}</Button>
      </div>
    </section>
  )
}
export function Desk({ list, onNew, ...on }) {
  // Dar masada öndeki kanal görünür yere kayar
  const box = useRef(null), lit = list.find((q) => q.lit)?.key
  useEffect(() => { const d = box.current, el = d?.querySelector("[data-lit]"); if (el && d.scrollWidth > d.clientWidth + 4) d.scrollTo({ left: el.offsetLeft - (d.clientWidth - el.offsetWidth) / 2, behavior: "smooth" }) }, [lit, list.length])
  return (
    <div ref={box} className="sn-desk">
      {list.map(({ key, ...q }) => <Strip key={key} {...q} onLamp={() => on.onLamp(q.x.id)} onFocus={() => on.onFocus(q.x.id)} onTry={(p) => on.onTry(q.x.id, p)} onCommit={(p, t) => on.onCommit(q.x.id, p, t)} onName={(t) => on.onName(q.x.id, t)} onAdopt={() => on.onAdopt(q.x.id)} onCopy={() => on.onCopy(q.x)} onRemove={() => on.onRemove(q.x)} />)}
      <button type="button" className="sn-new" aria-label="Yeni senaryo" data-tip="Yeni senaryo" onClick={onNew}><Icon of={Add01Icon} size={20} /></button>
    </div>
  )
}
