// Hücre penceresi: değer ve iki sözcüklük neden. Nedene dokunmak işi bitirir. Yanında kim neyi düzeltmiş listesi.
import { useEffect, useRef, useState } from "react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import CloudAngledRainIcon from "@hugeicons/core-free-icons/CloudAngledRainIcon"
import Agreement02Icon from "@hugeicons/core-free-icons/Agreement02Icon"
import Megaphone01Icon from "@hugeicons/core-free-icons/Megaphone01Icon"
import PackageRemove01Icon from "@hugeicons/core-free-icons/PackageRemove01Icon"
import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import SwordsIcon from "@hugeicons/core-free-icons/SwordsIcon"
import Undo02Icon from "@hugeicons/core-free-icons/Undo02Icon"
import { Button, Face, Icon, Pop, month, num, rel, toast } from "@tyro/ui"
import { WHY, clearCell, fmt, shortFamily, signed, store } from "../state/index.js"

const ICON = [Building03Icon, SwordsIcon, Agreement02Icon, PackageRemove01Icon, CloudAngledRainIcon, Megaphone01Icon]
/** Hücrede yazan biçim: ₺ milyon (130,7) ya da ton (2.345) */
export const cellText = (unit, v) => (unit === "ton" ? num(v) : num(v / 1e6, Math.abs(v) < 1e8 ? 1 : 0))
export const cellValue = (unit, text) => { const t = text.trim().replace(/\s/g, ""), n = unit === "ton" ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t.replace(",", ".")) * 1e6; return t && Number.isFinite(n) && n > 0 ? n : null }

export function EditPop({ el, title, unit, cell, value, typed, why, onValue, onApply, onCancel, onReset }) {
  const [text, setText] = useState(typed ?? cellText(unit, value)), box = useRef(null), esc = useRef(false), d = value / cell.sistem - 1
  useEffect(() => { const i = box.current; if (!i) return; i.focus({ preventScroll: true }); if (typed == null) i.select(); else { onValue(cellValue(unit, typed)); i.setSelectionRange(9, 9) } }, []) // eslint-disable-line
  useEffect(() => { const f = (e) => { if (e.key === "Escape") esc.current = true }; window.addEventListener("keydown", f, true); return () => window.removeEventListener("keydown", f, true) }, [])
  const step = (k) => { const v = value + (k * cell.sistem) / 100; onValue(v); setText(cellText(unit, v)) }
  return (
    <Pop anchor={el} open onClose={() => (esc.current ? onCancel() : onApply(why))} align="center" pad width="17.5rem" label={title}>
      <form className="pl-edit" onSubmit={(e) => { e.preventDefault(); onApply(why) }}>
        <header><span>{title}</span>{cell.edit && <Button kind="ghost" size="sm" icon={Undo02Icon} tip="Sisteme dön" aria-label="Sisteme dön" onClick={onReset} />}</header>
        <label><input ref={box} inputMode="decimal" autoComplete="off" aria-label={`${title}, ${unit === "ton" ? "ton" : "milyon lira"}`} value={text} onChange={(e) => { setText(e.target.value); onValue(cellValue(unit, e.target.value)) }} onKeyDown={(e) => { const k = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); step(k * (e.shiftKey ? 5 : 1)) } }} /><small>{unit === "ton" ? "ton" : "Mn ₺"}</small><b data-tip={`Sistem ${fmt(unit)(cell.sistem)}`}>{Math.abs(d) < 0.0005 ? "sistem" : signed(d)}</b></label>
        <div className="pl-why" role="group" aria-label="Neden">{WHY.map((x, i) => <button key={x} type="button" aria-pressed={x === why} onClick={() => onApply(x)}><Icon of={ICON[i]} size={15} />{x}</button>)}</div>
      </form>
    </Pop>
  )
}

/** Düzeltmelerin listesi: kim, nerede, sistemden ne kadar uzakta, neden. Dokununca hücresi bulunur */
export function Edits({ rows, onFind }) {
  const [open, set] = useState(false), ref = useRef(null), locks = store.use((s) => s.locks), list = rows.flatMap((m) => m.cells.filter((c) => c.edit).map((c) => ({ m, c })))
  useEffect(() => { if (!list.length) set(false) }, [list.length])
  if (!list.length) return null
  return (
    <>
      <button ref={ref} type="button" className="pl-edits" aria-expanded={open} onClick={() => set((v) => !v)}><i />{list.length} düzeltme</button>
      <Pop anchor={ref} open={open} onClose={() => set(false)} pad width="21rem" label="Düzeltmeler">
        <ul className="pl-log">{list.map(({ m, c }) => <li key={m.key + c.family}>
          <button type="button" onClick={() => { set(false); onFind(m.key, c.family) }}><Face name={c.edit.by} size={26} tip={false} /><span><b>{month(m.date)}, {shortFamily(c.family)}</b><small>{c.edit.why} · {rel(c.edit.at)}</small></span><em data-down={c.value < c.sistem || undefined}>{signed(c.value / c.sistem - 1)}</em></button>
          <Button kind="ghost" size="sm" icon={Cancel01Icon} disabled={!!locks[m.key]} aria-label={`${month(m.date)} ${c.family} düzeltmesini kaldır`} onClick={() => toast("Sisteme döndü", { undo: clearCell(m.key, c.family) })} />
        </li>)}</ul>
      </Pop>
    </>
  )
}
