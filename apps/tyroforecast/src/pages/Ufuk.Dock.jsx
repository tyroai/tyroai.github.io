// Dok: ufkun boyu, birim, kollar, kampanya, tayf. Deneme varken: kaydet, plana al, bırak.
import { useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import BookmarkAdd01Icon from "@hugeicons/core-free-icons/BookmarkAdd01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import LockKeyholeIcon from "@hugeicons/core-free-icons/LockKeyholeIcon"
import MegaphoneIcon from "@hugeicons/core-free-icons/Megaphone01Icon"
import PrismIcon from "@hugeicons/core-free-icons/PrismIcon"
import SlidersHorizontalIcon from "@hugeicons/core-free-icons/SlidersHorizontalIcon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import UndoIcon from "@hugeicons/core-free-icons/Undo02Icon"
import { Button, Dock, Input, Orb, Pop, Segmented, Slider, go, pct, toast, useKeys } from "@tyro/ui"
import { LEVERS, adoptTrial, allLocked, bestWeek, commitLevers, dropTrial, fmt, readLever, recallPlan, refocus, saveScenario, store, tryLevers, view, worldOf } from "../state/index.js"
import { Chance } from "../ufuk/Mini.jsx"
import { reach } from "../ufuk/reach.js"

const snap = (l, v) => (l.kind === "week" ? v : Math.round(v * 100) / 100)
/** Senaryoya kendiliğinden ad: en çok oynayan iki kol */
export const nameOf = (l) => LEVERS.filter((x) => l[x.id]).sort((a, b) => Math.abs(l[b.id]) / LEVERS.find((q) => q.id === b.id).max - Math.abs(l[a.id]) / a.max).slice(0, 2).map((x) => `${x.label} ${readLever(x, l[x.id])}`).join(", ") || "Yeni senaryo"

export function UfukDock({ w, sel, unit, months, levers, trial, prism, exam, desk, onDesk, onPrism, onAdd, onToday, phone }) {
  const [pop, setPop] = useState(null), kol = useRef(null), kayit = useRef(null), [name, setName] = useState("")
  const toggle = (k) => (k === "kol" ? onDesk(!desk) : setPop((p) => (p === k ? null : k)))
  const save = () => { const { undo } = saveScenario(name || nameOf(levers)); setPop(null); refocus('[aria-label="Kaydet"]'); toast("Senaryo kaydedildi", { undo, action: { label: "Aç", run: () => go("senaryolar") } }) }
  const text = !phone
  return (
    <>
      <Dock>
        <Segmented options={[3, 6, 12].map((id) => ({ id, label: phone ? String(id) : `${id} ay`, tip: phone ? `${id} ay` : undefined }))} value={months} onChange={(m) => view.set({ months: m })} label="Ufuk" />
        <hr />
        <Segmented options={[{ id: "lira", label: "₺" }, { id: "ton", label: "ton" }]} value={unit} onChange={(u) => view.set({ unit: u })} label="Birim" />
        <hr />
        {exam ? <Button kind="ink" size="sm" onClick={onToday}>Bugüne dön</Button> : <>
          <span ref={kol} data-light="kollar"><Button kind="ghost" icon={SlidersHorizontalIcon} lit={trial} aria-expanded={desk} tip={text ? undefined : "Kollar"} aria-label="Kollar" onClick={() => toggle("kol")}>{text && "Kollar"}</Button></span>
          <Button kind="ghost" icon={MegaphoneIcon} tip="Kampanya koy, en iyi haftaya" aria-label="Kampanya koy" onClick={() => onAdd(bestWeek(w, sel))} />
          <Button kind="ghost" icon={PrismIcon} lit={prism} aria-pressed={!!prism} tip={text ? "Işığı ayır" : "Tayf"} tipKey={text ? "Y" : undefined} aria-label="Tayf" data-light="tayf-ac" onClick={() => onPrism(!prism)}>{text && "Tayf"}</Button>
          {trial && <span className="uf-trial"><hr />
            <span ref={kayit}><Button kind="ghost" icon={BookmarkAdd01Icon} tip="Senaryo olarak kaydet" aria-label="Kaydet" aria-expanded={pop === "kayit"} onClick={() => { setName(nameOf(levers)); toggle("kayit") }} /></span>
            <Button kind="ink" size="sm" icon={text ? undefined : Tick02Icon} aria-label="Plana al" onClick={() => { setPop(null); toast("Plana alındı", { undo: adoptTrial() }); refocus('[aria-label="Kollar"]') }}>{text && "Plana al"}</Button>
            <Button kind="ghost" icon={Cancel01Icon} tip="Denemeyi bırak" aria-label="Denemeyi bırak" onClick={() => { setPop(null); toast("Deneme bırakıldı", { undo: dropTrial() }); refocus('[aria-label="Kollar"]') }} /></span>}
        </>}
      </Dock>
      {desk && !exam && <Levers {...{ w, sel, unit, months, levers, trial, phone }} onClose={() => { onDesk(false); kol.current?.querySelector("button").focus({ preventScroll: true }) }} />}
      <Pop anchor={kayit} open={pop === "kayit" && trial} onClose={() => { setPop(null); refocus('[aria-label="Kaydet"]') }} side="top" align="center" pad label="Senaryo kaydet">
        <form className="uf-save" onSubmit={(e) => { e.preventDefault(); save() }}><Input autoFocus aria-label="Senaryonun adı" value={name} onChange={setName} onFocus={(e) => e.target.select()} /><Button kind="ink" type="submit">Kaydet</Button></form>
      </Pop>
    </>
  )
}

/**
 * Dört kol: dok'un üstünde açılan konsol. Masada açık kalır, sahne ona yer açar ve canlı kalır. Esc kapatır.
 * Her kolun altında tek başına getirdiği; sonda TYRO hedefe giden en kısa yolu bulur.
 */
function Levers({ w, sel, unit, months, levers, trial, phone, onClose }) {
  const s = store.use(), f = fmt(unit), still = levers === s.levers, find = useMemo(() => (still ? reach(w, sel, unit, months) : null), [still, w, sel, unit, months]), [back, setBack] = useState([])
  useKeys({ escape: onClose })
  // Kol bırakılınca: o kol olmasaydı toplam ne olurdu
  const gains = useMemo(() => { if (!still) return null; const all = w.sums(sel, unit, months).mid; return Object.fromEntries(LEVERS.filter((l) => levers[l.id]).map((l) => [l.id, all - worldOf({ ...w.what, levers: { ...levers, [l.id]: 0 } }).sums(sel, unit, months).mid])) }, [still, w, sel, unit, months, levers])
  const last = useRef({}); if (gains) last.current = gains
  const done = (text, undo) => { if (!undo) return; setBack((b) => [...b, undo]); if (!phone) toast(text, { undo }) }
  const t = still ? w.total(sel, unit, months) : null, seen = useRef(null); if (t) seen.current = t.odds
  const body = (
    <section className={`uf-levers${phone ? " ty ty-float" : ""}`} aria-label="Kollar" onPointerMove={(e) => e.stopPropagation()}>
      {phone && <div className="uf-levers-x">{trial && still && <Button kind="ink" size="sm" onClick={() => { onClose(); toast("Plana alındı", { undo: adoptTrial() }) }}>Plana al</Button>}{back.length > 0 && <Button size="sm" icon={UndoIcon} aria-label="Geri al" onClick={() => { back[back.length - 1](); setBack((b) => b.slice(0, -1)) }} />}<Button size="sm" icon={Cancel01Icon} aria-label="Kapat" onClick={onClose} /></div>}
      {LEVERS.map((l) => { const v = levers[l.id], g = last.current[l.id]; return (
        <label key={l.id} className="uf-lever" data-on={v !== 0 || undefined}>
          <span>{l.label}</span><b>{readLever(l, v)}</b>
          <Slider value={v} min={l.min} max={l.max} step={l.step} origin={0} mark={s.base[l.id]} label={l.label} format={(q) => readLever(l, q)} onChange={(q) => tryLevers({ [l.id]: snap(l, q) })} onCommit={(q) => { const v = snap(l, q); if (v === s.levers[l.id]) tryLevers(null); else done(`${l.label} ${readLever(l, v)}`, commitLevers({ [l.id]: v })) }} />
          <small data-down={g < 0 || undefined}>{v && g != null ? `${g > 0 ? "+" : ""}${f(g)}` : ""}</small>
        </label>) })}
      <footer>
        <span className="uf-odds" data-tip="Hedefin tutma ihtimali"><Chance v={seen.current} />{pct(seen.current ?? 0)} ihtimal</span>
        {allLocked(s) ? <Button size="sm" icon={LockKeyholeIcon} tip="Bütün aylar kilitli, kollar oynatmaz" onClick={() => toast("Kilitler açıldı", { undo: recallPlan() })}>Kilitleri aç</Button>
          : <Button kind="light" size="sm" disabled={!find} onClick={() => done(`Yılda ${find.weeks} hafta kampanya`, commitLevers(find.levers))}><Orb size={16} follow={false} />Hedefe götür</Button>}
      </footer>
    </section>
  )
  return phone ? createPortal(body, document.body) : body
}
