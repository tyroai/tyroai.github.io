// Altı sahne: tek küre sahneden sahneye yürür, her sahnede tek görsel ve tek satır.
import { useLayoutEffect, useMemo, useRef } from "react"
import { Face, money, month, useReveal, useSize, useTheme } from "@tyro/ui"
import { MEMBER, MONTHS, NOW, PROJECT, when, yarn } from "../state/index.js"
import { burst, fanLayout, moneyLayout, paintFan, paintMoney, paintRopes, ropeLayout } from "./Deck.paint.js"
import { clothLayout, paintCloth } from "./Deck.cloth.js"
import { Decisions, decideOrb } from "./Deck.decide.jsx"
import { flow, layout } from "./Milestones.flow.js"
import { palette, prepare } from "./Milestones.paint.js"
import { River } from "./Milestones.river.jsx"

const pc = (v) => `%${Math.round(v * 100)}`
/** Tuval + açılış. still: yazdırma, doğrudan son hâli */
function Paint({ draw, D, still, w, h }) {
  const cv = useRef(null), [theme] = useTheme(), q = useReveal(1500, w > 0 ? 1 : 0), P = useRef({})
  useLayoutEffect(() => {
    if (!w || !h) return
    if (P.current.theme !== theme) P.current = { theme, v: palette(cv.current.parentElement) }
    draw(prepare(cv.current, w, h, false, still ? 2 : undefined), w, h, P.current.v, still ? 1 : q, D)
  }, [draw, D, still, w, h, theme, still ? 1 : q]) // eslint-disable-line
  return <canvas ref={cv} aria-hidden="true" />
}
const Months = ({ x, y, from = 1, w }) => MONTHS.map((m) => { const px = x(m.w * from), skip = (x(from) - x(0)) * 4.3 < 32 && m.date.getMonth() % 2; return !skip && px > 20 && px < w - 14 ? <span key={m.w} className="pz-month" data-year={m.date.getMonth() === 0 || undefined} style={{ left: px, top: y }}>{m.date.getMonth() === 0 ? m.date.getFullYear() : month(m.date)}</span> : null })

const riverPad = (w) => (w < 620 ? { a: 0, b: 0, t: 210, b2: 196 } : { a: 0, b: 0, t: 236, b2: 128 }), spanOf = (w) => (w < 620 ? [-3, 13] : [-7, 25])
/** En çok kayan taş: sahnenin konusu. Kayan yoksa null */
const slipped = (D) => { const t = D.stones().filter((x) => !x.done).sort((a, b) => b.slips - a.slips || b.slipDays - a.slipDays)[0]; return t?.slips ? t : null }
export const SCENES = [
  { id: "durum", name: "Durum", line: (D) => { const t = D.totals(); return t.late ? [`${t.active + t.waiting} projeden`, `${t.late} tanesi`, "geç kalabilir"] : [`${t.active + t.waiting} proje`, "", "sözünde duruyor"] }, orb: (w, h, D) => ({ ...fanLayout(w, h, D).orb, s: w < 620 ? 44 : 92 }),
    Draw: ({ D, w, h, still }) => { const L = fanLayout(w, h, D); return <><Paint draw={paintFan} {...{ D, w, h, still }} /><Months x={(v) => L.x(v)} from={7} y={h - (L.tight ? 150 : 112)} w={w} />{L.list.map((p, i) => <span key={p.id} className="pz-end" data-tight={L.tight || undefined} style={{ left: L.tight ? undefined : Math.max(L.x(p.finish.all.at(-1)), L.x(p.end)) + 14, right: L.tight ? 12 : undefined, top: L.y(i) }} data-tip={`Söz ${when(p.end)}, olası ${when(p.finish.p50)} – ${when(p.finish.p80)}`}><b>{p.name}</b>{p.finish.late > 0.3 && <em data-tone={p.finish.late > 0.5 ? "bad" : "warn"}>{pc(p.finish.late)}</em>}</span>)}</> } },
  { id: "tezgah", name: "Tezgâh", line: (D) => { const t = D.totals(); return [`${t.people} kişi, 12 hafta,`, pc(t.occupancy), "dolu"] }, orb: (w, h, D) => ({ ...clothLayout(w, h, D).orb, s: w < 620 ? 30 : 46 }),
    Draw: ({ D, w, h, still }) => { const L = clothLayout(w, h, D); return <><Paint draw={paintCloth} {...{ D, w, h, still }} />{MONTHS.filter((m) => m.w > 0.6 && m.w < 12).map((m) => <span key={m.w} className="pz-down" style={{ right: w - L.x0 + (L.tight ? 10 : 22), top: L.y(m.w) }}>{month(m.date)}</span>)}{!still && L.cols.map((c) => <span key={c.p.id} className="pz-col" style={{ left: c.x, width: c.w, top: L.top, height: L.bot - L.top }} data-tip={`${c.p.name}, ${pc(c.p.occupancy)} dolu`} />)}</> } },
  { id: "kabarmalar", name: "Kabarmalar", line: (D) => { const b = [...D.bulges()].sort((a, z) => z.peak - a.peak)[0]; return b ? [`${D.totals().squeezed} kişi sıkışıyor, en çok ${MEMBER.get(b.p).first}:`, pc(b.peak), ""] : ["Kimse", "", "sıkışmıyor"] }, orb: (w, h, D) => ({ ...ropeLayout(w, h, D).orb, s: w < 620 ? 34 : 48 }),
    Draw: ({ D, w, h, still }) => { const L = ropeLayout(w, h, D), tight = w < 620; return <><Paint draw={paintRopes} {...{ D, w, h, still }} /><Months x={L.x} y={h - (tight ? 156 : 116)} w={w} />{L.ids.map((id, i) => { const m = MEMBER.get(id), b = D.bulgesOf(id).filter((z) => z.w1 >= 0); return <div key={id}><span className="pz-who" style={{ left: tight ? 12 : 44, top: L.y(i) }}><Face name={m.name} photo={m.photo} size={Math.min(tight ? 30 : 46, L.row - 26)} /><b>{m.first}</b></span>{b.map((z) => <span key={z.id} className="pz-peak" style={{ left: (L.x(z.w0) + L.x(z.w1 + 1)) / 2, top: L.y(i) - L.half * z.peak - 6 }} data-tip={`${when(z.w0 * 7)}, ${z.weeks} hafta`}><b>{pc(z.peak)}</b><em>{z.segs.map((s) => <i key={s.id} style={{ background: yarn(s.pr) }} data-tip={PROJECT.get(s.pr).name} />)}</em></span>)}</div> })}</> } },
  { id: "taslar", name: "Taşlar", line: (D) => { const t = slipped(D); return t ? [`${t.name} ${t.slips} kez kaydı,`, `${t.slipDays} gün`, "geride"] : ["Hiçbir taş", "", "kaymadı"] }, orb: (w, h, D) => { const V = layout(flow(D), { L: w, C: h, span: spanOf(w), pad: riverPad(w) }); return { x: V.x(NOW), y: V.mid(NOW), s: 42 } },
    Draw: ({ D, w, still }) => { const [span, pad] = useMemo(() => [spanOf(w), riverPad(w)], [w]); return <River D={D} span={span} pad={pad} labels={w < 620 ? 2 : 5} star={slipped(D)?.id} quiet bare still={still} /> } },
  { id: "butce", name: "Bütçe", line: (D) => { const t = D.totals(), d = t.cap - t.eac; return ["Harcama tavanın", money(Math.abs(d)), d >= 0 ? "altında bitiyor" : "üstünde bitiyor"] }, orb: (w, h, D) => ({ ...moneyLayout(w, h, D).orb, s: 44 }),
    Draw: ({ D, w, h, still }) => { const L = moneyLayout(w, h, D), end = L.x(39), over = L.stack.filter((s) => burst(s.p)).reverse(), side = { left: L.tight ? 16 : end + 24 }; return <><Paint draw={paintMoney} {...{ D, w, h, still }} /><Months x={L.x} y={L.y(0) + 12} w={end + 20} /><span className="pz-cash" style={{ ...side, top: L.y(L.t.cap), translate: L.tight ? "0 -110%" : "0 -90%" }}><b>{money(L.t.cap)}</b>tavan</span><span className="pz-cash" style={{ ...side, top: L.y(L.t.eac), translate: "0 6px" }}><b>{money(L.t.eac)}</b>beklenen</span><span className="pz-cash" data-now="" style={{ left: L.orb.x - 34, top: L.orb.y - 26 }}><b>{money(L.t.spent)}</b>harcandı</span>{over.slice(0, 1).map((s) => { const y = L.y((s.base.at(-1) + s.top.at(-1)) / 2); return <span key={s.p.id} className="pz-cash" data-tone="bad" style={{ ...side, top: y, translate: `0 max(var(--drop, ${L.tight ? 40 : 34}px), calc(${Math.round(L.y(L.t.eac) - y)}px + var(--cash, 3.375rem)))` }}><b>+{money(s.p.budget.over)}</b>{s.p.name}</span> })}</> } },
  { id: "kararlar", name: "Kararlar", line: (D, n) => (n ? ["", `${n} karar`, "bekliyor"] : ["Bekleyen", "", "karar yok"]), orb: (w, h) => decideOrb(w, h), Draw: Decisions },
]
/** Sahnenin kabı: ölçer, çizer, satırı yazar. onOrb: kürenin yeri (Sunum tek küreyi oraya yürütür) */
export function Scene({ i, D, still, waiting, onOrb, children }) {
  const [ref, { w, h }] = useSize(), s = SCENES[i], [a, b, c] = s.line(D, waiting)
  const o = w ? s.orb(w, h, D) : null
  useLayoutEffect(() => { if (o) onOrb?.(o) }, [o?.x, o?.y, o?.s]) // eslint-disable-line
  return (
    <div ref={ref} className="pz-scene" data-scene={s.id}>
      {w > 0 && <s.Draw D={D} w={w} h={h} still={still} />}
      <h2 className="pz-line">{a} {b && <strong>{b}</strong>} {c}</h2>
      {typeof children === "function" ? o && children(o) : children}
    </div>
  )
}
