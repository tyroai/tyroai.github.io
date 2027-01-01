// The Watch: tyro Trade'in anasayfası. Burası yalnız iskelet; çizim watch/, mercek lens/, şerit strip/ içinde.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useSearchParams } from "react-router-dom"
import "@tyro/ui/index.css"
import HelpIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import { Button, Dock, Empty, Hero, LightProvider, Orb, Segmented, setLocale, Slider, Stage, Tips, toast, Toasts, useKeys, useLight, usePhone } from "@tyro/ui"
import { useLocale } from "@/hooks/useLocale"
import { useTheme } from "@/hooks/useTheme"
import { SurfaceContext } from "@/nonagro/surface"
import { useWatch, useWatchSource, WatchProvider } from "./state/model.js"
import { useInsights } from "./state/insights.jsx"
import { decisions } from "./state/decisions.js"
import { mirror } from "./state/mirror.js"
import { moment, view } from "./state/view.js"
import { tourOf } from "./state/tour.jsx"
import { fmtDay, fmtTime, HOUR } from "./state/time.js"
import { tx } from "./state/words.js"
import { takeSeat, useSeat } from "./seat.js"
import { Watch } from "./watch/Watch.jsx"
import { Voyage } from "./lens/Voyage.jsx"
import { Risk } from "./lens/Risk.jsx"
import { Days } from "./strip/Days.jsx"
import "./home.css"

export default function Home() {
  const { theme } = useTheme(), { locale } = useLocale()
  const lang = locale === "tr" ? "tr" : "en"
  setLocale(lang) // kitin kendi sözleri ve sayı biçimi
  useEffect(() => { document.documentElement.dataset.tyTheme = theme }, [theme])
  return (
    <div className="ty th-home" data-ty-app="trade" lang={lang}>
      <SurfaceContext.Provider value="trade">
        {/* Dil değişince sahne yeniden kurulur: çizimdeki adlar, aylar ve önbellekteki ölçüler de o dilde olsun */}
        <LightProvider key={lang}><Source /></LightProvider>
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
        <Hero sub={<span>{tx("riskte", "at risk")}</span>}>
          <span data-light="watch-hero"><Risk onOpen={open} /></span>
        </Hero>
        <Watch open={ship?.id} onOpen={open} />
        <Controls />
      </Stage>
      <Days onOpen={open} />
      <Tyro />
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

const SEEN = "tyrotrade.gordu.v1" // kitin anahtarıyla aynı: "Baştan başla" ikisini birlikte sıfırlar
const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN) ?? "[]") ?? [] } catch { return [] } }

/** TYRO küresi (üst şeritte, telefonda alt çubukta) ve T tuşu: yeni gördüklerini sahnede aydınlatır. ⌘Z son kararı geri alır. */
function Tyro() {
  const w = useWatch(), [light, on] = useShine(), seat = useSeat(), phone = usePhone()
  const steps = useInsights(), [seen, setSeen] = useState(readSeen)
  useLayoutEffect(takeSeat, [])
  useEffect(() => { const f = (e) => e.detail.app === "trade" && setSeen(e.detail.ids); addEventListener("tyro:gordu", f); return () => removeEventListener("tyro:gordu", f) }, [])
  const fresh = steps.filter((s) => !seen.includes(s.id)), n = fresh.length
  const shine = () => {
    if (!steps.length) return light(tourOf(w)) // söyleyecek bir şey kalmadıysa sahneyi anlatır
    const list = n ? fresh : steps, ids = [...new Set([...seen, ...list.map((s) => s.id)])]
    light(list); setSeen(ids)
    try { localStorage.setItem(SEEN, JSON.stringify(ids)) } catch { /* özel pencere */ }
  }
  useKeys({ t: shine }, !on)
  useKeys({ "mod+z": (e) => { const was = e.shiftKey ? decisions.redo() : decisions.undo(), what = was?.replace(/^(Undid|Geri alındı): /, ""); if (what) toast(e.shiftKey ? what : tx(`Geri alındı: ${what}`, `Undid: ${what}`)) } })
  return seat && createPortal(
    <button type="button" className="ty-tyro" data-lit={n || undefined} data-tip={n ? tx(`TYRO ${n} şey gördü`, `TYRO noticed ${n}`) : "TYRO"} data-tip-k="T" aria-label={tx(`TYRO, ${n} yeni içgörü`, `TYRO, ${n} new ${n === 1 ? "insight" : "insights"}`)} onClick={shine}>
      <Orb size={phone ? 44 : 30} />
      {n > 0 && <span className="ty-tyro-dots">{fresh.slice(0, 5).map((s, i, a) => <i key={s.id} style={{ "--a": `${-90 + (i - (a.length - 1) / 2) * 26}deg` }} />)}</span>}
    </button>, seat)
}

function Controls() {
  const w = useWatch(), v = view.use(), at = moment.use((m) => m.at), [light] = useShine()
  return (
    <Dock label={tx("Sahne", "Watch controls")}>
      <Segmented size="sm" label={tx("Pencere", "Window")} options={[6, 14].map((id) => ({ id, label: tx(`${id} hafta`, `${id} weeks`) }))} value={v.weeks} onChange={(weeks) => view.set({ weeks })} />
      <hr />
      <Segmented size="sm" label={tx("Dizilim", "Order")} options={[{ id: "vessel", label: tx("Gemi", "Vessel") }, { id: "port", label: tx("Liman", "Port") }]} value={v.group} onChange={(group) => view.set({ group })} />
      <hr />
      <Button kind="ghost" size="sm" aria-pressed={v.risk} onClick={() => view.set({ risk: !v.risk })}>{tx("Riskte", "At risk")}</Button>
      <hr />
      <span className="th-time"><Slider label={tx("Zaman", "Time")} min={w.span.from} max={w.span.to} step={HOUR * 12} value={at ?? w.now} mark={w.now} origin={w.now} format={fmtTime} onChange={(t) => moment.set({ at: Math.abs(t - w.now) < 6 * HOUR ? null : t })} /></span>
      <Button kind="ghost" size="sm" disabled={at == null} onClick={() => moment.set({ at: null })}>{at == null ? tx("Şimdi", "Now") : fmtDay(at)}</Button>
      <span className="th-help"><Button kind="ghost" size="sm" icon={HelpIcon} tip={tx("Nasıl okunur?", "How to read it")} aria-label={tx("Nasıl okunur?", "How to read it")} onClick={() => light(tourOf(w))} /></span>
    </Dock>
  )
}

/** Gemi yokken: hata, yetkisiz, boş ya da yükleniyor. Dönen çark yok. */
function Quiet() {
  const w = useWatch()
  // Işık yanmadan önce küre yerinde uyur: "şimdi"nin duracağı nokta
  if (w.state === "loading") return <div className="th-quiet th-unlit" aria-busy="true" style={{ "--t": (w.now - w.span.from) / (w.span.to - w.span.from) }}><Orb size={44} mood="sleep" shadow /></div>
  if (w.state === "error") return <div className="th-quiet"><Empty mood="idle" action={<Button onClick={w.retry}>{tx("Yeniden dene", "Try again")}</Button>}>{tx("Gemiler okunamadı.", "Ships could not be read.")}</Empty></div>
  return <div className="th-quiet"><Empty>{w.state === "locked" ? tx("Seninle paylaşılan gemi yok.", "No ships are shared with you.") : tx("Bu pencerede gemi yok.", "No ships in this window.")}</Empty></div>
}
