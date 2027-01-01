// Paketler: altı kristal (en = abone, boy = fiyat, alan = ciro) ve altında kim ne satıyor. Adres: #/paketler/kasa
import { useCallback, useMemo, useState } from "react"
import Undo02Icon from "@hugeicons/core-free-icons/Undo02Icon"
import { Button, Delta, hideTip, money, Num, toast, usePhone, useSize } from "@tyro/ui"
import { act, bestPrice, dealer, openDealer, packageMatrix, packages, priceImpact, setPrice, useSel, view } from "@/state/index.js"
import { Crystal, CrystalDefs, DX, DY } from "@/shop/Crystal.jsx"
import { Punch } from "@/shop/Punch.jsx"
import { PackageLens } from "@/shop/PackageLens.jsx"
import { ShopDefs } from "@/shop/Shop.jsx"
import "./Packages.css"

/** Kristallerin yeri: telefonda üçerli iki sıra, ölçek ikisinde aynı */
function seat(list, w, h, phone) {
  // Alçaktan yükseğe: kahraman rakam alçakların üstündeki boş göğe oturur
  const row = [...list].sort((a, b) => a.list - b.list), lines = phone ? [row.slice(0, 3), row.slice(3)] : [row], gap = phone ? 14 : Math.min(54, w * 0.032), pad = phone ? 14 : 34
  // Sıraların payı, o sıranın en yüksek paketi kadar; fiyat ölçeği her sırada aynı
  const tall = lines.map((l) => Math.max(...l.map((p) => p.list))), head = phone ? 1.14 : 1.24, free = h - lines.length * (phone ? 84 : 104), ky = free / (tall.reduce((a, b) => a + b, 0) * head)
  const kx = Math.min(...lines.map((l) => (w - pad * 2 - DX * l.length - gap * (l.length - 1)) / l.reduce((s, p) => s + p.live, 0))), out = new Map(), grounds = []
  let y = 0
  lines.forEach((l, r) => { y += tall[r] * head * ky + (phone ? 40 : 60); grounds.push(y); const used = l.reduce((s, p) => s + p.live * kx + DX, 0), air = Math.min(r || phone ? 44 : 90, (w - pad * 2 - used) / Math.max(1, l.length - 1)); let x = pad; l.forEach((p) => { out.set(p.id, { x, y }); x += p.live * kx + DX + air }); y += 44 })
  return { kx, ky, at: out, grounds }
}

export function Packages({ parts, query, go }) {
  const list = useSel(packages), matrix = useSel(packageMatrix), phone = usePhone(), [box, { w, h }] = useSize(), [draft, setDraft] = useState(null), [hot, setHot] = useState(null)
  const active = list.find((p) => p.id === parts[1]) ?? null, guest = useSel(dealer, query.bayi ?? null), own = view.use((v) => v.dealer), lens = (active || guest) && !phone && innerWidth > 1080
  const plan = useMemo(() => (w && h ? seat(list, w, h, phone) : null), [list, w, h, phone])
  const nows = list.map((p) => priceImpact(p.id, draft?.id === p.id && draft.price ? draft.price : p.price)), total = nows.reduce((s, x) => s + x.next, 0), base = list.reduce((s, p) => s + p.arr, 0)
  const bests = useMemo(() => list.map((p) => bestPrice(p.id)), [list]), share = useMemo(() => list.map((p) => p.share), [list]), cuts = useMemo(() => list.map((_, i) => matrix.map((r) => r.cells[i])), [list, matrix])
  const tries = list.filter((p) => p.trial && p.price !== p.list), gain = bests.reduce((s, b) => s + b.delta, 0)
  const onPrice = useCallback((id, price) => setDraft(price == null ? null : { id, price }), [])
  const onCommit = useCallback((id, price) => { const p = packages().find((x) => x.id === id), back = price == null || price === p.list; setDraft(null); if ((price ?? p.list) === p.price) return; const undo = setPrice(id, back ? null : price), x = priceImpact(id, price ?? p.list); toast(back ? `${p.name} listede` : `${p.name} ₺${price}: yılda ${x.delta < 0 ? "−" : "+"}${money(Math.abs(x.delta))}`, { undo }) }, [])
  const onOpen = useCallback((id) => { hideTip(); go(`paketler/${id}`, { bayi: null }) }, [go])
  const tryAll = () => toast("En iyi fiyatlar denendi", { undo: act("Fiyat", { price: Object.fromEntries(list.map((p, i) => [p.id, bests[i].to === p.list ? undefined : bests[i].to])) }) })
  const reset = () => toast("Liste fiyatlarına dönüldü", { undo: act("Fiyat", { price: Object.fromEntries(tries.map((p) => [p.id, undefined])) }) })
  const marks = (i) => { if (!hot) return null; const c = cuts[i]; let s = 0; for (let j = 0; j < hot.j; j++) s += c[j]; return [s, c[hot.j]] }
  return (
    <div className="by-packs" data-own={own || undefined} data-lens={lens || undefined}>
      <CrystalDefs /><ShopDefs />
      <div className="by-hero by-packs-hero"><Num v={total} kind="money" className="ty-big" /><span className="by-sub">{Math.abs(total - base) > 1 ? <Delta v={total / base - 1} /> : null}<span className="ty-3">yıllık ciro</span></span></div>
      {!own && <div className="by-packs-side">{tries.length > 0 ? <Button kind="soft" icon={Undo02Icon} onClick={reset}>Listeye dön</Button> : <Button kind="light" data-tip={`Yılda +${money(gain)}, abone kaybı dahil`} onClick={tryAll}>En iyi fiyatlar</Button>}</div>}
      <div ref={box} className="by-crystals" data-light="paket-raf">
        {plan?.grounds.map((y) => <span key={y} className="by-floor" style={{ top: y - DY }} />)}
        {plan && list.map((p, i) => { const s = plan.at.get(p.id); return <Crystal key={p.id} p={p} x={s.x} y={s.y} kx={plan.kx} ky={plan.ky} now={nows[i]} best={bests[i]} cuts={cuts[i]} mark={marks(i)} on={active?.id === p.id} dim={!!hot} fixed={!!own} onPrice={onPrice} onCommit={onCommit} onOpen={onOpen} /> })}
      </div>
      {!own && <Punch rows={matrix} share={share} hot={hot} onHot={setHot} onOpen={openDealer} pkg={active ? active.i : null} />}
      {active && !guest && <PackageLens p={active} fixed={!!own} now={nows[active.i]} best={bests[active.i]} rows={matrix} onPrice={onPrice} onCommit={onCommit} onClose={() => go("paketler")} />}
    </div>
  )
}
