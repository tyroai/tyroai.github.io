// Zaman çizelgesi: her satır bir gemi; yükleme, deniz, bekleme, boşaltma yan yana. "Akış" aynı filoyu tek denizde çizer.
import { useEffect, useMemo, useRef } from "react"
import { hideTip, Segmented, showTip, tipBox } from "@tyro/ui"
import { Card, Key, None } from "@tyro/ui/look.jsx"
import { Pills } from "@tyro/ui/work.jsx"
import { useWatch } from "../state/model.js"
import { view } from "../state/view.js"
import { DAY, fmtDay, fmtSpan, fmtTons } from "../state/time.js"
import { low, tx, word } from "../state/words.js"
import { Deck } from "../map/SeaMap.jsx"
import { cargoTone } from "../lens/Hull.jsx"
import { ShipMark, STAGES, stageOf, usd } from "./parts.jsx"
import { Flow } from "./Flow.jsx"

const NAME = () => ({ load: tx("Yükleme", "Loading"), sea: tx("Deniz yolu", "At sea"), wait: tx("Rıhtım bekleme", "Waiting for a berth"), burn: tx("Demuraj", "On demurrage"), berth: tx("Boşaltma", "Discharging") })
const GROUPS = { stage: (s) => stageOf(s)[1], port: (s) => s.to, market: (s) => s.segment }

export function Time({ rows, sift, open, on }) {
  const w = useWatch(), v = view.use(), flow = v.kind === "flow", group = GROUPS[v.by] ? v.by : "stage"
  if (flow) return <div className="td-zaman"><Tools v={v} group={group} flow />{rows.length ? <Flow rows={rows} open={open} on={on} /> : <None onClear={sift.clear} />}</div>
  const { from, to } = w.span, list = rows.filter((s) => s.t1 > from && s.t0 < to)
  return (
    <div className="td-zaman">
      <Tools v={v} group={group} />
      <Card light="cizelge" name={tx(`${list.length} seferin takvimi`, `The calendar of ${list.length} voyages`)} side={<Key items={[[tx("Yükleme", "Loading"), "kutu", "var(--td-load)"], [tx("Denizde", "At sea"), "", "var(--td-sea)"], [tx("Bekliyor", "Waiting"), "kutu", "var(--td-wait)"], [tx("Demuraj", "Demurrage"), "kutu", "var(--td-burn)"], [tx("Boşaltma", "Discharging"), "kutu", "var(--td-berth)"]]} />}>
        {list.length ? <Rows list={list} from={from} to={to} by={GROUPS[group]} stage={group === "stage"} open={open} on={on} /> : <None onClear={sift.clear} />}
        <footer className="fv-foot"><span>{tx("Çubuğa bas, gemi yanda açılsın", "Press a bar to open the ship")}</span><span>{tx("Kesik çerçeve laycan", "Dashed frame: laycan")}</span></footer>
      </Card>
    </div>
  )
}
function Tools({ v, group, flow }) {
  return (
    <div className="td-alet" data-light="alet">
      <Segmented label={tx("Çizim", "Drawing")} value={flow ? "flow" : "rows"} onChange={(kind) => view.set({ kind })} options={[{ id: "rows", label: tx("Satırlar", "Rows") }, { id: "flow", label: tx("Akış", "Flow") }]} />
      {!flow && <><Pills label={tx("Grupla", "Group by")} value={group} onPick={(by) => by && view.set({ by })} items={[{ id: "stage", label: tx("Duruma göre", "By status") }, { id: "port", label: tx("Limana göre", "By port") }, { id: "market", label: tx("Pazara göre", "By market") }]} />
        <Pills label={tx("Aralık", "Range")} value={String(v.weeks)} onPick={(k) => k && view.set({ weeks: Number(k) })} items={[{ id: "6", label: tx("6 hafta", "6 weeks") }, { id: "14", label: tx("14 hafta", "14 weeks") }]} /></>}
    </div>
  )
}

function Rows({ list, from, to, by, stage, open, on }) {
  const w = useWatch(), x = (t) => ((t - from) / (to - from)) * 100, clip = (t) => Math.min(100, Math.max(0, x(t)))
  const groups = useMemo(() => {
    const m = new Map(), name = Object.fromEntries(STAGES().map((s) => [s[0], s[1]])), order = [tx("Demurajda", "On demurrage"), ...["wait", "berth", "sea", "load", "booked", "open", "done"].map((k) => name[k])], rank = (k) => order.indexOf(k)
    for (const s of list) m.set(by(s), [...(m.get(by(s)) ?? []), s])
    return [...m].map(([k, l]) => ({ k, l: l.sort((a, b) => a.berthAt - b.berthAt), burn: l.reduce((a, s) => a + s.risk.total, 0) })).sort((a, b) => (stage ? rank(a.k) - rank(b.k) : b.burn - a.burn || b.l.length - a.l.length))
  }, [list, by, stage])
  const ticks = []; for (let t = from + ((8 - new Date(from).getUTCDay()) % 7) * DAY; t < to; t += (to - from > 60 * DAY ? 14 : 7) * DAY) ticks.push(t)
  const tell = (e, s, k, a, b, more) => showTip(e.clientX, e.currentTarget.getBoundingClientRect().top - 6, tipBox(s.label, [[NAME()[k], fmtSpan(b - a)], [`${fmtDay(a)} – ${fmtDay(b)}`, ""], ...(more ? [more] : [])]))
  // Dar ekranda çizelge yana kayar: açılışta bugün görünür
  const box = useRef(null)
  useEffect(() => { const el = box.current, tel = el?.querySelector(".td-t-tel > b"); if (el && tel && el.scrollWidth > el.clientWidth + 8) el.scrollLeft += tel.getBoundingClientRect().left - el.getBoundingClientRect().left - el.clientWidth * 0.62 }, [from, to])
  return (
    <div className="td-takvim" ref={box}><div className="td-t-ic">
      <div className="td-t-bas"><span>{tx("Gemi", "Ship")}</span><div>{ticks.filter((t) => Math.abs(x(t) - x(w.now)) > 4.5).map((t, i) => <span key={t} style={{ left: `${x(t)}%` }}>{i === 0 || new Date(t).getUTCDate() <= (to - from > 60 * DAY ? 14 : 7) ? <b>{fmtDay(t)}</b> : new Date(t).getUTCDate()}</span>)}<em style={{ left: `${x(w.now)}%` }}>{tx("Bugün", "Today")}</em></div></div>
      <div className="td-t-tel" aria-hidden="true">{ticks.map((t) => <i key={t} style={{ left: `${x(t)}%` }} />)}<b style={{ left: `${x(w.now)}%` }} /></div>
      {groups.map((g) => <section key={g.k}>
        <h4>{g.k}<small>{g.l.length}</small>{g.burn > 0 && <em>{tx(`${usd(g.burn)} riskte`, `${usd(g.burn)} at risk`)}</em>}</h4>
        {g.l.map((s) => { const due = s.clock?.due ?? Infinity, parts = [["load", s.loadEta, s.bl], ["sea", s.bl, s.notice], ["wait", s.notice, Math.min(s.berthAt, Math.max(s.notice, due))], ["burn", Math.max(s.notice, due), s.berthAt], ["berth", s.berthAt, Math.min(s.doneAt, Math.max(s.berthAt, due))], ["burn", Math.max(s.berthAt, due), s.doneAt]].filter(([, a, b]) => b > a && b > from && a < to), plan = s.stage === "open" || s.stage === "booked", sailing = s.stage === "sea", hide = clip(s.doneAt)
          return <div key={s.id} className="td-t-satir" data-on={on === s.id || undefined} data-plan={plan || undefined} data-light={`ship:${s.id}`}>
            <button type="button" className="fw-kim" onClick={() => open(s.id)}><ShipMark s={s} size={28} /><span><b>{s.label}</b><small>{s.from} → {s.to}</small></span></button>
            <div onClick={() => { hideTip(); open(s.id) }}>
              {s.laycan && <s style={{ left: `${clip(s.laycan.from)}%`, width: `${clip(s.laycan.to + DAY) - clip(s.laycan.from)}%` }} data-tip={tx(`Laycan ${fmtDay(s.laycan.from)} – ${fmtDay(s.laycan.to)}`, `Laycan ${fmtDay(s.laycan.from)} – ${fmtDay(s.laycan.to)}`)} />}
              {parts.map(([k, a, b], i) => <i key={i} data-k={k} style={{ left: `${clip(a)}%`, width: `${clip(b) - clip(a)}%` }} onPointerMove={(e) => tell(e, s, k, a, b, k === "burn" ? [tx("Yanan", "Cost"), usd(((b - a) / DAY) * s.clock.rate), "var(--ty-bad)"] : k === "sea" ? [low(word(s.cargo)), fmtTons(s.tons)] : null)} onPointerLeave={hideTip} />)}
              {sailing && <svg className="td-t-gemi" viewBox="-14 -6 28 12" width="28" height="12" style={{ left: `${x(w.now)}%` }} aria-hidden="true"><Deck tone={cargoTone(s.cargo)} /></svg>}
              {s.risk.total > 0 && hide < 92 && <em style={{ left: `${hide}%` }}>{usd(s.risk.total)}</em>}
            </div>
          </div> })}
      </section>)}
    </div></div>
  )
}
