import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { floatApp } from "./lib/hooks.js"
import ArrowLeft02Icon from "@hugeicons/core-free-icons/ArrowLeft02Icon"
import ArrowRight02Icon from "@hugeicons/core-free-icons/ArrowRight02Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Button } from "./controls.jsx"
import { Orb } from "./Orb.jsx"
import { toast } from "./Toast.jsx"
import { clamp, tx } from "./lib/format.js"
import { keepTab } from "./lib/keys.js"

/**
 * TYRO ışık tutar: anlatmak yerine sahnenin ilgili yerini aydınlatır.
 *   const { light } = useLight()
 *   light([{ at: "nisan", text: "Nisan zirvesi iki hafta öne kaydı.", action: { label: "Planı kaydır", run, undo } }])
 * at: `data-light` adı (bir ya da dizi), DOMRect döndüren işlev ya da `lightTarget(ad, işlev)` ile tuvalde kaydedilen yer.
 * before(): adımdan önce çalışır (sayfa değiştir, mercek aç); küçük bir gecikmeyle hedef aranır.
 */
const Ctx = createContext({ light: () => {}, on: false })
export const useLight = () => useContext(Ctx)
const drawn = new Map()
/** Tuvalde ya da SVG içinde çizilen yer: get() → { left, top, width, height } (ekran koordinatı) ya da null */
export function lightTarget(name, get) { drawn.set(name, get); return () => { if (drawn.get(name) === get) drawn.delete(name) } }

function rectOf(at) {
  if (!at) return null
  if (typeof at === "function") return at()
  if (typeof at === "object" && !Array.isArray(at)) return at
  const all = [at].flat().map((n) => drawn.get(n)?.() ?? (() => {
    const els = [...document.querySelectorAll(`[data-light="${CSS.escape(n)}"]`)].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height)
    return els[0] ?? null
  })()).filter(Boolean)
  if (!all.length) return null
  const l = Math.min(...all.map((r) => r.left)), t = Math.min(...all.map((r) => r.top))
  return { left: l, top: t, width: Math.max(...all.map((r) => r.left + r.width)) - l, height: Math.max(...all.map((r) => r.top + r.height)) - t }
}

function Scene({ steps, onEnd, from }) {
  const [i, setI] = useState(0)
  const [r, setR] = useState(null)
  const [note, setNote] = useState(null)
  const box = useRef(null)
  const step = steps[i]
  const move = (d) => {
    let k = i + d
    while (k > 0 && k < steps.length && steps[k].gone?.()) k += d
    if (k >= steps.length) onEnd()
    else setI(Math.max(0, k))
  }
  useEffect(() => {
    let dead = false, tries = 0, id
    step.before?.()
    const seek = () => {
      if (dead) return
      const el = typeof step.at === "string" && !drawn.has(step.at) ? document.querySelector(`[data-light="${CSS.escape(step.at)}"]`) : null
      if (el && tries === 0) el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" })
      const next = rectOf(step.at)
      if (next || ++tries > 30) setR(next)
      if (!next && tries <= 30) id = setTimeout(seek, 50)
    }
    id = setTimeout(seek, step.before ? 120 : 0)
    const again = () => setR(rectOf(step.at))
    window.addEventListener("resize", again)
    const watch = setInterval(() => { const n = rectOf(step.at); if (n) setR((p) => (p && Math.abs(p.left - n.left) + Math.abs(p.top - n.top) + Math.abs(p.width - n.width) + Math.abs(p.height - n.height) < 1 ? p : n)) }, 200)
    return () => { dead = true; clearTimeout(id); clearInterval(watch); window.removeEventListener("resize", again) }
  }, [i]) // eslint-disable-line
  // Odak her adımda yapılacak işte: önerinin düğmesi, o yoksa sıradaki, o da yoksa kapat
  useEffect(() => { (box.current?.querySelector("[data-go]") ?? box.current?.querySelector(".ty-lit-acts button:last-of-type"))?.focus({ preventScroll: true }) }, [i])
  const vw = innerWidth, vh = innerHeight, pad = step.pad ?? 10
  const h = r ? { x: r.left - pad, y: r.top - pad, w: r.width + 2 * pad, h: r.height + 2 * pad } : null
  const round = step.round ?? Math.min(18, (h?.h ?? 36) / 2)
  useLayoutEffect(() => {
    const b = box.current
    if (!b) return
    const w = b.offsetWidth, hh = b.offsetHeight, g = 18
    if (!h) { setNote({ x: (vw - w) / 2, y: (vh - hh) / 2, side: "mid" }); return }
    const room = { bottom: vh - (h.y + h.h) - g, top: h.y - g, right: vw - (h.x + h.w) - g, left: h.x - g }
    const side = room.bottom > hh + 8 ? "bottom" : room.top > hh + 8 ? "top" : room.right > w + 8 ? "right" : room.left > w + 8 ? "left" : "in"
    const cx = clamp(h.x + h.w / 2 - w / 2, 12, vw - w - 12), cy = clamp(h.y + h.h / 2 - hh / 2, 12, vh - hh - 12)
    setNote(side === "bottom" ? { x: cx, y: h.y + h.h + g, side } : side === "top" ? { x: cx, y: h.y - hh - g, side } : side === "right" ? { x: h.x + h.w + g, y: cy, side } : side === "left" ? { x: h.x - w - g, y: cy, side } : { x: cx, y: vh - hh - 20, side })
  }, [r, i]) // eslint-disable-line
  useEffect(() => {
    const f = (e) => {
      if (e.key === "Tab") { if (!box.current?.contains(document.activeElement)) { e.preventDefault(); box.current?.querySelector("button")?.focus() } else keepTab(e, box.current); return }
      const k = { Escape: onEnd, ArrowRight: () => move(1), ArrowLeft: () => move(-1) }[e.key]
      if (k) { e.preventDefault(); e.stopPropagation(); k() }
    }
    document.addEventListener("keydown", f, true)
    return () => document.removeEventListener("keydown", f, true)
  })
  const act = () => { const a = step.action; const undo = a.run(); if (a.done !== false) toast(a.done ?? tx("Yapıldı", "Done"), { undo: a.undo ?? (typeof undo === "function" ? undo : undefined) }); if (a.end) onEnd(); else setTimeout(() => move(1), 60) }
  const orb = note && { x: note.x + 12 + 22, y: note.y + (box.current?.offsetHeight ?? 80) / 2 }
  const look = h && orb ? { x: clamp((h.x + h.w / 2 - orb.x) / 240, -1, 1), y: clamp((h.y + h.h / 2 - orb.y) / 160, -1, 1) } : undefined
  // Işık demeti: küreden hedefin iki kenarına açılır
  const beam = useMemo(() => {
    if (!h || !orb || note.side === "in") return null
    const horizontal = note.side === "left" || note.side === "right"
    const inset = 6, a = horizontal ? [note.side === "left" ? h.x : h.x + h.w, h.y + inset] : [h.x + inset, note.side === "top" ? h.y : h.y + h.h], b = horizontal ? [a[0], h.y + h.h - inset] : [h.x + h.w - inset, a[1]]
    return { d: `M${orb.x} ${orb.y}L${a.join(" ")}L${b.join(" ")}Z`, x2: (a[0] + b[0]) / 2, y2: (a[1] + b[1]) / 2 }
  }, [h?.x, h?.y, h?.w, h?.h, note?.x, note?.y]) // eslint-disable-line
  return createPortal(
    <div data-ty-app={floatApp()} className="ty-lit ty-float" role="dialog" aria-modal="true" aria-label={tx("TYRO gösteriyor", "TYRO is showing")}>
      <svg className="ty-lit-shade" onClick={onEnd} aria-hidden="true">
        <defs>
          <filter id="ty-lit-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
          <mask id="ty-lit-m"><rect width="100%" height="100%" fill="#fff" />{h && <rect className="ty-lit-hole" x={h.x} y={h.y} width={h.w} height={h.h} rx={round} fill="#000" filter="url(#ty-lit-soft)" />}</mask>
          {beam && <linearGradient id="ty-lit-b" gradientUnits="userSpaceOnUse" x1={orb.x} y1={orb.y} x2={beam.x2} y2={beam.y2}><stop offset="0" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".7" /><stop offset=".55" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".22" /><stop offset="1" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".04" /></linearGradient>}
        </defs>
        <rect className="shade" width="100%" height="100%" mask="url(#ty-lit-m)" />
      </svg>
      {beam && <svg className="ty-lit-beam" aria-hidden="true"><path d={beam.d} fill="url(#ty-lit-b)" filter="url(#ty-lit-soft)" /></svg>}
      {h && <span className="ty-lit-ring" style={{ left: h.x, top: h.y, width: h.w, height: h.h, "--round": `${round}px` }} />}
      <div ref={box} className="ty-lit-note" style={note ? { left: note.x, top: note.y } : { left: -9999, top: 0 }}>
        <Orb key={note ? "on" : "off"} className="ty-lit-orb" size={44} look={look} style={from && note ? { "--fx": `${from.x - orb.x}px`, "--fy": `${from.y - orb.y}px` } : undefined} />
        <div>
          <p aria-live="polite">{step.text}</p>
          <div className="ty-lit-acts">
            {step.action && <Button kind="light" size="sm" data-go="" onClick={act}>{step.action.label}</Button>}
            {steps.length > 1 && <Button kind="ghost" size="sm" icon={ArrowLeft02Icon} aria-label={tx("Önceki", "Previous")} disabled={i === 0} onClick={() => move(-1)} />}
            {steps.length > 1 && i < steps.length - 1 && <Button kind="ghost" size="sm" icon={ArrowRight02Icon} aria-label={tx("Sonraki", "Next")} onClick={() => move(1)} data-go={step.action ? undefined : ""} />}
            <Button kind="ghost" size="sm" icon={Cancel01Icon} aria-label={tx("Kapat", "Close")} onClick={onEnd} />
            {steps.length > 1 && <span className="ty-lit-count">{i + 1}/{steps.length}</span>}
          </div>
        </div>
      </div>
    </div>, document.body)
}

export function LightProvider({ children }) {
  const [s, set] = useState(null)
  const light = useCallback((steps, opts = {}) => {
    const list = [steps].flat().filter(Boolean)
    if (!list.length) return
    const el = [...document.querySelectorAll(".ty-tyro")].map((e) => e.getBoundingClientRect()).find((r) => r.width)
    set({ steps: list, key: Date.now(), from: el ? { x: el.left + el.width / 2, y: el.top + el.height / 2 } : null, onEnd: opts.onEnd, back: document.activeElement })
  }, [])
  // Işık kapanınca odak açan düğmeye, o artık yoksa TYRO'ya döner
  const end = useCallback(() => set((p) => {
    p?.onEnd?.()
    const back = p?.back
    if (p) requestAnimationFrame(() => {
      if (document.activeElement && document.activeElement !== document.body) return
      const el = back?.isConnected && back !== document.body ? back : document.querySelector(".ty-tyro")
      el?.focus({ preventScroll: true })
    })
    return null
  }), [])
  const v = useMemo(() => ({ light, on: !!s }), [light, s])
  return <Ctx.Provider value={v}>{children}{s && <Scene key={s.key} steps={s.steps} from={s.from} onEnd={end} />}</Ctx.Provider>
}
