// Paketler: altı cam vitrin dolusu ışık teli (tel = aboneler, boy = fiyat, ön yüz = ciro) ve altında kim ne satıyor. Adres: #/paketler/kasa
import { useCallback, useMemo, useRef, useState } from "react"
import Undo02Icon from "@hugeicons/core-free-icons/Undo02Icon"
import { Button, Delta, Empty, hideTip, money, num, Num, toast, usePhone, useRoomy, useSize } from "@tyro/ui"
import { act, bestPrice, dealer, openDealer, packageMatrix, packages, priceImpact, setPrice, useSel, view } from "@/state/index.js"
import { Crystal } from "@/shop/Crystal.jsx"
import { Punch } from "@/shop/Punch.jsx"
import { Vitrine } from "@/shop/Vitrine.jsx"
import { PackageLens } from "@/shop/PackageLens.jsx"
import { ShopDefs } from "@/shop/Shop.jsx"
import "./Packages.css"

/** Vitrinlerin yeri: telefonda üçerli iki sıra, ölçek ikisinde aynı */
function seat(list, w, h, phone) {
  // Alçaktan yükseğe: kahraman rakam alçakların üstündeki boş göğe oturur
  const row = [...list].sort((a, b) => a.list - b.list), lines = phone ? [row.slice(0, 3), row.slice(3)] : [row], gap = phone ? 14 : Math.min(54, w * 0.032), pad = phone ? 16 : 34, deep = phone ? [15, 9] : [30, 17], DX = deep[0]
  // Sıraların payı, o sıranın en yüksek paketi kadar; fiyat ölçeği her sırada aynı
  const tall = lines.map((l) => Math.max(...l.map((p) => p.list))), head = phone ? 1.14 : 1.24, free = h - lines.length * (phone ? 84 : 104), ky = free / (tall.reduce((a, b) => a + b, 0) * head)
  const kx = Math.min(...lines.map((l) => (w - pad * 2 - DX * l.length - gap * (l.length - 1)) / l.reduce((s, p) => s + p.live, 0))), out = new Map(), grounds = []
  let y = 0
  lines.forEach((l, r) => { y += tall[r] * head * ky + (phone ? 40 : 60); grounds.push(y); const used = l.reduce((s, p) => s + p.live * kx + DX, 0), air = Math.min(r || phone ? 44 : 90, (w - pad * 2 - used) / Math.max(1, l.length - 1)); let x = pad; l.forEach((p) => { out.set(p.id, { x, y }); x += p.live * kx + DX + air }); y += 44 })
  return { kx, ky, at: out, grounds, deep, ...signs(lines, out, kx, phone) }
}
/** Adların yeri: abone sayısı adın yanında, yer daralınca hepsinde altında (telefonda yok). Komşusuna değen ad sağa kayar */
function signs(lines, at, kx, phone) {
  const wide = (p, row) => 22 + p.name.length * (phone ? 6.8 : 7.4) + (row ? 5 + num(p.live).length * 7 : 0)
  const lay = (row) => { const names = new Map(); let tight = false; for (const l of lines) { let end = phone ? 4 : 16; for (const p of l) { const n = wide(p, row), c = at.get(p.id).x + Math.max(6, p.live * kx) / 2, x = Math.max(c, end + n / 2); if (end > 16 && x > c + 1) tight = true; names.set(p.id, x); end = x + n / 2 + (phone ? 6 : 12) } } return { names, tight } }
  const row = phone ? null : lay(true)
  return row && !row.tight ? { names: row.names, count: "yan" } : { names: lay(false).names, count: phone ? null : "alt" }
}

export function Packages({ parts, query, go }) {
  const list = useSel(packages), matrix = useSel(packageMatrix), phone = usePhone(), roomy = useRoomy(), [box, { w, h }] = useSize(), [draft, setDraft] = useState(null), [hot, setHot] = useState(null), pointer = useRef(null)
  const active = list.find((p) => p.id === parts[1]) ?? null, guest = useSel(dealer, query.bayi ?? null), own = view.use((v) => v.dealer), lens = (active || guest) && roomy
  const sold = list.some((p) => p.live > 0)
  const plan = useMemo(() => (w && h && sold ? seat(list, w, h, phone) : null), [list, w, h, phone])
  const nows = list.map((p) => priceImpact(p.id, draft?.id === p.id && draft.price ? draft.price : p.price)), total = nows.reduce((s, x) => s + x.next, 0), base = list.reduce((s, p) => s + p.arr, 0)
  const bests = useMemo(() => list.map((p) => bestPrice(p.id)), [list]), share = useMemo(() => list.map((p) => p.share), [list]), cuts = useMemo(() => list.map((_, i) => matrix.map((r) => r.cells[i])), [list, matrix])
  const tries = list.filter((p) => p.trial && p.price !== p.list), gain = bests.reduce((s, b) => s + b.delta, 0)
  const onPrice = useCallback((id, price) => setDraft(price == null ? null : { id, price }), [])
  const onCommit = useCallback((id, price) => { const p = packages().find((x) => x.id === id), back = price == null || price === p.list; setDraft(null); if ((price ?? p.list) === p.price) return; const undo = setPrice(id, back ? null : price), x = priceImpact(id, price ?? p.list); toast(back ? `${p.name} listede` : `${p.name} ₺${num(price)}: yılda ${x.delta < 0 ? "−" : "+"}${money(Math.abs(x.delta))}`, { undo }) }, [])
  const onOpen = useCallback((id) => { hideTip(); go(`paketler/${id}`, { bayi: null }) }, [go])
  const tryAll = () => toast("En iyi fiyatlar denendi", { undo: act("Fiyat", { price: Object.fromEntries(list.map((p, i) => [p.id, bests[i].to === p.list ? undefined : bests[i].to])) }) })
  const reset = () => toast("Liste fiyatlarına dönüldü", { undo: act("Fiyat", { price: Object.fromEntries(tries.map((p) => [p.id, undefined])) }) })
  if (!sold) return <div className="by-packs by-packs-none"><Empty>Henüz satış yok</Empty></div>
  const onPoint = (id, part, x, y, kind) => { // imlecin altındaki tel kimin: o bayinin bütün vitrinlerdeki telleri yanar
    pointer.current = id && kind !== "touch" ? { id, x, y } : null; pointer.kick?.()
    if (!id || kind === "touch") { setHot(null); return }
    const i = list.findIndex((p) => p.id === id), c = cuts[i]; let s = part * list[i].live, j = 0; while (j < c.length && (s -= c[j]) >= 0) j++
    const n = j < c.length ? j : null; setHot((q) => (n == null ? null : q?.j === n && q.i === i ? q : { j: n, i }))
  }
  const marks = (i) => { if (!hot) return null; const c = cuts[i]; let s = 0; for (let j = 0; j < hot.j; j++) s += c[j]; return [s, c[hot.j]] }
  return (
    <div className="by-packs" data-own={own || undefined} data-lens={lens || undefined}>
      <ShopDefs />
      <div className="by-hero by-packs-hero"><Num v={total} kind="money" className="ty-big" /><span className="by-sub">{Math.abs(total - base) > 1 ? <Delta v={total / base - 1} /> : null}<span className="ty-3">yıllık ciro</span></span></div>
      {!own && <div className="by-packs-side">{tries.length > 0 ? <Button kind="soft" icon={Undo02Icon} onClick={reset}>Listeye dön</Button> : <Button kind="light" data-tip={`Yılda +${money(gain)}, abone kaybı dahil`} onClick={tryAll}>En iyi fiyatlar</Button>}</div>}
      <div ref={box} className="by-crystals" data-light="paket-raf">
        {plan?.grounds.map((y) => <span key={y} className="by-floor" style={{ top: y - plan.deep[1] * 2.2 }} />)}
        {plan && <Vitrine w={w} h={h} kx={plan.kx} deep={plan.deep} grounds={plan.grounds} mirror={phone ? 26 : 42} dim={!!hot} pointer={pointer} items={list.map((p, i) => { const s = plan.at.get(p.id), n = nows[i], trial = n.to !== p.list, w0 = p.live * plan.kx; return { id: p.id, seed: i + 1, live: p.live, breath: p.breath, x: s.x, y: s.y, w0, w: Math.max(6, w0, n.live * plan.kx), h: n.to * plan.ky, keep: n.live / p.live, trial, on: active?.id === p.id, mark: marks(i), room: !trial && !own && bests[i].delta > 20000 ? (bests[i].to - p.list) * plan.ky : 0 } })} />}
        {plan && list.map((p, i) => { const s = plan.at.get(p.id); return <Crystal key={p.id} p={p} x={s.x} y={s.y} kx={plan.kx} ky={plan.ky} deep={plan.deep} sign={plan.names.get(p.id)} count={plan.count} now={nows[i]} best={bests[i]} on={active?.id === p.id} fixed={!!own} onPrice={onPrice} onCommit={onCommit} onOpen={onOpen} onPoint={onPoint} /> })}
      </div>
      {!own && <Punch rows={matrix} share={share} hot={hot} onHot={setHot} onOpen={openDealer} pkg={active ? active.i : null} />}
      {active && !guest && <PackageLens p={active} fixed={!!own} now={nows[active.i]} best={bests[active.i]} rows={matrix} onPrice={onPrice} onCommit={onCommit} onClose={() => go("paketler")} />}
    </div>
  )
}
