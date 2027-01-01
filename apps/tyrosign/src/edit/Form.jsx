// Form: imzanın bütün alanları, rengi ve sırası tek yerde. Satıra gelince imzadaki karşılığı ışır, imzada bir yere dokununca satırı öne çıkar.
import { useEffect, useRef } from "react"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import DragDropVerticalIcon from "@hugeicons/core-free-icons/DragDropVerticalIcon"
import Redo02Icon from "@hugeicons/core-free-icons/Redo02Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import Undo02Icon from "@hugeicons/core-free-icons/Undo02Icon"
import { Button, day, Icon, Lens, sayRedo, sayUndo, Segmented, toast, useTheme } from "@tyro/ui"
import { LiveSignature } from "../desk/Live.jsx"
import { linesOf, PARTS } from "../signatures/index.js"
import { canRedo, canUndo, discardDraft, fullness, keepDesign, moveOrder, redoLast, setDesign, tryDesign, undoLast } from "../state/index.js"
import { Colors } from "./Colors.jsx"
import { Banner, Closing, dropPhoto, Eye, ICON, KEYS, Line, Office, Photo, Safe, valueOf } from "./fields.jsx"
import "./edit.css"

export const TABS = [{ id: "bilgi", label: "Bilgiler" }, { id: "renk", label: "Renk" }, { id: "sira", label: "Sıra" }]
/** Doluluk halkası: kalan yer açık kalır, tamamlanınca onaylanır */
function Full({ rate }) {
  const C = 2 * Math.PI * 16, all = rate > 0.999
  return <span className="sgy-full" data-all={all || undefined} role="img" aria-label={`Yüzde ${Math.round(rate * 100)} dolu`}><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" /><circle cx="20" cy="20" r="16" style={{ strokeDasharray: `${C * rate} ${C}` }} /></svg>{all ? <Icon of={Tick02Icon} size={16} weight={2.4} /> : <b>{Math.round(rate * 100)}</b>}</span>
}
function Row({ me, part, on, onLit, label, eye = true, say, children }) {
  return (
    <div className="sgy-row" data-row={part} data-on={on || undefined} data-off={me.hidden.includes(part) || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && onLit(part, "hover")} onPointerLeave={() => onLit(null, "hover")} onFocus={() => onLit(part, "focus")} onBlur={() => onLit(null, "focus")}>
      <span className="sgy-ico"><Icon of={ICON[part]} size={17} /></span>
      <div><small>{label ?? PARTS[part]}</small>{children}</div>
      {eye && <Eye me={me} part={part} say={say} />}
    </div>
  )
}
/** Sıra: tut, yerine bırak; seçili satır oklarla yürür. Göz satırı imzadan kaldırır, sırası kalır */
function Order({ me, on, onLit, say }) {
  const box = useRef(null), text = Object.fromEntries(linesOf({ ...me, hidden: [] }).map((r) => [r.part, r.text]))
  const down = (e, id) => {
    if (e.button) return
    const grip = e.currentTarget, el = grip.parentElement, rows = [...box.current.children], from = rows.indexOf(el), y0 = e.clientY, H = el.offsetHeight + 4; let to = from, far = false
    const move = (x) => { const dy = x.clientY - y0; if (!far && Math.abs(dy) < 5) return; if (!far) { far = true; el.dataset.held = "" } to = Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / H))); el.style.transform = `translateY(${dy}px)`; rows.forEach((r, i) => { if (r !== el) r.style.transform = i > from && i <= to ? `translateY(${-H}px)` : i < from && i >= to ? `translateY(${H}px)` : "" }) }
    const up = (x) => {
      grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); delete el.dataset.held
      box.current.dataset.still = ""; rows.forEach((r) => { r.style.transform = "" }); requestAnimationFrame(() => requestAnimationFrame(() => { if (box.current) delete box.current.dataset.still }))
      if (far && x.type === "pointerup" && to !== from) { const o = [...me.order]; o.splice(to, 0, o.splice(from, 1)[0]); say(`${PARTS[id]} yer değişti`, setDesign(me.id, { order: o }, "Sıra değişti")) }
    }
    grip.setPointerCapture(e.pointerId); grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up)
  }
  return <div ref={box} className="sgy-order" role="group" aria-label="Sıra">{me.order.map((id, k) => <div key={id} data-on={on === id || undefined} data-off={me.hidden.includes(id) || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && onLit(id, "hover")} onPointerLeave={() => onLit(null, "hover")}><button type="button" aria-label={`${PARTS[id]}, ${k + 1}. sırada. Oklarla taşınır`} onPointerDown={(e) => down(e, id)} onFocus={() => onLit(id, "focus")} onBlur={() => onLit(null, "focus")} onKeyDown={(e) => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); say(`${PARTS[id]} yer değişti`, moveOrder(me.id, id, d)) } }}><Icon of={DragDropVerticalIcon} size={16} /><b>{PARTS[id]}</b><span>{text[id] ?? "Boş"}</span></button><Eye me={me} part={id} say={say} /></div>)}</div>
}

/** part: imzada seçili parça (satırı öne çıkar) · onLit(parça, "hover"|"focus"): satırdan imzaya · sheet: telefonda alttan açılır, üstünde küçük önizleme durur */
export function Form({ me, tab = "bilgi", onTab, part, onLit, onClose, sheet, say, go }) {
  const box = useRef(null), [theme] = useTheme(), { rate, left } = fullness(me)
  const seek = (p) => { const r = box.current?.querySelector(`[data-row="${p}"]`); r?.scrollIntoView({ block: "center", behavior: "smooth" }); return r }
  useEffect(() => { if (part && tab === "bilgi") seek(part) }, [part, tab])
  const jump = () => { const p = left[0]; if (tab !== "bilgi") onTab("bilgi"); setTimeout(() => { const r = seek(p); (r?.querySelector("input:not([type=file])") ?? r?.querySelector("button"))?.focus({ preventScroll: true }) }, 60) }
  const next = (k) => () => { const l = [...box.current.querySelectorAll(".sgy-input")], i = l.findIndex((x) => x.dataset.key === k); if (l[i + 1]) l[i + 1].focus(); else l[i]?.blur() }
  const line = (k, label) => <Line me={me} k={k} label={label} mute={!sheet && !!part && KEYS[part]?.includes(k)} onNext={next(k)} onDone={(undo) => say(`${label} değişti`, undo)} />, row = { me, onLit, say }
  const back = () => { const undo = discardDraft(me.id); if (undo) toast("Yayındaki hâline döndü", { undo }) }
  const foot = <>
    <Button kind="ghost" icon={Undo02Icon} tip="Geri al" tipKey="⌘Z" disabled={!canUndo()} onClick={() => sayUndo(undoLast())} /><Button kind="ghost" icon={Redo02Icon} tip="Yinele" tipKey="⇧⌘Z" disabled={!canRedo()} onClick={() => sayRedo(redoLast())} />
    {me.seal && <Button kind="ghost" disabled={!me.changed.length} tip={`${day(me.seal.at)} tarihli yayındaki hâli`} onClick={back}>İlk hâline dön</Button>}
    <Button kind="ink" className="sgy-done" onClick={onClose}>Bitti</Button>
  </>
  return (
    <Lens open id="duzenle" title="İmzan" mark={<Full rate={rate} />} sub={left.length ? <button type="button" className="sgy-left" onClick={jump}>{PARTS[left[0]]} {me[left[0]] ? "düzelmeli" : "eksik"}{left.length > 1 ? `, ${left.length - 1} alan daha` : ""}</button> : "Bilgilerin tamam"} onClose={onClose} foot={foot} label="İmzayı düzenle">
      <div ref={box} className="sgy-form" data-sheet={sheet || undefined}>
        <div className="sgy-top">{sheet && <div className="sgy-mini"><LiveSignature identity={me} /></div>}<Segmented size="sm" label="Bölüm" value={tab} options={TABS} onChange={onTab} /></div>
        {tab === "bilgi" && <>
          <section className="sgy-card sgy-id" data-row="photo" data-on={part === "photo" || undefined}>
            <div onPointerEnter={() => onLit("photo", "hover")} onPointerLeave={() => onLit(null, "hover")}><Photo me={me} say={say} size="5rem" />{me.photo ? <span><Button kind="ghost" size="sm" onClick={() => dropPhoto(me, say)}>Kaldır</Button><Eye me={me} part="photo" say={say} /></span> : null}</div>
            <div>
              <Row {...row} part="name" on={part === "name"} eye={false}>{line("name", "Ad")}</Row>
              <Row {...row} part="role" on={part === "role"}>{line("role", "Unvan")}</Row>
              <div className="sgy-row sgy-sub" onFocus={() => onLit("role", "focus")} onBlur={() => onLit(null, "focus")}><div><small>İngilizce unvan</small>{line("roleEn", "İngilizce unvan")}</div></div>
            </div>
          </section>
          <section className="sgy-card">
            <Row {...row} part="phone" on={part === "phone"}>{line("phone", "Cep")}</Row>
            <Row {...row} part="mail" on={part === "mail"}>{line("mail", "E-posta")}</Row>
            <Row {...row} part="linkedin" on={part === "linkedin"}>{line("linkedin", "LinkedIn")}</Row>
            <Row {...row} part="office" on={part === "office"}><div className="sgy-two"><span>{me.officePhone} /</span>{line("ext", "Dahili")}</div></Row>
            <Row {...row} part="address" on={part === "address"} label="Ofis ve adres"><Office me={me} say={say} align="start" /></Row>
          </section>
          <section className="sgy-card">
            <Row {...row} part="company" on={part === "company"}><Fixed me={me} part="company" go={go} /></Row>
            <Row {...row} part="web" on={part === "web"}><Fixed me={me} part="web" go={go} /></Row>
            <Row {...row} part="mark" on={part === "mark"}><Safe me={me} say={say} /></Row>
            <Row {...row} part="banner" on={part === "banner"}><Banner me={me} say={say} align="start" /></Row>
          </section>
          <section className="sgy-card"><Row {...row} part="closing" on={part === "closing"} eye={false}><Closing me={me} say={say} /></Row></section>
        </>}
        {tab === "renk" && <Colors value={me.palette} dark={theme === "dark"} onTry={(id) => tryDesign(me.id, { palette: id })} onPick={(id, label) => say(`${label} paleti`, keepDesign(me.id, { palette: id }, `${label} paleti`))} />}
        {tab === "sira" && <Order me={me} on={part} onLit={onLit} say={say} />}
      </div>
    </Lens>
  )
}
const Fixed = ({ me, part, go }) => <button type="button" className="sgy-fixed" data-tip="Şirketten gelir, markada değişir" onClick={() => go(`marka/${me.companyId}`)}><span>{valueOf(me, part)}</span><Icon of={ArrowUpRight01Icon} size={15} /></button>
