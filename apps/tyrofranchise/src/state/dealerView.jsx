// Bayi gözü: seçici ve üstteki ince şerit. Süzgecin kendisi facts.js'teki `mine`; burada yalnız görünüm var.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { Button, Empty, Find, fold, go, Lens, num } from "@tyro/ui"
import { AGO, allDealers, dealer, lookAs, memo, nameOf, NOW, setQuery, useSel, view } from "@/state/index.js"
import { cell, facts } from "@/state/facts.js"
import { Lamp } from "@/network/Lampet.jsx"
import "@/network/eye.css"

let picking = false
const subs = new Set(), set = (v) => { picking = v; subs.forEach((f) => f()) }
/** Seçiciyi aç (kişi menüsü ve Sor buradan çağırır) */
export const pickDealer = () => set(true)
const enter = (id) => { lookAs(id); set(false); setQuery({ bayi: null, il: null, bolge: null, m: null }); if (!/^#?\/?ag/.test(window.location.hash)) go("ag") }

/** Bölge bölge bayiler, büyükten küçüğe; lamba boyu abonelik, ışığı büyüme */
const shelf = memo(() => {
  const { M } = facts(), list = allDealers().map((d) => { const n = cell(M.live, d.i, NOW), was = cell(M.live, d.i, AGO); return { ...d, n, g: was >= 8 ? n / was - 1 : null } }) // süzgeçsiz: başka bir gözden bakarken de herkes görünür
  return list.sort((a, b) => b.n - a.n)
}, ["opened", "paid", "grace", "gone"])
function List() {
  const all = useSel(shelf), [q, setQ] = useState(""), as = view.use((v) => v.dealer), top = Math.max(1, ...all.map((d) => d.n))
  const groups = useMemo(() => { const m = new Map(), ws = fold(q).split(/\s+/).filter(Boolean); for (const d of all) { const t = fold(`${d.name} ${d.city} ${d.owner} ${d.region}`); if (ws.every((w) => t.includes(w))) (m.get(d.region) ?? m.set(d.region, []).get(d.region)).push(d) } return [...m] }, [all, q])
  const keys = (e) => {
    const list = [...e.currentTarget.querySelectorAll(".ag-goz")], i = list.indexOf(document.activeElement), k = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (k) { e.preventDefault(); (list[Math.min(list.length - 1, i + k)] ?? e.currentTarget.querySelector("input"))?.focus() } else if (e.key === "Enter" && i < 0 && list[0]) { e.preventDefault(); list[0].click() }
  }
  return (
    <div className="ag-gozler" onKeyDown={keys}>
      <Find value={q} onChange={setQ} autoFocus />
      {groups.map(([region, list]) => (
        <section key={region}>
          <h3>{region}</h3>
          <div>{list.map((d) => <button key={d.id} type="button" className="ag-goz" data-on={d.id === as || undefined} onClick={() => enter(d.id)}><Lamp h={(d.n / top) ** 0.6} growth={d.g} size={46} /><span><b>{d.name}</b><small>{num(d.n)}</small></span></button>)}</div>
        </section>))}
      {!groups.length && <Empty size={52} action={<Button size="sm" onClick={() => setQ("")}>Hepsi</Button>}>Böyle bir bayi yok</Empty>}
    </div>
  )
}
export function DealerPicker() {
  const open = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => picking)
  return <Lens open={open} id="goz" title="Kimin gözüyle?" onClose={() => set(false)}>{open && <List />}</Lens>
}
export function DealerStrip() {
  const as = view.use((v) => v.dealer), d = useSel(dealer, as ?? "")
  useEffect(() => { if (as && !d) lookAs(null) }, [as, d]) // açılışı geri alınan bayinin gözünde kalma
  if (!as || !d) return null
  return (
    <div className="ag-serit" role="status">
      <Lamp h={0.7} growth={d.growth} size={26} /><b>{nameOf(as)}</b><span>gözüyle</span>
      <Button size="sm" kind="ghost" onClick={pickDealer}>Değiştir</Button><Button size="sm" kind="soft" onClick={() => lookAs(null)}>Merkeze dön</Button>
    </div>
  )
}
