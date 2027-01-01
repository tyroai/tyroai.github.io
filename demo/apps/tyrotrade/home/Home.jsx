// tyro Trade'in anasayfası: bütün ticaret (gemi, konteyner, tır, tren, hava) üç gözle. Pano (harita ve işler), Sevkiyatlar (liste), Zaman çizelgesi (satırlar ya da gemi akışı).
// Görünümler views/, harita map/, gemi merceği lens/, akış çizimi watch/ ve strip/ içinde.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useLocation, useNavigate, useSearchParams } from "react-router-dom"
import "@tyro/ui/index.css"
import HelpIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import { Button, Empty, LightProvider, Orb, setLocale, Stage, Tips, toast, Toasts, useKeys, usePhone } from "@tyro/ui"
import { None, Page } from "@tyro/ui/look.jsx"
import { Only, SiftBar } from "@tyro/ui/work.jsx"
import { useLocale } from "@/hooks/useLocale"
import { useTheme } from "@/hooks/useTheme"
import { SurfaceContext } from "@/nonagro/surface"
import { useWatch, useWatchSource, WatchProvider } from "./state/model.js"
import { useInsights, useTip } from "./state/insights.jsx"
import { decisions } from "./state/decisions.js"
import { mirror } from "./state/mirror.js"
import { useShine } from "./state/shine.js"
import { tourOf } from "./state/tour.jsx"
import { view } from "./state/view.js"
import { fmtDayLong } from "./state/time.js"
import { tx } from "./state/words.js"
import { laneOf } from "./lanes/lanes.js"
import { takeSeat, useSeat } from "./seat.js"
import { Voyage } from "./lens/Voyage.jsx"
import { Dash } from "./views/Dash.jsx"
import { Ships } from "./views/Ships.jsx"
import { Time } from "./views/Time.jsx"
import { Lanes } from "./views/Lanes.jsx"
import { BARE, hitsOf, LOOKS, Modes, picksOf, sifted, stageName, useLook, useSift } from "./views/parts.jsx"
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
  const w = useWatch(), [params, set] = useSearchParams(), [look, setLook] = useLook(), phone = usePhone(), sift = useSift(), [light] = useShine()
  const ship = w.byId[params.get("v")]
  // Mercek geçmişe yazılır; kapanınca açıldığı yere dönülür, geri tuşu boşa basılmaz
  const nav = useNavigate(), deep = useRef(0); deep.current = useLocation().state?.mercek ?? 0
  const open = useCallback((id) => set((p) => { const n = new URLSearchParams(p); n.set("v", id); return n }, { state: { mercek: deep.current + 1 } }), [set])
  const close = useCallback(() => (deep.current ? nav(-deep.current) : set((p) => { const n = new URLSearchParams(p); n.delete("v"); return n }, { replace: true })), [nav, set])
  // Olay yeri de geçmişe yazılır: geri tuşu dünyaya döner; karardan karara geçiş yeni adım açmaz
  const spot = params.get("olay"), event = look === "pano" ? w.byId[spot] : undefined, below = useLocation().state?.olay
  const onEvent = useCallback((id) => { const put = (n) => { id ? n.set("olay", id) : n.delete("olay"); return n }; if (!id && below) nav(-1); else set((p) => put(new URLSearchParams(p)), id ? { state: { olay: spot ? below : 1 }, replace: Boolean(spot) } : { replace: true }) }, [nav, set, spot, below])
  const pool = useMemo(() => sifted(w.ships ?? [], sift, true), [w.ships, sift]), rows = useMemo(() => sifted(w.ships ?? [], sift), [w.ships, sift]), every = useMemo(() => sifted(w.ships ?? [], { ...sift, mode: null }), [w.ships, sift])
  // Açık ticaret hattı geçmişe yazılır: geri tuşu bütün hatlara döner
  const hat = look === "hatlar" ? params.get("hat") : null, inHat = useLocation().state?.hat, onHat = useCallback((id) => { if (!id && inHat) nav(-1); else set((p) => { const n = new URLSearchParams(p); id ? n.set("hat", id) : n.delete("hat"); return n }, id ? { state: { hat: 1 } } : { replace: true }) }, [nav, set, inHat])
  const near = useMemo(() => (hat ? rows.filter((s) => laneOf(s)?.id === hat) : rows), [rows, hat])
  const steps = useInsights(look), flow = view.use((v) => v.kind === "flow"), [tip, hint] = useTip(steps, look === "zaman" && flow ? "akis" : look, near), jump = (more) => setLook("gemiler", { ...BARE, v: null, ...more })
  if (w.state !== "ready") return <Stage height="100%" className="th-stage"><Quiet /></Stage>
  return (
    <>
      <Page
        flow={look === "pano" || look === "hatlar"} hint={hint}
        className={`td-sayfa is-${look}`} name={tx("Ticaret bugün", "Trade today")} sub={fmtDayLong(w.today)} looks={LOOKS(phone)} look={look} onLook={(id) => setLook(id)}
        acts={<><Button kind="ghost" icon={HelpIcon} tip={tx("Nasıl okunur?", "How to read it")} aria-label={tx("Nasıl okunur?", "How to read it")} onClick={() => light(tourOf(w, look))} /><ExportShips rows={near} /></>}
        bar={<SiftBar sift={sift} find={tx("Gemi, yer ya da alıcı", "Ship, place or buyer")} hits={hitsOf(w, open, sift)} picks={picksOf(w.ships)} end={<Modes ships={every} sift={sift} />}>{sift.stage && look !== "gemiler" && <Only onClear={() => sift.set({ stage: null })}>{stageName(sift.stage)}</Only>}</SiftBar>}
      >
        {look === "pano" ? (rows.length ? <Dash rows={rows} open={open} go={setLook} sift={sift} tip={tip} event={event} onEvent={onEvent} lens={params.get("v")} /> : <None onClear={sift.clear} />) : look === "hatlar" ? (rows.length ? <Lanes rows={rows} hat={hat} onHat={onHat} open={open} onEvent={(id) => setLook("pano", { olay: id })} on={ship?.id} /> : <None onClear={sift.clear} />) : look === "gemiler" ? <Ships rows={rows} pool={pool} sift={sift} sort={params.get("sort")} open={open} on={ship?.id} /> : <Time rows={rows} sift={sift} open={open} on={ship?.id} />}
      </Page>
      <Tyro look={look} steps={steps} />
      <Voyage ship={ship} onClose={close} onJump={jump} />
    </>
  )
}

const SEEN = "tyrotrade.gordu.v1" // kitin anahtarıyla aynı: "Baştan başla" ikisini birlikte sıfırlar
const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN) ?? "[]") ?? [] } catch { return [] } }

/** TYRO küresi (üst şeritte, telefonda alt çubukta) ve T tuşu: yeni gördüklerini sahnede aydınlatır. ⌘Z son kararı geri alır. */
function Tyro({ look, steps }) {
  const w = useWatch(), [light, on] = useShine(), seat = useSeat(), phone = usePhone()
  const [seen, setSeen] = useState(readSeen)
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
