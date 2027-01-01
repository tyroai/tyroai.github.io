// The Watch: tyro Trade'in anasayfası. Burası yalnız iskelet; çizim watch/, mercek lens/, şerit strip/ içinde.
import { useCallback, useEffect, useRef } from "react"
import { useSearchParams } from "react-router-dom"
import "@tyro/ui/index.css"
import HelpIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import { Button, Dock, Empty, Hero, LightProvider, Orb, Segmented, setLocale, Slider, Stage, Tips, Toasts, useKeys, useLight } from "@tyro/ui"
import { useTheme } from "@/hooks/useTheme"
import { SurfaceContext } from "@/nonagro/surface"
import { useWatch, useWatchSource, WatchProvider } from "./state/model.js"
import { useInsights } from "./state/insights.jsx"
import { decisions } from "./state/decisions.js"
import { mirror } from "./state/mirror.js"
import { moment, view } from "./state/view.js"
import { tourOf } from "./state/tour.jsx"
import { fmtDay, fmtTime, HOUR } from "./state/time.js"
import { Watch } from "./watch/Watch.jsx"
import { Voyage } from "./lens/Voyage.jsx"
import { Risk } from "./lens/Risk.jsx"
import { Days } from "./strip/Days.jsx"
import "./home.css"

setLocale("en")

export default function Home() {
  const { theme } = useTheme()
  useEffect(() => { document.documentElement.dataset.tyTheme = theme }, [theme])
  return (
    <div className="ty th-home" data-ty-app="trade">
      <SurfaceContext.Provider value="trade">
        <LightProvider><Source /></LightProvider>
      </SurfaceContext.Provider>
      <Toasts />
      <Tips />
    </div>
  )
}

function Source() {
  const w = useWatchSource()
  // Önbellek karardan önceki satırları taşıyorsa (başka sekme, yenileme) öteki sayfalar da karara uysun
  useEffect(() => { if (w.state === "ready") mirror(decisions.get()) }, [w.state])
  if (import.meta.env.DEV) window.__watch = w // denetim: konsoldan __watch.ships
  return <WatchProvider value={w}><div className="th-paper"><Scene /></div></WatchProvider>
}

function Scene() {
  const w = useWatch()
  const [params, set] = useSearchParams()
  const ship = w.byId[params.get("v")]
  const open = useCallback((id) => set((p) => { const n = new URLSearchParams(p); if (id) n.set("v", id); else n.delete("v"); return n }, { replace: !id }), [set])
  const close = useCallback(() => open(null), [open])
  if (w.state !== "ready") return <Stage height="100%" className="th-stage"><Quiet /></Stage>
  return (
    <>
      <Stage height="auto" className="th-stage" data-light="watch-stage">
        <Hero sub={<span>at risk</span>}>
          <span data-light="watch-hero"><Risk onOpen={open} /></span>
        </Hero>
        <div className="ty-hero-side th-side"><Tyro /></div>
        <Watch open={ship?.id} onOpen={open} />
        <Controls />
      </Stage>
      <Days onOpen={open} />
      <Voyage ship={ship} onClose={close} />
    </>
  )
}

/** Işığı açar; kapanınca odak açan düğmeye döner */
function useShine() {
  const { light, on } = useLight(), from = useRef(null)
  useEffect(() => {
    if (on || !from.current) return
    if (document.activeElement === document.body) from.current.focus({ preventScroll: true })
    from.current = null
  }, [on])
  return [(steps) => { light(steps); from.current = document.activeElement }, on]
}

/** TYRO küresi ve T tuşu: içgörüleri sahnede aydınlatır */
function Tyro() {
  const w = useWatch(), [light, on] = useShine()
  const steps = useInsights(), n = steps.length
  const shine = () => light(n ? steps : tourOf(w)) // söyleyecek bir şey kalmadıysa sahneyi anlatır
  useKeys({ t: shine }, !on)
  return (
    <button type="button" className="ty-tyro" data-lit={n || undefined} data-tip={n ? `TYRO noticed ${n}` : "How to read this"} data-tip-k="T" aria-label={`TYRO, ${n} ${n === 1 ? "insight" : "insights"}`} onClick={shine}>
      <Orb size={40} />
      <span className="ty-tyro-dots">{steps.slice(0, 5).map((s, i, a) => <i key={s.id} style={{ "--a": `${-90 + (i - (a.length - 1) / 2) * 26}deg` }} />)}</span>
    </button>
  )
}

function Controls() {
  const w = useWatch(), v = view.use(), at = moment.use((m) => m.at), [light] = useShine()
  return (
    <Dock label="Watch controls">
      <Segmented size="sm" label="Window" options={[{ id: 6, label: "6 weeks" }, { id: 14, label: "14 weeks" }]} value={v.weeks} onChange={(weeks) => view.set({ weeks })} />
      <hr />
      <Segmented size="sm" label="Order" options={[{ id: "vessel", label: "Vessel" }, { id: "port", label: "Port" }]} value={v.group} onChange={(group) => view.set({ group })} />
      <hr />
      <Button kind="ghost" size="sm" aria-pressed={v.risk} onClick={() => view.set({ risk: !v.risk })}>At risk</Button>
      <hr />
      <span className="th-time"><Slider label="Time" min={w.span.from} max={w.span.to} step={HOUR * 12} value={at ?? w.now} mark={w.now} origin={w.now} format={fmtTime} onChange={(t) => moment.set({ at: Math.abs(t - w.now) < 6 * HOUR ? null : t })} /></span>
      <Button kind="ghost" size="sm" disabled={at == null} onClick={() => moment.set({ at: null })}>{at == null ? "Now" : fmtDay(at)}</Button>
      <span className="th-help"><Button kind="ghost" size="sm" icon={HelpIcon} tip="How to read this" aria-label="How to read this" onClick={() => light(tourOf(w))} /></span>
    </Dock>
  )
}

/** Gemi yokken: hata, yetkisiz, boş ya da yükleniyor. Dönen çark yok. */
function Quiet() {
  const w = useWatch()
  // Işık yanmadan önce küre yerinde uyur: "şimdi"nin duracağı nokta
  if (w.state === "loading") return <div className="th-quiet th-unlit" aria-busy="true" style={{ "--t": (w.now - w.span.from) / (w.span.to - w.span.from) }}><Orb size={44} mood="sleep" shadow /></div>
  if (w.state === "error") return <div className="th-quiet"><Empty mood="idle" action={<Button onClick={w.retry}>Try again</Button>}>Ships could not be read.</Empty></div>
  return <div className="th-quiet"><Empty>{w.state === "locked" ? "No ships are shared with you." : "No ships in this window."}</Empty></div>
}
