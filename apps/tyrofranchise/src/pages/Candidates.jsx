// Adaylar: boş iller ülkenin eksik parçası, adaylar o parçanın üstünde yükselen dükkân. Adayı tut, boşluğa bırak; uyumu büyüteçte canlı döner.
// Adres: #/adaylar/a-01?il=45
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Empty, hideTip, money, num, Num, toast, useKeys, useRoomy, Why } from "@tyro/ui"
import { candidates, fit, hollows, dealer, placeCandidate, province, setQuery, setStage, STAGES, useSel } from "@/state/index.js"
import { carry } from "@/shop/carry.js"
import { Land } from "@/shop/Land.jsx"
import { Queue } from "@/shop/Queue.jsx"
import { CandidateLens } from "@/shop/CandidateLens.jsx"
import { kmText } from "@/shop/fitness.js"
import { useNarrow } from "@/shop/narrow.js"
import { ShopDefs } from "@/shop/Shop.jsx"
import "./Candidates.css"

export function Candidates({ parts, query, go }) {
  const roomy = useRoomy(), list = useSel(candidates), empty = useSel(hollows), narrow = useNarrow(), land = useRef(null), [birth, setBirth] = useState(null), [over, setOver] = useState(null)
  const active = parts[1] && list.some((c) => c.id === parts[1]) ? parts[1] : null, il = query.il ? province(query.il) : null, there = over ?? il, guest = useSel(dealer, query.bayi ?? null)
  const onOpen = useCallback((id) => { hideTip(); go(`adaylar/${id}`, query) }, [go, query])
  const onIl = useCallback((plate) => setQuery({ il: plate && String(plate) !== query.il ? plate : null }), [query.il])
  // Seçili ile kim uyar: herkesin uyumu o il için yeniden hesaplanır (oradaki kendi yerinde kalır), ilk üç aydınlık kalır
  const scores = useMemo(() => (il ? new Map(list.map((c) => [c.id, c.plate === il.plate ? c.fit : fit(c, { plate: il.plate, lat: il.lat, lon: il.lon })])) : null), [il?.plate, list]) // eslint-disable-line
  const best = useMemo(() => scores && new Set([...scores].sort((a, b) => b[1].score - a[1].score).slice(0, 3).map(([id]) => id)), [scores])
  useKeys({ escape: () => { if (active || !il || document.querySelector(".ty-pop, .ty-ask, .ty-lit, .ty-lens")) return false; setQuery({ il: null }); return true } })
  useEffect(() => { if (!birth) return undefined; const id = setTimeout(() => setBirth(null), 2600); return () => clearTimeout(id) }, [birth])

  const onGrab = useCallback((e, c) => {
    const el = document.querySelector(`.by-cand[data-cand="${c.id}"] .by-lift`), from = e.currentTarget
    let at = null, plate = null
    const step = (x, y) => document.elementFromPoint(x, y)?.closest?.(".by-step")
    const mark = (n) => document.querySelectorAll(".by-step").forEach((s) => s.toggleAttribute("data-over", s === n && +s.dataset.step !== c.stage))
    carry(e, {
      hold: true,
      ghost: () => { const g = document.createElement("div"), k = el.cloneNode(true); k.removeAttribute("style"); k.style.width = `${el.offsetWidth}px`; g.className = "by-held"; g.append(k); return g }, at: [-el.offsetWidth / 2, -el.offsetHeight - 2],
      start: () => { hideTip(); from.setAttribute("data-held", ""); land.current.begin(c) },
      move: (x, y) => { at = land.current.move(x, y); const s = at.place ? null : step(x, y); mark(s); const p = at.place?.plate ?? null; if (p !== plate) { plate = p; setOver(p ? province(p) : null) } },
      drop: (x, y) => {
        const { place, fit: f } = land.current.move(x, y)
        if (place) { if (f.clash) { toast(`${f.clash.name} koruma alanında, ${kmText(f.clash.km)}`); return false } toast(`${c.name}, ${province(place.plate).name}: uyum ${f.score}`, { undo: placeCandidate(c.id, place) }); return true }
        const s = step(x, y), n = s && +s.dataset.step
        if (s && n !== c.stage) { toast(`${c.name}, ${STAGES[n].label.toLocaleLowerCase("tr")}`, { undo: setStage(c.id, n) }); return true }
        return false
      },
      end: () => { from.removeAttribute("data-held"); mark(null); setOver(null); land.current?.end() }, tap: () => onOpen(c.id),
    })
  }, [onOpen])

  // Hattaki aday ile haritadaki parçası aynı şey: birine gelince ikisi birden kalkar
  const near = (e) => { const id = e?.target.closest?.("[data-cand]")?.dataset.cand; for (const el of document.querySelectorAll(".by-cands [data-cand]")) el.toggleAttribute("data-near", el.dataset.cand === id) }
  const worth = empty.reduce((s, p) => s + p.worth, 0), lead = empty.slice(0, 4), tail = empty.slice(4)
  const why = there
    ? { rows: [{ label: "Ulaşılmamış işletme", text: num(there.gap) }, { label: "İşletme başına ciro", text: money(there.worth / Math.max(1, there.gap)), op: "×" }, { label: "Kazanılabilir", text: money(there.worth), total: true }], source: "Yıllık, KDV hariç" }
    : { rows: [...lead.map((p, i) => ({ label: p.name, v: p.worth, text: money(p.worth), op: i ? "+" : "" })), ...(tail.length ? [{ label: `Öteki ${tail.length} il`, v: tail.reduce((s, p) => s + p.worth, 0), text: money(tail.reduce((s, p) => s + p.worth, 0)), op: "+" }] : []), { label: "Kazanılabilir", v: worth, text: money(worth), total: true }], source: "Boş illerde ulaşılmamış işletme, yıllık ciro" }
  return (
    <div className="by-cands" data-lens={((active || guest) && roomy) || undefined} onPointerOver={near} onPointerLeave={() => near()} onFocus={near}>
      <ShopDefs />
      <div className="by-hero by-land-hero"><Why {...why} align="start"><Num v={there ? there.worth : worth} kind="money" className="ty-big" /></Why><span className="ty-3">{there ? <><b>{there.name}</b> {num(there.gap)} işletme, yıllık</> : `kazanılabilir, ${empty.length} boş ilde, yıllık`}</span></div>
      <Land ref={land} list={list} il={il?.plate ?? null} onIl={onIl} onGrab={onGrab} onOpen={onOpen} active={active} birth={birth} top={narrow ? 0 : 104} />
      {list.length ? <Queue list={list} scores={scores} best={best} active={active} onGrab={onGrab} onOpen={onOpen} /> : <Empty>Hatta aday kalmadı</Empty>}
      {active && !guest && <CandidateLens id={active} onOpen={onOpen} onClose={() => go("adaylar", { ...query, bayi: null })} onBirth={(c) => { setBirth({ key: c.id, lon: c.lon, lat: c.lat }); go("adaylar", { il: null, bayi: `b-${c.id}` }) }} />}
    </div>
  )
}
