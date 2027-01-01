// Çarşı: bütün bayiler tek bakışta, raflara dizili dükkân maketleri. Sıra değişince dükkânlar yerlerine yürür.
import { memo, useEffect, useMemo, useRef } from "react"
import { Face, hideTip, num, pct, showTip, signedPct, tipBox, usePhone, useSize } from "@tyro/ui"
import { person } from "@tyro/world"
import { houseOf, pack } from "./house.js"
import { Shop, ShopDefs } from "./Shop.jsx"

/** Raf etiketinde yazan değer: sıranın ölçüsü */
const LABEL = { boy: (d) => num(d.live), isik: (d) => num(d.score), bolge: () => null, ziyaret: (d) => (d.seen == null ? "yeni" : `${d.seen} g`) }
/** Ölçünün adı bir kez, sokağın ilk dükkânında */
const NAMED = { boy: (d) => `${num(d.live)} abonelik`, isik: (d) => `${num(d.score)} puan`, ziyaret: (d) => (d.seen == null ? "yeni" : d.seen ? `${d.seen} gün önce` : "bugün") }

const Dealer = memo(function Dealer({ d, house, x, y, s, i, tag, dim, on, onOpen, tab }) {
  const next = d.plans.find((v) => v.day >= 0), who = next && person(next.who)
  const tip = (e) => { if (document.documentElement.classList.contains("by-carrying")) return; const r = e.currentTarget.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top + 4, tipBox(`${d.name}, ${d.city}`, [["Puan", `${d.score}`], ["Abonelik", num(d.live)], ["Büyüme", signedPct(d.growth, 0)], ["Yenileme", d.breath == null ? "ilk yılı" : pct(d.breath)], ["Hedef", `${d.fresh90}/${d.target}`]])) }
  return (
    <button type="button" className="by-shop" data-id={d.id} data-light={`dukkan-${d.id}`} data-dim={dim || undefined} data-on={on || undefined} tabIndex={tab ? 0 : -1} aria-label={`${d.name}, puan ${d.score}, ${d.live} abonelik`}
      style={{ transform: `translate(${x}px, ${y}px)`, width: house.w * s, height: house.h * s, "--i": i, zIndex: 100 - i }} onClick={() => { hideTip(); onOpen(d.id) }} onPointerEnter={(e) => e.pointerType !== "touch" && tip(e)} onPointerLeave={hideTip} onFocus={(e) => e.currentTarget.matches(":focus-visible") && tip(e)} onBlur={hideTip}>
      <span className="by-lift" style={{ width: (house.w + 19) * s, left: -7 * s, bottom: -12 * s }}><Shop house={house} /></span>
      {who && <span className="by-guest" data-tip={`${who.name}, ${next.day ? `${next.day} gün sonra` : "bugün"}`}><Face name={who.name} photo={who.photo} size={18} tip={false} /></span>}
      <i className="by-tag">{tag}</i>
    </button>
  )
})

export function Street({ list, order, breaks, dim, open, onOpen, hero, room, lead = 0 }) {
  useEffect(() => hideTip, []) // sayfa değişirse ipucu ortada kalmasın
  const [ref, { w }] = useSize(), phone = usePhone(), box = useRef(null)
  const houses = useMemo(() => list.map(houseOf), [list])
  const pad = phone ? 14 : 30, plan = useMemo(() => (w ? pack(houses, { W: w - pad * 2 - (phone ? 0 : 8), H: phone ? 0 : room, first: phone ? 0 : lead, head: phone ? 0 : 124, min: phone ? 1.22 : 1.04, max: phone ? 1.22 : 2, lip: phone ? 20 : 21, air: phone ? 8 : 10, breaks }) : null), [houses, w, room, lead, phone, pad, breaks])
  // Mercek açılınca seçilen dükkân görünür kalsın
  useEffect(() => { if (open && plan) { const id = setTimeout(() => box.current?.querySelector(`[data-id="${open}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80); return () => clearTimeout(id) } return undefined }, [open, !!plan]) // eslint-disable-line
  const keys = (e) => {
    const all = [...box.current.querySelectorAll(".by-shop")], me = all.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (me < 0) return
    let to = d ? all[me + d] : null
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const a = plan.at.get(list[me].id), row = a.row + (e.key === "ArrowDown" ? 1 : -1)
      to = all.filter((_, i) => plan.at.get(list[i].id).row === row).sort((p, q) => Math.abs(plan.at.get(p.dataset.id).x - a.x) - Math.abs(plan.at.get(q.dataset.id).x - a.x))[0]
    }
    if (to) { e.preventDefault(); to.focus() }
  }
  const tag = LABEL[order] ?? LABEL.boy, signs = breaks && plan ? [...breaks].map(([i, label]) => ({ label, n: list.filter((d) => d.region === label).reduce((t, d) => t + d.live, 0), ...plan.at.get(list[i]?.id) })) : []
  return (
    <div ref={ref} className="by-street" data-light="bayi-raf" style={{ height: plan ? plan.height : undefined, "--ground": plan && !phone ? `${plan.rows[0].y + plan.rows[0].pave}px` : undefined }}>
      <ShopDefs />
      {!phone && hero}
      {plan?.rows.map((r, i) => <span key={i} className="by-ledge" style={{ top: r.y - 4, "--pave": `${r.pave + 4}px` }} />)}
      <div ref={box} role="group" aria-label="Bayiler" className="by-shops" style={{ left: pad }} onKeyDown={keys}>
        {plan && list.map((d, i) => { const at = plan.at.get(d.id); return <Dealer key={d.id} d={d} house={houses[i]} x={at.x} y={at.y - houses[i].h * plan.s} s={plan.s} i={i} tag={(i ? tag : NAMED[order] ?? tag)(d)} dim={dim?.(d)} on={open === d.id} onOpen={onOpen} tab={open ? open === d.id : i === 0} /> })}
        {signs.map((g, i) => <span key={g.label} className="by-region" style={{ transform: `translate(${g.x}px, ${g.y + plan.rows[g.row].pave}px)` }}>{g.label}<b>{num(g.n)}{i ? "" : " abonelik"}</b></span>)}
      </div>
    </div>
  )
}
