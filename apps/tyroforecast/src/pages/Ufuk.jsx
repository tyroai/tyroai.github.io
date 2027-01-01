// Ufuk: ana sahne. Küre bugün, sağı ışık. Kol oynayınca eski ışık gümüşe döner; cam gelince ışık katmanlarına ayrılır.
import "../ufuk/ufuk.css"
import "./Ufuk.css"
import { useDeferredValue, useEffect, useMemo, useState } from "react"
import { Delta, Hero, Num, Stage, Why, clamp, month, pct, toast, useKeys, usePhone, useRoute } from "@tyro/ui"
import { MONTHS, N, addEvent, aheadOf, commitEvent, exam, fmt, numOf, refocus, removeEvent, seriesOf, store, touches, tryEvent, useLive, useScope, useSlim, useView, view, weeksOfMonth } from "../state/index.js"
import { Horizon } from "../ufuk/Horizon.jsx"
import { Families } from "../ufuk/Families.jsx"
import { Signed } from "../ufuk/Mini.jsx"
import { TONE, layerTotals } from "../ufuk/spectrum.js"
import { UfukDock } from "./Ufuk.Dock.jsx"
import { Scope } from "./Ufuk.Scope.jsx"
import { StonePop, stoneTip } from "./Ufuk.Stone.jsx"

export default function Ufuk() {
  const { w, plan, trial, levers, dragging } = useLive(), [raw, setSel] = useScope(), { unit, months, prism } = useView(), phone = usePhone(), slim = useSlim(), held = store.use((s) => s.locks), { query, go } = useRoute("ufuk")
  const sel = useMemo(() => raw, [raw.code, raw.family, raw.region]) // eslint-disable-line
  const [at, setAt] = useState(() => clamp(Number(query.an) || N, 90, N)), [hover, setHover] = useState(null), [focus, setFocus] = useState(null), [pick, setPick] = useState(null), [desk, setDesk] = useState(query.kol != null)
  // Adresten açılış: ?tayf=1 camı indirir, ?kol=1 kolları açar, ?an=170 küreyi geçmişe koyar
  useEffect(() => { if (query.tayf != null) view.set({ prism: query.tayf !== "0" }) }, [query.tayf])
  useEffect(() => { if (query.kol != null) setDesk(query.kol !== "0") }, [query.kol])
  useEffect(() => { if (query.an != null) setAt(clamp(Number(query.an) || N, 90, N)) }, [query.an])
  const f = fmt(unit), h = aheadOf(months), back = Math.min(at < N ? h : N, h), test = at < N ? exam(w, sel, unit, at, h) : null, glass = prism && !test
  const past = seriesOf(sel, unit), run = test?.run ?? w.run(sel, unit), moved = w !== plan, quick = w.sums(sel, unit, months), was = moved ? plan.sums(sel, unit, months).mid : quick.mid
  const events = useMemo(() => w.stones(at - h - 6, at + h).map((s) => (touches(s.ev, sel) ? s : { ...s, off: true })), [w, at, h, sel])
  const locks = useMemo(() => MONTHS.filter((m) => held[m.key]).map((m) => { const ws = weeksOfMonth(m.key), [a, p] = ws[0], [b, q] = ws[ws.length - 1]; return { key: m.key, label: `${month(m.date, true)} kilitli`, a: a + 1 - p, b: b + q } }), [held])
  const strip = (...keys) => { if (keys.some((k) => query[k] != null)) go("ufuk", Object.fromEntries(Object.entries(query).filter(([k]) => !keys.includes(k))), { replace: true }) }
  const setPrism = (on) => { view.set({ prism: on }); setFocus(null); strip("tayf") }
  const today = () => { setAt(N); strip("an"); refocus(".uf-orb") }, openDesk = (on) => { setDesk(on); if (!on) strip("kol") }
  const parts = useMemo(() => (glass ? layerTotals(w, sel, unit, months) : null), [glass, w, sel, unit, months])
  const totals = useMemo(() => parts && Object.fromEntries(parts.map((p) => [p.key, p.v])), [parts])
  const layers = useMemo(() => (glass ? { layers: w.layers(sel, unit), was: moved ? plan.layers(sel, unit) : null } : null), [glass, w, plan, moved, sel, unit])
  useKeys({
    escape: () => { if (desk) return false; if (test) today(); else if (glass) setPrism(false); else return false; return undefined },
    "mod+z": () => { const l = store.undo(); if (l) toast(`${l} geri alındı`) }, // Küre geçmişteyken Y önce bugüne döner, sonra ışığı ayırır
    y: () => { if (!test) return setPrism(!prism); setAt(N); view.set({ prism: true }); return strip("an", "tayf") },
  }, !pick)

  // ── Taşlar ──
  const move = (id, patch, done) => { if (!done) return tryEvent(id, patch); const undo = commitEvent(id, patch); if (undo) toast(patch.len ? "Süre değişti" : "Taş yerini değiştirdi", { undo }); return undefined }
  const drop = (id) => { setPick(null); const undo = removeEvent(id); if (undo) toast("Taş kaldırıldı", { undo }); refocus(".uf-stone[data-free]", '[aria-label="Kampanya koy"]') }
  const add = (week) => { const { id, undo } = addEvent({ kind: "kampanya", ...sel, week, name: sel.family ?? "Kampanya" }); toast("Kampanya kondu", { undo }); setTimeout(() => setPick({ id, el: document.querySelector(`[data-light="olay-${id}"]`) }), 60) }
  const chosen = pick && events.find((s) => s.id === pick.id), late = useDeferredValue(w), spot = focus && parts?.find((p) => p.key === focus)

  return (
    <>
      <Scope sel={sel} onSel={setSel} phone={phone} />
      <Stage height={phone ? "max(22rem, calc(100dvh - 18.75rem))" : "max(30rem, calc(100dvh - 13.5rem))"} data-light="ufuk" className="uf-stage">
        <Horizon past={past} run={run} other={moved && !test ? plan.run(sel, unit) : null} at={at} onAt={setAt} actual={test?.actual} back={phone ? back * 0.55 : back} ahead={h} hover={pick ? null : hover} onHover={setHover} format={f} goal={test ? null : w.goal(sel, unit)} events={events} locks={test ? [] : locks}
          pad={phone ? { top: 138, bottom: 58, left: 0, right: 0 } : { top: 126, bottom: desk && !test ? 214 : 122, left: 0, right: 0 }}
          stones={test ? { tip: (s) => stoneTip(s, w, sel, unit) } : { onMove: move, onDrop: drop, onAdd: add, onPick: (s, el) => { tryEvent(s.id, null); setPick((p) => (p?.id === s.id ? null : { id: s.id, el })) }, picked: pick?.id, tip: (s) => (pick || dragging ? "" : stoneTip(s, w, sel, unit)) }}
          prism={layers && { ...layers, totals, focus, onFocus: setFocus, onClose: () => setPrism(false) }} />
        <Figure {...{ w, sel, unit, months, test, spot, moved, was, quick, dragging, parts, f }} />
        <UfukDock {...{ w, sel, unit, months, levers, trial, prism: glass, exam: !!test, desk, onDesk: openDesk, onPrism: setPrism, onAdd: add, onToday: today, phone }} />
      </Stage>
      <div className="uf-under"><Families w={late} unit={unit} months={months} region={sel.region} on={sel.family} onPick={(family) => setSel({ family, code: undefined })} ahead={h} slim={slim} /></div>
      {chosen && pick.el && <StonePop key={chosen.id} s={chosen} el={pick.el} w={w} sel={sel} unit={unit} onClose={() => setPick(null)} onDrop={drop} side={phone ? "top" : "bottom"} />}
    </>
  )
}

/** Kahraman rakam: tahmin, fark, aralık. Geçmişte: o günkü tahmin ve isabeti. Tayfta: seçili ışının payı. Basınca "Neden?" */
function Figure({ w, sel, unit, months, test, spot, moved, was, quick, dragging, parts, f }) {
  const t = !test && !dragging ? w.total(sel, unit, months) : null, big = test?.sum.tahmin ?? quick.mid, plus = (v) => (v < 0 ? "−" : "+")
  const why = test ? [] : parts ? parts.map((p) => ({ label: p.label, v: p.v, text: f(Math.abs(p.v)), op: plus(p.v), tone: TONE[p.key] ?? "var(--ty-ink)" })) : w.bridge(sel, unit, months).slice(0, -1).map((p, i) => ({ label: p.label, v: i ? p.v : undefined, text: f(Math.abs(p.v)), op: i ? plus(p.v) : "", tone: p.v < 0 ? "var(--ty-ink-3)" : "var(--ty-light)" }))
  if (test) return (
    <Hero sub={<><span className="uf-name">tahmin</span><span className="uf-score" data-tip="O gün bilinen tek şey geçmişti"><i style={{ "--v": test.isabet }} />{pct(test.isabet, 1)} isabet</span><span className="ty-tab">gerçek {f(test.sum.gercek)}</span></>}>
      <Num className="ty-big" v={big} {...numOf(unit, big)} still />
    </Hero>
  )
  if (spot) return <Hero sub={<span className="uf-spot" style={{ "--tone": TONE[spot.key] ?? "var(--ty-ink)" }}><i />{spot.label}<b>{pct(spot.v / quick.mid, 1)}</b></span>}><span className="uf-tint" style={{ "--tone": TONE[spot.key] }}><Signed className="ty-big" v={spot.v} {...numOf(unit, spot.v)} /></span></Hero>
  return (
    <Hero sub={<><span className="uf-name">{months} ayda{!moved && " beklenen"}</span>{moved ? <><b className="uf-diff" data-down={quick.mid < was || undefined}>{quick.mid >= was ? "+" : ""}{f(quick.mid - was)}</b><span className="uf-was">planda {f(was)}</span></> : <><span data-tip="Geçen yıla göre"><Delta v={quick.yoy} /></span>{t && <span className="ty-tab" data-tip="On olasılıktan sekizi bu arada">{f(t.lo)} – {f(t.hi)}</span>}</>}</>}>
      <Why rows={[...why, { label: "Tahmin", text: f(big), total: true }]} source={`${months} ay · ${parts ? "ışığın katmanları" : "4 yıllık satıştan"}`}><Num className="ty-big" v={big} {...numOf(unit, big)} still={dragging} /></Why>
    </Hero>
  )
}
