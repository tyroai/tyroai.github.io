// Başvuru hattı: beş adımlı şantiye sokağı. Yer = bekleyiş (süresi dolan kapıya dayanır), yapı = adım. Tut, haritaya ya da sonraki adıma bırak.
import { memo } from "react"
import { useSize } from "@tyro/ui"
import { DOCS, STAGES } from "@/state/index.js"
import { fitTip } from "./fitness.js"
import { siteOf } from "./house.js"
import { useNarrow } from "./narrow.js"
import { Site } from "./Site.jsx"

export const Docs = ({ docs }) => <span className="by-docs">{DOCS.map(([k]) => <i key={k} data-ok={docs[k] || undefined} />)}</span>
const Plot = memo(function Plot({ c, x, s, f, dim, on, onGrab, onOpen, tab }) {
  const h = siteOf(c), score = f.score
  return (
    <button type="button" className="by-cand" data-light={`aday-${c.id}`} data-cand={c.id} data-dim={dim || undefined} data-on={on || undefined} data-late={c.late || undefined} tabIndex={tab ? 0 : -1} style={{ left: x, width: h.w * s }} aria-label={`${c.name}, ${c.city}, ${c.stageName}, uyum ${score}`}
      data-tip={fitTip(c, f)} onPointerDown={(e) => onGrab(e, c)} onClick={(e) => e.detail === 0 && onOpen(c.id)}>
      <span className="by-lift" style={{ width: (h.w + 19) * s, left: -7 * s, bottom: -12 * s }}><Site house={h} /></span>
      {c.late && <em style={{ bottom: [32, 32, 48, h.h + 4, h.h + 4][c.stage] * s + 14 }}>{c.wait} gün</em>}
      <i className="by-tag"><b data-v={score >= 70 ? "hi" : score === 0 ? "no" : undefined}>{score}</b><Docs docs={c.docs} /></i>
    </button>
  )
})

const needOf = (list, s) => list.map((c) => siteOf(c).w * s + 9)
/** Adımın içinde yer: beklenen süreye oranı; üst üste binenler yan yana açılır */
function place(list, W, s, first, end) {
  const need = needOf(list, s), total = need.reduce((a, b) => a + b, 0), room = Math.max(0, W - end - first)
  const k = Math.min(1, room / Math.max(1, total)), xs = list.map((c, i) => first + (room - need[i]) * Math.min(1, c.wait / STAGES[c.stage].days))
  for (let i = 1; i < xs.length; i++) xs[i] = Math.max(xs[i], xs[i - 1] + need[i - 1] * k)
  const over = xs.length ? xs[xs.length - 1] + need[need.length - 1] - (W - end) : 0
  if (over > 0) for (let i = xs.length - 1, lim = W - end; i >= 0; i--) { xs[i] = Math.min(xs[i], lim - need[i] * k); lim = xs[i] }
  return xs
}

export function Queue({ list, scores, active, onGrab, onOpen, best }) {
  const [ref, { w }] = useSize(), phone = useNarrow(), s = phone ? 1.3 : w > 1300 ? 1.36 : w > 900 ? 1.16 : 0.92
  const cols = STAGES.map((st, i) => ({ ...st, i, list: list.filter((c) => c.stage === i).sort((a, b) => a.wait / STAGES[i].days - b.wait / STAGES[i].days) }))
  const add = (xs) => xs.reduce((a, b) => a + b, 0), edge = cols.map(({ i }) => [(phone ? (w > 700 ? 30 : 16) : i ? 12 : 30) + (i ? 0 : 36), i === 4 && !phone ? 26 : 6]), rim = edge.map(add), lots = cols.map((c) => add(needOf(c.list, s)))
  const k = Math.min(1, (w - add(rim)) / add(lots)), W = cols.map((_, i) => (phone ? w : rim[i] + (k < 1 ? lots[i] * k : lots[i] + (w - add(rim) - add(lots)) / 5))) // yer darsa kenarlar durur, bütün yapılar aynı oranda sıkışır
  const keys = (e) => { const all = [...ref.current.querySelectorAll(".by-cand")], i = all.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { e.preventDefault(); all[(i + d + all.length) % all.length].focus() } }
  const first = cols.flatMap((c) => c.list)[0]?.id
  return (
    <div ref={ref} className="by-queue" data-tight={(!phone && k < 0.72) || undefined} role="group" aria-label="Başvuru hattı" data-light="aday-hat" onKeyDown={keys}>
      {w > 0 && cols.map((col) => { const xs = place(col.list, W[col.i], s, ...edge[col.i]); return (
        <section key={col.id} className="by-step" data-step={col.i} style={{ width: phone ? undefined : W[col.i] }}>
          <h3 data-tip={`Hedef ${col.days} gün`}>{col.label}</h3>{!col.i && <i className="by-key" aria-hidden="true">uyum</i>}
          {col.list.map((c, k) => <Plot key={c.id} c={c} x={xs[k]} s={s} f={scores?.get(c.id) ?? c.fit} dim={best && !best.has(c.id)} on={active === c.id} onGrab={onGrab} onOpen={onOpen} tab={active ? active === c.id : c.id === first} />)}
        </section>) })}
    </div>
  )
}
