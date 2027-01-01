// Bayiler: çarşı (bütün dükkânlar tek bakışta) ve defter. Adres: #/bayiler/b-17?sira=isik&hal=sonuyor&temsilci=k67&gorunum=defter
import { useCallback, useEffect, useMemo, useState } from "react"
import LayoutTable01Icon from "@hugeicons/core-free-icons/LayoutTable01Icon"
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon"
import { Dock, Empty, Num, Segmented, toast, usePhone, useKeys } from "@tyro/ui"
import { dealers, MOODS, openDealer, planVisit, setQuery, useSel } from "@/state/index.js"
import { Street } from "@/shop/Street.jsx"
import { Reps } from "@/shop/Reps.jsx"
import { DealerLedger } from "@/shop/DealerLedger.jsx"
import "./Dealers.css"

const ORDERS = [
  { id: "boy", label: "Büyüklük", by: (a, b) => b.live - a.live },
  { id: "isik", label: "Puan", tip: "Işığı parlak olan önde", by: (a, b) => b.score - a.score },
  { id: "ziyaret", label: "Ziyaret", tip: "Gidilmeyen önde", by: (a, b) => (b.seen ?? -1) - (a.seen ?? -1) },
  { id: "bolge", label: "Bölge", by: (a, b) => a.region.localeCompare(b.region, "tr") || b.live - a.live },
]
const HALLER = ["parlak", "dengeli", "sonuyor", "tomurcuk"]

/** Sahnenin boyu: kâğıdın üst şeridi ve dok dışında kalan yer */
function useRoom() {
  const read = () => Math.max(420, innerHeight - 8 * 2 - 54 - 26)
  const [h, set] = useState(read)
  useEffect(() => { const f = () => set(read()); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f) }, [])
  return h
}

export function Dealers({ parts, query }) {
  const all = useSel(dealers), room = useRoom(), phone = usePhone()
  const order = ORDERS.find((o) => o.id === query.sira) ?? ORDERS[0], open = parts[1], hal = HALLER.includes(query.hal) ? query.hal : null, rep = query.temsilci ?? null, ledger = query.gorunum === "defter"
  const list = useMemo(() => [...all].sort((a, b) => order.by(a, b) || b.live - a.live), [all, order])
  const breaks = useMemo(() => { if (order.id !== "bolge") return null; const m = new Map(); list.forEach((d, i) => { if (!i || list[i - 1].region !== d.region) m.set(i, d.region) }); return m }, [list, order])
  const dim = useCallback((d) => (hal != null && d.mood !== hal) || (rep != null && d.rep !== rep), [hal, rep])
  const count = useMemo(() => all.filter((d) => !rep || d.rep === rep).reduce((m, d) => ({ ...m, [d.mood]: (m[d.mood] ?? 0) + 1 }), {}), [all, rep])
  const shown = all.filter((d) => !dim(d)), wide = !phone && innerWidth > 1080
  const visit = useCallback((id, who) => {
    const d = all.find((x) => x.id === id), undo = planVisit(id, { who: who.id, kind: d.mood === "sonuyor" ? "Kurtarma" : "Olağan" })
    toast(`${who.name.split(" ")[0]}, ${d.name} yolunda`, { undo })
  }, [all])
  useKeys({ escape: () => { if (open || query.bayi || !(hal || rep) || document.querySelector(".ty-pop, .ty-ask, .ty-lit, .ty-lens")) return false; setQuery({ hal: null, temsilci: null }); return true } })
  if (!all.length) return <Empty>Henüz bayi yok</Empty>
  const hero = (
    <div className="by-hero">
      <Num v={shown.length} unit="bayi" className="ty-big" />
      <div className="by-moods" role="group" aria-label="Bayinin hâli">{HALLER.map((h) => <button key={h} type="button" aria-pressed={hal === h} disabled={!count[h] && hal !== h} data-hal={h} data-tip={HINT[h]} onClick={() => setQuery({ hal: hal === h ? null : h })}><i /><span>{MOODS[h].label}</span><b>{count[h] ?? 0}</b></button>)}</div>
    </div>
  )
  return (
    <div className="by-dealers" data-lens={(open && wide) || undefined} data-ledger={ledger || undefined}>
      {phone && !ledger && hero}
      {ledger ? <DealerLedger list={shown} hero={hero} open={open} order={order} /> : <Street list={list} order={order.id} breaks={breaks} dim={hal || rep ? dim : null} open={open} onOpen={openDealer} hero={hero} room={room - 74} lead={222} />}
      <Dock label="Çarşı">
        {!ledger && <Segmented label="Sıra" options={ORDERS.map(({ id, label, tip }) => ({ id, label, tip }))} value={order.id} onChange={(id) => setQuery({ sira: id === "boy" ? null : id })} />}
        {!ledger && <hr />}
        <Reps on={rep} onPick={(id) => setQuery({ temsilci: rep === id ? null : id })} onVisit={visit} carry={!ledger} />
        <hr />
        <Segmented label="Görünüm" options={[{ id: "raf", icon: Store01Icon, tip: "Çarşı" }, { id: "defter", icon: LayoutTable01Icon, tip: "Defter" }]} value={ledger ? "defter" : "raf"} onChange={(id) => setQuery({ gorunum: id === "defter" ? id : null })} />
      </Dock>
    </div>
  )
}
const HINT = { parlak: "Puanı 74 ve üstü", dengeli: "Puanı 48 ile 74 arası", sonuyor: "Puanı 48 altında ya da satışıyla yenilemesi düşüyor", tomurcuk: "İlk yenilemesi henüz gelmedi" }
