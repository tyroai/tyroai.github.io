// Balon: imzadaki parçanın yanında açılan küçük alan. Masaüstünde imzanın üstündeki boşluğa iner, düzelttiğin yeri örtmez; telefonda klavyenin üstünde durur.
import { useEffect, useLayoutEffect, useRef } from "react"
import { createPortal } from "react-dom"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import Undo02Icon from "@hugeicons/core-free-icons/Undo02Icon"
import { Button, clamp, floatApp, Icon, sayUndo } from "@tyro/ui"
import { PARTS } from "../signatures/index.js"
import { canUndo, undoLast } from "../state/index.js"
import { Banner, Closing, dropPhoto, Eye, ICON, KEYS, Line, Office, Photo, Safe, valueOf } from "./fields.jsx"
import "./edit.css"

/** Yazılmayan parçaların içi: seçim, anahtar ya da geldiği yer */
function Body({ me, part, say, go }) {
  if (part === "photo") return <div className="sgy-pic"><Photo me={me} say={say} size="4rem" /><span>{me.photo ? <Button size="sm" kind="ghost" onClick={() => dropPhoto(me, say)}>Kaldır</Button> : "Seç ya da üstüne bırak"}</span></div>
  if (part === "address") return <div className="sgy-pick"><span>{me.address}</span><Office me={me} say={say} /></div>
  if (part === "banner") return <div className="sgy-pick"><Banner me={me} say={say} align="start" /></div>
  if (part === "closing") return <Closing me={me} say={say} auto />
  if (part === "mark") return <Safe me={me} say={say} />
  if (part === "qr") return <div className="sgy-pick"><span>Okutan dijital kartını görür</span><Button size="sm" kind="ghost" icon={ArrowUpRight01Icon} onClick={() => go("kartvizit/telefon")}>Aç</Button></div>
  return <div className="sgy-pick"><span>{valueOf(me, part)}</span><Button size="sm" kind="ghost" icon={ArrowUpRight01Icon} tip="Şirketten gelir, markada değişir" onClick={() => go(`marka/${me.companyId}`)}>Markada aç</Button></div>
}

/** anchor() → { part, sign } ekrandaki kutular ya da null · edge: sağda açık formun eni */
export function Bubble({ me, part, seq, anchor, edge = 0, phone, say, go, onPart, onClose, onAll }) {
  const box = useRef(null), last = useRef(null), i = seq.indexOf(part), keys = KEYS[part]?.filter((k) => k !== "roleEn" || me.lang !== "tr") ?? [], lines = part === "role" && me.lang === "en" ? ["roleEn", "role"] : keys
  const step = (d) => { const n = i < 0 ? (d > 0 ? seq[0] : seq[seq.length - 1]) : seq[i + d]; if (n) onPart(n); else onClose() }
  useEffect(() => { if (!keys.length && part !== "closing" && !box.current?.contains(document.activeElement)) box.current?.focus({ preventScroll: true }) }, [part]) // eslint-disable-line
  // Yer: kamera, yazı ve pencere değiştikçe izler
  useLayoutEffect(() => {
    let id = 0; const el = box.current
    const f = () => {
      id = requestAnimationFrame(f)
      if (phone) { const v = window.visualViewport, gap = v ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0; el.style.setProperty("--kb", `${gap}px`); return }
      const a = anchor() ?? last.current; if (!a) return; last.current = a
      const w = el.offsetWidth, h = el.offsetHeight, cx = a.part.left + Math.min(a.part.width, 220) / 2, x = clamp(cx - w / 2, 92, innerWidth - edge - w - 16), lo = 72, hi = innerHeight - h - 76
      const over = (y) => y < a.part.bottom + 6 && y + h > a.part.top - 6, y = [a.sign.top - h - 16, a.part.top - h - 16, a.part.bottom + 16, a.sign.bottom + 16].find((q) => q >= lo && q <= hi && !over(q)) ?? clamp(a.part.top - h - 16, lo, hi)
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; el.style.setProperty("--ax", `${clamp(cx - x, 22, w - 22)}px`); el.dataset.side = y > a.part.top ? "below" : "above"; el.dataset.set = ""
    }
    f(); return () => cancelAnimationFrame(id)
  }, [anchor, edge, phone])
  const arrows = (e) => { if (e.target.closest("input, [role=listbox], [role=switch]")) return; const d = { ArrowRight: 1, ArrowLeft: -1, Enter: e.target === box.current ? 1 : 0 }[e.key]; if (d) { e.preventDefault(); step(d) } }
  return createPortal(
    <section ref={box} data-ty-app={floatApp()} className="sgy-bub ty-float" data-phone={phone || undefined} tabIndex={-1} role="dialog" aria-label={PARTS[part]} onKeyDown={arrows}>
      <header>
        <Icon of={ICON[part]} size={16} /><b>{PARTS[part]}</b>
        {phone && <Button kind="ghost" icon={Undo02Icon} tip="Geri al" disabled={!canUndo()} onClick={() => sayUndo(undoLast())} />}
        {!["name", "closing"].includes(part) && <Eye me={me} part={part} say={say} />}
        <Button kind="ghost" icon={ArrowLeft01Icon} tip="Önceki" disabled={i === 0} onClick={() => step(-1)} /><Button kind="ghost" icon={ArrowRight01Icon} tip="Sonraki" tipKey="Enter" disabled={i === seq.length - 1} onClick={() => step(1)} />
        <Button kind="ghost" className="sgy-ok" icon={Tick02Icon} tip="Tamam" tipKey="Esc" onClick={onClose} />
      </header>
      <div className="sgy-in" key={part}>
        {lines.map((k, n) => <div key={k} className="sgy-lang">{part === "role" && lines.length > 1 && <em>{k === "role" ? "TR" : "EN"}</em>}{part === "office" && <em>Dahili</em>}<Line me={me} k={k} label={k === "roleEn" ? "İngilizce unvan" : k === "ext" ? "Dahili" : PARTS[part]} auto={n === 0} trap={n === (lines.length - 1)} onNext={n < lines.length - 1 ? () => box.current.querySelector(`[data-key="${lines[n + 1]}"]`).focus() : () => step(1)} onPrev={() => step(-1)} onEsc={onClose} onDone={(undo) => say(`${PARTS[part]} değişti`, undo)} /></div>)}
        {part === "office" && <div className="sgy-pick"><span>{me.officePhone}</span><Office me={me} say={say} /></div>}
        {!keys.length && <Body me={me} part={part} say={say} go={go} />}
      </div>
      {onAll && <button type="button" className="sgy-all" onClick={onAll}>Tüm alanlar</button>}
    </section>, document.body)
}
