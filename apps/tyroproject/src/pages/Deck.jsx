// Sunum: altı sahne, tek küre. at: adresteki sahne (1-6). Oklar, boşluk, Home/End · F tam ekran · P yazdır
import { useEffect, useRef, useState } from "react"
import { createPortal, flushSync } from "react-dom"
import ArrowExpand01Icon from "@hugeicons/core-free-icons/ArrowExpand01Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ArrowShrink01Icon from "@hugeicons/core-free-icons/ArrowShrink01Icon"
import PrinterIcon from "@hugeicons/core-free-icons/PrinterIcon"
import Xls01Icon from "@hugeicons/core-free-icons/Xls01Icon"
import { Button, Orb, day, go, useKeys } from "@tyro/ui"
import { TODAY, actions, usePlan } from "../state/index.js"
import { useDecisions } from "./Deck.decide.jsx"
import { SCENES, Scene } from "./Deck.scenes.jsx"
import "./Deck.css"

const N = SCENES.length
export default function Deck({ at }) {
  const D = usePlan(), box = useRef(null), i = at - 1, { waiting } = useDecisions(), [orb, setOrb] = useState(null), [full, setFull] = useState(false), [paper, setPaper] = useState(false), swipe = useRef(null)
  const to = (n) => { if (n >= 1 && n <= N && n !== at) go(`sunum/${n}`, null, { replace: true }) }
  const wide = async () => { if (full) { setFull(false); if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}) } else { setFull(true); await document.documentElement.requestFullscreen?.().catch(() => {}) } }
  // Tuvaller önce fotoğrafa çevrilir: PDF on kat küçülür (⌘P de buradan geçer; menüden yazdırma doğrudan tuvali basar)
  const print = async () => {
    flushSync(() => setPaper(true))
    await Promise.all([...document.querySelectorAll(".pz-print .pz-scene > canvas")].map(async (c) => {
      const t = Object.assign(document.createElement("canvas"), { width: c.width, height: c.height }), g = t.getContext("2d"), img = new Image()
      g.fillStyle = "#fff"; g.fillRect(0, 0, t.width, t.height); g.drawImage(c, 0, 0)
      img.src = t.toDataURL("image/jpeg", 0.93); await img.decode(); c.after(img); c.style.display = "none"
    }))
    window.print()
  }
  useKeys({ arrowright: () => to(at + 1), arrowleft: () => to(at - 1), pagedown: () => to(at + 1), pageup: () => to(at - 1), " ": (e) => (e.target.closest?.("button") ? false : to(at + 1)), home: () => to(1), end: () => to(N), f: () => { wide() }, p: print, "mod+p": print, escape: () => { if (!full) return false; wide(); return true } })
  useEffect(() => { const f = () => { if (!document.fullscreenElement) setFull(false) }; document.addEventListener("fullscreenchange", f); return () => { document.removeEventListener("fullscreenchange", f); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) } }, []) // slayttan ayrıntıya gidilince tam ekran da kapanır
  // Yazdır ve ⌘P: altı sahne aydınlık kâğıtta, hepsi birden
  useEffect(() => {
    const on = () => flushSync(() => setPaper(true)), off = () => setPaper(false)
    window.addEventListener("beforeprint", on); window.addEventListener("afterprint", off)
    return () => { window.removeEventListener("beforeprint", on); window.removeEventListener("afterprint", off) }
  }, [])
  const touch = { onTouchStart: (e) => { const t = e.touches[0]; swipe.current = [t.clientX, t.clientY] }, onTouchEnd: (e) => { const s = swipe.current, t = e.changedTouches[0]; if (!s) return; const dx = t.clientX - s[0]; if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(t.clientY - s[1]) * 1.6) to(at + (dx < 0 ? 1 : -1)) } }
  const stage = (
    <section ref={box} className={`pz-deck ${full ? "ty ty-float" : ""}`} data-full={full || undefined} aria-roledescription="sunum" aria-label={SCENES[i].name} {...touch}>
      <Scene key={SCENES[i].id} i={i} D={D} waiting={waiting} onOrb={setOrb} />
      {orb && <span className="pz-guide" style={{ transform: `translate(${orb.x}px, ${orb.y}px) scale(${orb.s / 168})` }}><Orb size={168} shadow mood={i === N - 1 && !waiting ? "happy" : "idle"} /></span>}
      <div className="ty-dock pz-remote" data-light="kumanda" role="toolbar" aria-label="Sunum">
        <Button kind="ghost" icon={ArrowLeft01Icon} tip="Önceki" tipKey="←" disabled={at === 1} onClick={() => to(at - 1)} />
        <span className="pz-dots">{SCENES.map((s, k) => <button key={s.id} type="button" aria-current={k === i ? "step" : undefined} aria-label={s.name} data-tip={s.name} onClick={() => to(k + 1)}><i /></button>)}</span>
        <Button kind="ghost" icon={ArrowRight01Icon} tip="Sonraki" tipKey="→" disabled={at === N} onClick={() => to(at + 1)} />
        <hr />
        <Button kind="ghost" icon={full ? ArrowShrink01Icon : ArrowExpand01Icon} tip={full ? "Küçült" : "Tam ekran"} tipKey="F" onClick={wide} />
        <Button kind="ghost" icon={PrinterIcon} tip="Yazdır, PDF" tipKey="P" onClick={print} />
        <Button kind="ghost" icon={Xls01Icon} tip="Excel" onClick={actions.excel} />
      </div>
    </section>
  )
  return (
    <>
      {full ? createPortal(stage, document.body) : stage}
      {paper && createPortal(
        <div className="pz-print ty" data-ty-app="project" data-ty-theme="light">
          {SCENES.map((s, k) => <article key={s.id}><Scene i={k} D={D} waiting={waiting} still>{(o) => <span className="pz-guide" style={{ transform: `translate(${o.x}px, ${o.y}px) scale(${o.s / 168})` }}><Orb size={168} shadow follow={false} /></span>}</Scene><footer><b>tyro Project</b><span>{s.name}</span><span>{day(TODAY)} {TODAY.getFullYear()}</span><span>{k + 1}/{N}</span></footer></article>)}
        </div>, document.body)}
    </>
  )
}
