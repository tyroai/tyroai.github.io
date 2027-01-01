// Sor'un çizimleri: cevap önce görünür. Malzeme levhanınki: lamba, çukur, kül.
import { useId } from "react"
import { money, num, pct } from "@tyro/ui"
import { shapeOf } from "@/state/index.js"
import { Lamp } from "./Lampet.jsx"
import { X, Y } from "./pins.js"

/** Lamba sırası: sorulan yanık, komşuları sönük. list: bayiler, by: boyun ölçüsü */
export function LampRow({ list, pick, by = (d) => d.live, format = num }) {
  const top = Math.max(1, ...list.map(by))
  return <div className="ag-row">{list.map((d) => <span key={d.id} data-on={d.id === pick || undefined}><b className="ty-tab">{format(by(d))}</b><Lamp h={(by(d) / top) ** 0.8} growth={d.growth} size={64} /><small>{d.name}</small></span>)}</div>
}
/** Çukurlar: boş iller kendi biçiminde, aynı ölçekte oyulmuş; aday ışık noktası */
export function PitRow({ list, pick, dot }) {
  const id = useId().replace(/[^a-z0-9]/gi, ""), boxes = list.map((p) => { const [a, b, c, d] = shapeOf.get(p.plate).box; return [X(a), Y(b), X(c), Y(d)] }), size = Math.max(...boxes.map((b) => Math.max(b[2] - b[0], b[3] - b[1]))), k = 96 / size
  return (
    <div className="ag-row ag-pit">
      {list.map((p, i) => {
        const [x0, y0, x1, y1] = boxes[i], w = (x1 - x0) * k, h = (y1 - y0) * k, at = (lon, lat) => `${((X(lon) - x0) * k + 6).toFixed(1)} ${((y1 - Y(lat)) * k + 6).toFixed(1)}`, on = p.plate === pick, d = shapeOf.get(p.plate).polys.map(([ring]) => `M${ring.map(([a, b]) => at(a, b)).join("L")}Z`).join(""), c = on && dot ? at(dot.lon, dot.lat).split(" ") : null
        return (
          <span key={p.plate} data-on={on || undefined}>
            <svg width={w + 12} height={h + 12} aria-hidden="true">
              <defs><filter id={`${id}${i}`} x="-20%" y="-20%" width="140%" height="140%"><feOffset dx="2" dy={2 + p.hollow * 5} /><feGaussianBlur stdDeviation={1.5 + p.hollow * 2} result="b" /><feComposite in="SourceAlpha" in2="b" operator="out" result="in" /><feFlood floodColor="#0c0814" floodOpacity=".72" /><feComposite in2="in" operator="in" /><feMerge><feMergeNode in="SourceGraphic" /><feMergeNode /></feMerge></filter></defs>
              <path d={d} className="ag-pit-il" filter={`url(#${id}${i})`} />
              {c && <><circle cx={c[0]} cy={c[1]} r="9" className="ag-pit-halo" /><circle cx={c[0]} cy={c[1]} r="3.500" className="ag-pit-dot" /></>}
            </svg>
            <b className="ty-tab">{num(p.gap)}</b><small>{p.name}</small>
          </span>)
      })}
    </div>
  )
}
/** Külün takvimi: önümüzdeki 30 gün, her çubuk o gün kaçması beklenen tutar */
export function AshDays({ days, label }) {
  const top = Math.max(1, ...days.map((d) => d.risk)), worst = days.reduce((a, b) => (b.risk > a.risk ? b : a), days[0])
  return <div className="ag-ash" role="img" aria-label={label}>{days.map((d) => <i key={d.d} data-on={d === worst || undefined} style={{ height: `${6 + 90 * (d.risk / top)}%` }} data-tip={`${d.date.getDate()}. gün ${money(d.risk)}`} />)}</div>
}
/** Hakedişin yapısı: kazanılan paylar ışık, kesintiler kül; uzunluk tutar */
export function PayBar({ t }) {
  const plus = [["İlk satış", t.first], ["Yenileme", t.renew], ["Prim", t.bonus]], cut = (t.brand ?? 0) + (t.claw ?? 0), all = Math.max(1, t.first + t.renew + t.bonus)
  return <div className="ag-pay"><div>{plus.filter(([, v]) => v > 0).map(([k, v], i) => <i key={k} data-k={i} style={{ flexGrow: v }}><small>{k}</small><b className="ty-tab">{pct(v / all)}</b></i>)}</div>{cut > 0 && <div><i data-k="cut" style={{ width: `${Math.max(4, (100 * cut) / all)}%` }} /><small>Kesinti {money(cut)}</small></div>}</div>
}
