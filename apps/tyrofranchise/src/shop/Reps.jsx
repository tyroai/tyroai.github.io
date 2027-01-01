// Saha ekibi: yüzü tutup dükkâna bırak, ziyaret planlanır. Dokununca yalnız onun bayileri aydınlık kalır.
import { useRef } from "react"
import { Face, hideTip } from "@tyro/ui"
import { person } from "@tyro/world"
import { dealers, useSel } from "@/state/index.js"
import { carry } from "./carry.js"

export function Reps({ on, onPick, onVisit, carry: can = true }) {
  const all = useSel(dealers), over = useRef(null)
  const reps = [...new Set(all.map((d) => d.rep))].map((id) => ({ ...person(id), n: all.filter((d) => d.rep === id).length })).sort((a, b) => b.n - a.n)
  const lamp = (id) => { if (over.current === id) return; document.querySelector(".by-shop[data-over]")?.removeAttribute("data-over"); over.current = id; if (id) document.querySelector(`.by-shop[data-id="${id}"]`)?.setAttribute("data-over", "") }
  const under = (x, y) => document.elementFromPoint(x, y)?.closest?.(".by-shop")?.dataset.id ?? null
  const down = (e, p) => {
    const el = e.currentTarget.querySelector(".ty-face")
    carry(e, {
      ghost: () => { const g = document.createElement("div"); g.append(el.cloneNode(true)); return g }, at: [-19, -19], start: hideTip,
      move: (x, y) => lamp(under(x, y)), drop: (x, y) => { const id = under(x, y); if (!id) return false; onVisit(id, p); return true }, end: () => lamp(null), tap: () => onPick(p.id),
    })
  }
  return (
    <div className="by-reps" role="group" aria-label="Saha ekibi" data-light="saha-ekibi">
      {reps.map((p) => <button key={p.id} type="button" aria-pressed={on === p.id} aria-label={`${p.name}, ${p.n} bayi`} data-tip={can ? `${p.name}: dükkâna sürükle, ziyaret planla` : p.name} onPointerDown={(e) => (can ? down(e, p) : null)} onClick={(e) => (!can || e.detail === 0) && onPick(p.id)}><Face name={p.name} photo={p.photo} size={26} tip={false} /></button>)}
    </div>
  )
}
