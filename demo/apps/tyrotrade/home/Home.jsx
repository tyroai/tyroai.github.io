// tyro Trade'in anasayfası: bütün ticaret (gemi, konteyner, tır, tren, hava) üç gözle. Pano (harita ve işler), Sevkiyatlar (liste), Zaman çizelgesi (satırlar ya da gemi akışı).
// Görünümler views/, harita map/, gemi merceği lens/, akış çizimi watch/ ve strip/ içinde.
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { useSearchParams } from "react-router-dom"
import "@tyro/ui/index.css"
import HelpIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import { Button, Empty, LightProvider, Orb, setLocale, Stage, Tips, toast, Toasts, useKeys, usePhone } from "@tyro/ui"
import { None, Page } from "@tyro/ui/look.jsx"
import { SiftBar } from "@tyro/ui/work.jsx"
import { useLocale } from "@/hooks/useLocale"
import { useTheme } from "@/hooks/useTheme"
import { SurfaceContext } from "@/nonagro/surface"
import { useWatch, useWatchSource, WatchProvider } from "./state/model.js"
import { useInsights } from "./state/insights.jsx"
import { decisions } from "./state/decisions.js"
import { mirror } from "./state/mirror.js"
import { useShine } from "./state/shine.js"
import { tourOf } from "./state/tour.jsx"
import { fmtDayLong } from "./state/time.js"
import { tx } from "./state/words.js"
import { takeSeat, useSeat } from "./seat.js"
import { Voyage } from "./lens/Voyage.jsx"
import { Dash } from "./views/Dash.jsx"
import { Ships } from "./views/Ships.jsx"
import { Time } from "./views/Time.jsx"
import { hitsOf, LOOKS, Modes, picksOf, sifted, useLook, useSift } from "./views/parts.jsx"
import { ExportShips } from "./views/ExportShips.jsx"
import "./home.css"
import "./views/views.css"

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
  const w = useWatch(), [params, set] = useSearchParams(), [look, setLook] = useLook(), sift = useSift(), [light] = useShine()
  const ship = w.byId[params.get("v")]
  const open = useCallback((id) => set((p) => { const n = new URLSearchParams(p); if (id) n.set("v", id); else n.delete("v"); return n }, { replace: !id }), [set])
  const close = useCallback(() => open(null), [open])
  const pool = useMemo(() => sifted(w.ships ?? [], sift, true), [w.ships, sift]), rows = useMemo(() => sifted(w.ships ?? [], sift), [w.ships, sift]), every = useMemo(() => sifted(w.ships ?? [], { ...sift, mode: null }), [w.ships, sift])
  if (w.state !== "ready") return <Stage height="100%" className="th-stage"><Quiet /></Stage>
  return (
    <>
      <Page
        className={`td-sayfa is-${look}`} name={tx("Ticaret bugün", "Trade today")} sub={fmtDayLong(w.today)} looks={LOOKS()} look={look} onLook={(id) => setLook(id)}
        acts={<><Button kind="ghost" icon={HelpIcon} tip={tx("Nasıl okunur?", "How to read it")} aria-label={tx("Nasıl okunur?", "How to read it")} onClick={() => light(tourOf(w, look))} /><ExportShips rows={rows} /></>}
        bar={<div className="td-cubuk"><SiftBar sift={sift} find={tx("Gemi, plaka, konteyner, yer ya da alıcı ara", "Search ship, plate, container, place or buyer")} hits={hitsOf(w, open, sift)} picks={picksOf(w.ships)} /><Modes ships={every} sift={sift} /></div>}
      >
        {look === "pano" ? (rows.length ? <Dash rows={rows} open={open} look={setLook} sift={sift} /> : <None onClear={sift.clear} />) : look === "gemiler" ? <Ships rows={rows} pool={pool} sift={sift} open={open} on={ship?.id} /> : <Time rows={rows} sift={sift} open={open} on={ship?.id} />}
      </Page>
      <Tyro look={look} />
      <Voyage ship={ship} onClose={close} />
    </>
  )
}

const SEEN = "tyrotrade.gordu.v1" // kitin anahtarıyla aynı: "Baştan başla" ikisini birlikte sıfırlar
const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN) ?? "[]") ?? [] } catch { return [] } }

/** TYRO küresi (üst şeritte, telefonda alt çubukta) ve T tuşu: yeni gördüklerini sahnede aydınlatır. ⌘Z son kararı geri alır. */
function Tyro({ look }) {
  const w = useWatch(), [light, on] = useShine(), seat = useSeat(), phone = usePhone()
  const steps = useInsights(look), [seen, setSeen] = useState(readSeen)
  useLayoutEffect(takeSeat, [])
  useEffect(() => { const f = (e) => e.detail.app === "trade" && setSeen(e.detail.ids); addEventListener("tyro:gordu", f); return () => removeEventListener("tyro:gordu", f) }, [])
  const fresh = steps.filter((s) => !seen.includes(s.id)), n = fresh.length
  const shine = () => {
    if (!steps.length) return light(tourOf(w, look)) // söyleyecek bir şey kalmadıysa sahneyi anlatır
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

/** Gemi yokken: hata, yetkisiz, boş ya da yükleniyor. Dönen çark yok. */
function Quiet() {
  const w = useWatch()
  // Işık yanmadan önce küre yerinde uyur: "şimdi"nin duracağı nokta
  if (w.state === "loading") return <div className="th-quiet th-unlit" aria-busy="true" style={{ "--t": (w.now - w.span.from) / (w.span.to - w.span.from) }}><Orb size={44} mood="sleep" shadow /></div>
  if (w.state === "error") return <div className="th-quiet"><Empty mood="idle" action={<Button onClick={w.retry}>{tx("Yeniden dene", "Try again")}</Button>}>{tx("Sevkiyatlar okunamadı.", "Shipments could not be read.")}</Empty></div>
  return <div className="th-quiet"><Empty>{w.state === "locked" ? tx("Seninle paylaşılan sevkiyat yok.", "No shipments are shared with you.") : tx("Bu pencerede sevkiyat yok.", "No shipments in this window.")}</Empty></div>
}
