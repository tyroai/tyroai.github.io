// Posta pencereleri: her programın kendi çerçevesi, ölçüsü ve yazısı. Gündüz ve gece hâli üst üste durur, bıçak ayırır.
import { useCallback, useEffect, useMemo, useRef } from "react"
import { clamp, isCalm } from "@tyro/ui"
import { signatureHtml } from "../signatures/index.js"
import { LiveSignature } from "../desk/Live.jsx"
import { through } from "./Signature.dark.js"

const Bars = ({ of }) => of.map((w, i) => <i key={i} className="sgi-bar" style={{ width: `${w}%` }} />)
const Dots = ({ n }) => Array.from({ length: n }, (_, i) => <i key={i} />)
function Mail({ client, dark, me, variant, photo, onPart }) {
  const html = useMemo(() => through(signatureHtml(me, { variant }), client, dark), [me, variant, client, dark]), en = me.lang === "en", reply = variant === "reply"
  const who = <div className="sgi-who"><img src={photo} alt="" /><div><b>{me.name}</b><span>{client === "gmail" ? me.mail : "Zeynep Acar"}</span></div><time>09:41</time></div>
  return (
    <div className="sgi-win" data-client={client} data-night={dark || undefined}>
      {client === "outlook" && <><div className="sgi-head"><i /><b /><span><Dots n={3} /></span></div><div className="sgi-tools"><Dots n={7} /></div></>}
      {client === "klasik" && <><div className="sgi-tabs"><Dots n={5} /></div><div className="sgi-ribbon"><Dots n={9} /></div></>}
      {client === "apple" && <div className="sgi-mac"><Dots n={3} /><span><Dots n={4} /></span></div>}
      {client === "phone" && <div className="sgi-ios"><i /><span><Dots n={2} /></span></div>}
      {["gmail", "outlook"].includes(client) && <h2>{reply ? "Re: " : ""}{en ? "Your quote" : "Teklifiniz"}{client === "gmail" && <i />}</h2>}
      {who}
      {!["gmail", "outlook"].includes(client) && <h2>{reply ? "Re: " : ""}{en ? "Your quote" : "Teklifiniz"}</h2>}
      <div className="sgi-body"><Bars of={reply ? [58, 34] : [20, 90, 96, 64]} /></div>
      <LiveSignature key={`${me.signature}${variant}`} className="sgi-ink" identity={me} html={html} onPart={onPart} quiet={dark} />
      {reply && <blockquote><Bars of={[30, 84, 92, 76, 40]} /></blockquote>}
      {client === "gmail" && <div className="sgi-pills"><i /><i /></div>}
    </div>
  )
}
/** Gündüz / gece bıçağı. cut: gecenin başladığı yer (0..1); sürüklenir, oklarla yürür */
/** edit: parçalar usulca belli olur; işaretler yalnız bu pencerenin stilidir, imzanın HTML'ine hiçbir şey yazılmaz */
export function Eyeglass({ client, me, variant, photo, cut, onCut, onPart, picked, edit }) {
  const box = useRef(null), at = useRef(cut), raf = useRef(0)
  const set = useCallback((v) => { at.current = v; box.current?.style.setProperty("--cut", `${(v * 100).toFixed(2)}%`) }, [])
  useEffect(() => { // dışarıdan gelen yer: bıçak kayarak gider
    const from = at.current, t0 = performance.now(); cancelAnimationFrame(raf.current)
    if (isCalm() || Math.abs(from - cut) < 0.01) { set(cut); return undefined }
    const f = (t) => { const p = clamp((t - t0) / 620, 0, 1); set(from + (cut - from) * (1 - (1 - p) ** 4)); if (p < 1) raf.current = requestAnimationFrame(f) }
    raf.current = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf.current)
  }, [cut, set])
  const down = (e) => {
    e.preventDefault(); const r = box.current.getBoundingClientRect(), el = e.currentTarget; el.setPointerCapture(e.pointerId); cancelAnimationFrame(raf.current)
    const move = (x) => set(clamp((x.clientX - r.left) / r.width, 0, 1)), up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); const v = at.current; onCut(v < 0.04 ? 0 : v > 0.96 ? 1 : v) }
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up)
  }
  const key = (e) => { const d = { ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); onCut(clamp(cut + d, 0, 1)) } }
  return (
    <div ref={box} className="sgi-glass" data-client={client} data-edit={edit || undefined} style={{ "--cut": `${at.current * 100}%` }}>
      <Mail {...{ client, me, variant, photo, onPart }} />
      <div className="sgi-night" aria-hidden="true"><Mail {...{ client, me, variant, photo, onPart }} dark /></div>
      {picked && <style>{`.sgi-glass [data-part="${CSS.escape(picked)}"]{outline:2px solid var(--ty-light);outline-offset:3px;border-radius:3px}`}</style>}
      <div className="sgi-blade" role="slider" tabIndex={0} aria-label="Gündüz ve gece" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(cut * 100)} data-tip="Geceyi çek" onPointerDown={down} onKeyDown={key}><i /></div>
    </div>
  )
}
