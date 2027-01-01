// Pano: işin bütünü tek bakışta. Yükler nerede, para nerede yanıyor, bugün neye dokunmalı, önümüzdeki günlere ne düşüyor.
import { useMemo } from "react"
import { Button, hideTip, num, pct, showTip, tipBox, toast } from "@tyro/ui"
import { Card, Key } from "@tyro/ui/look.jsx"
import { Jobs, Kpi, More } from "@tyro/ui/work.jsx"
import { bestBerth, daysAhead, totals, useWatch } from "../state/model.js"
import { slipHistory } from "../state/core.js"
import { moveBerth, nameVessel } from "../state/decisions.js"
import { DAY, fmtClock, fmtDay, fmtDayLong, fmtTons } from "../state/time.js"
import { modeOf, sails } from "../state/modes.js"
import { tx, word } from "../state/words.js"
import { cargoTone } from "../lens/Hull.jsx"
import { SeaMap } from "../map/SeaMap.jsx"
import { Glyph } from "../strip/glyphs.jsx"
import { jobsOf, ShipMark, usd } from "./parts.jsx"

const sum = (l, f) => l.reduce((a, x) => a + (f(x) ?? 0), 0)
export function Dash({ rows, open, look, sift }) {
  const w = useWatch(), live = rows.filter((s) => s.stage !== "done"), m = useMemo(() => totals(live), [live]), jobs = jobsOf(w, rows, open)
  const pl = sum(live, (s) => s.pl?.est), slips = slipHistory(true), good = slips.filter((d) => d <= 1).length / (slips.length || 1), owing = live.filter((s) => s.unpaid > 0), goods = new Set(live.map((s) => s.cargo)).size
  return (
    <div className="td-pano">
      <div className="fw-kpis" data-light="rakam">
        <Kpi name={tx("Yoldaki iş", "Live shipments")} v={num(live.length)} note={tx(`${m.atSea} yolda, ${m.waiting} bekliyor`, `${m.atSea} on the way, ${m.waiting} waiting`)} onClick={() => look("gemiler")} />
        <Kpi name={tx("Riskteki para", "Money at risk")} v={usd(m.total)} note={m.perDay ? tx(`bugün ${usd(m.perDay)} yanıyor`, `${usd(m.perDay)} burning today`) : tx("bugün yanan yok", "nothing burning today")} onClick={() => look("gemiler", { stage: "risk" })} />
        <Kpi name={tx("Beklenen kâr", "Expected profit")} v={usd(pl)} note={tx(`bekleme sonrası ${usd(pl - m.total)}`, `${usd(pl - m.total)} after waiting`)} onClick={() => look("gemiler")} />
        <Kpi name={tx("Alacak", "Owed by buyers")} v={usd(m.unpaid)} note={tx(`${owing.length} sevkiyatta`, `on ${owing.length} shipments`)} onClick={() => look("gemiler")} />
        <Kpi name={tx("Taşınan yük", "Cargo on the move")} v={fmtTons(m.tons)} note={tx(`${goods} çeşit`, `${goods} kinds of cargo`)} onClick={() => look("zaman")} />
        <Kpi name={tx("Zamanında varış", "Arrivals on time")} v={pct(good)} note={tx(`son ${slips.length} sevkiyat`, `last ${slips.length} shipments`)} onClick={() => look("zaman")} />
      </div>
      <Card className="p-harita" light="harita" name={tx("Yükler nerede?", "Where is everything?")} side={<More onClick={() => look("zaman")}>{tx("Zaman çizelgesi", "Timeline")}</More>}><SeaMap ships={rows} onOpen={open} /></Card>
      <Card className="p-is" light="isler" name={tx("Bugün sana düşen", "Needs you today")} side={<span className="td-say">{num(jobs.filter((j) => !j.asked).length)}</span>}><div className="fw-govde"><Jobs list={jobs} /></div></Card>
      <Card className="p-risk" light="risk" name={tx("Bekleme kime ne kaybettiriyor?", "What is waiting costing?")} side={<Key items={[[tx("Yandı", "Burnt"), "kutu", "var(--fv-neg)"], [tx("Yanacak", "To come"), "kutu", "var(--td-burn2)"]]} />}><div className="fw-govde"><Burn list={m.ships} open={open} /></div>{m.ships.length > 0 && <BurnDays list={m.ships} />}</Card>
      <Card className="p-gun" light="gunler" name={tx("Önümüzdeki 10 gün", "Next 10 days")}><div className="fw-govde"><Agenda ships={rows} open={open} /></div></Card>
      <Card className="p-kar" light="kar" name={tx("Hangi pazar kazandırıyor?", "Which market earns?")} side={<Key items={[[tx("Kâr", "Profit"), "kutu", "var(--fv-pos)"], [tx("Beklemeye giden", "Lost to waiting"), "kutu", "var(--td-burn2)"]]} />}><div className="fw-govde"><Markets ships={live} on={sift.market} pick={(k) => look("gemiler", { market: k })} /></div></Card>
      <Card className="p-sira" light="sira" name={tx("Nerede sıra var?", "Who waits where?")}><div className="fw-govde"><Lines ships={live} open={open} /></div></Card>
      <Card className="p-yuk" light="yukler" name={tx("Taşıyıcısını arayan yükler", "Cargo looking for a carrier")}><div className="fw-govde"><Offers ships={live.filter((s) => s.stage === "open")} open={open} /></div></Card>
      <Card className="p-mal" light="mal" name={tx("Yolda ne var?", "What is on the way?")}><div className="fw-govde"><Goods ships={live} pick={(k) => look("gemiler", { cargo: k })} /></div></Card>
    </div>
  )
}
const Nothing = ({ children }) => <p className="fw-bos">{children}</p>

function Burn({ list, open }) {
  const top = Math.max(1, ...list.map((s) => s.risk.total))
  return list.length ? <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) minmax(4rem,42%) 4rem" }}>{list.map((s) => <li key={s.id}><button type="button" onClick={() => open(s.id)}><span className="td-iki"><b>{s.label}</b><small>{s.at}</small></span><span className="td-cift" data-tip={tx(`Yandı ${usd(s.risk.soFar)}, yanacak ${usd(s.risk.toCome)}`, `Burnt ${usd(s.risk.soFar)}, to come ${usd(s.risk.toCome)}`)}><i style={{ width: `${(s.risk.soFar / top) * 100}%` }} /><u style={{ width: `${(s.risk.toCome / top) * 100}%` }} /></span><em>{usd(s.risk.total)}</em></button></li>)}</ul> : <Nothing>{tx("Bekleme bedeli yok", "No waiting cost")}</Nothing>
}

/** Gün gün yanan para: koyu geçen, açık gelecek günler */
function BurnDays({ list }) {
  const w = useWatch(), from = w.today - 9 * DAY, days = Array.from({ length: 24 }, (_, i) => { const t = from + i * DAY, parts = list.map((s) => [s.label, (Math.max(0, Math.min(t + DAY, s.costEnd) - Math.max(t, s.clock.due)) / DAY) * s.clock.rate]).filter((x) => x[1] > 0); return { t, parts, v: sum(parts, (x) => x[1]) } }), top = Math.max(1, ...days.map((d) => d.v))
  return <div className="td-gunler" role="img" aria-label={tx("Gün gün bekleme bedeli", "Waiting cost day by day")}>{days.map((d, i) => <i key={d.t} data-once={d.t < w.today || undefined} data-bugun={d.t === w.today || undefined} onPointerEnter={(e) => { const r = e.currentTarget.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top - 4, tipBox(d.t === w.today ? tx("Bugün", "Today") : fmtDayLong(d.t), d.parts.length ? d.parts.map(([n, v]) => [n, usd(v), "var(--ty-bad)"]) : [[tx("Yanan yok", "Nothing burning"), ""]])) }} onPointerLeave={hideTip}><u style={{ height: `${(d.v / top) * 100}%` }} />{(d.t === w.today || (i % 7 === 2 && i < 20)) && <small>{d.t === w.today ? tx("Bugün", "Today") : fmtDay(d.t)}</small>}</i>)}</div>
}

function Agenda({ ships, open }) {
  const w = useWatch(), ids = new Set(ships.map((s) => s.id)), list = daysAhead(w, 10).filter((e) => ids.has(e.ship)), groups = []
  for (const e of list) { const g = groups[groups.length - 1]; if (g?.day === e.day) g.list.push(e); else groups.push({ day: e.day, list: [e] }) }
  const name = (d) => (d === w.today ? tx("Bugün", "Today") : d === w.today + DAY ? tx("Yarın", "Tomorrow") : fmtDayLong(d))
  return groups.length ? <div className="td-ajanda">{groups.map((g) => <section key={g.day}><h4>{name(g.day)}</h4><ul>{g.list.map((e) => <li key={e.id}><button type="button" onClick={() => open(e.ship)} data-uyari={e.warn || undefined}><Glyph kind={e.kind} mode={w.byId[e.ship].mode} /><span><b>{w.byId[e.ship].label}</b><small>{e.text}</small></span><time>{["arrive", "demurrage", "offer"].includes(e.kind) ? fmtClock(e.at) : ""}</time></button></li>)}</ul></section>)}</div> : <Nothing>{tx("On gün boş", "Nothing in ten days")}</Nothing>
}

function Markets({ ships, on, pick }) {
  const by = new Map(); for (const s of ships) if (s.pl) { const g = by.get(s.segment) ?? { k: s.segment, pl: 0, burn: 0, n: 0 }; g.pl += s.pl.est; g.burn += s.risk.total; g.n += 1; by.set(s.segment, g) }
  const list = [...by.values()].sort((a, b) => b.pl - b.burn - (a.pl - a.burn)), top = Math.max(1, ...list.map((g) => Math.max(g.pl, g.burn)))
  return list.length ? <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) minmax(4rem,42%) 4rem" }}>{list.map((g) => { const net = g.pl - g.burn; return <li key={g.k}><button type="button" aria-pressed={on === g.k} onClick={() => pick(g.k)}><span className="td-tek" data-tip={tx(`${g.n} sevkiyat`, `${g.n} ${g.n === 1 ? "shipment" : "shipments"}`)}>{g.k}</span><span className="td-cift" data-kar="" data-tip={tx(`Kâr ${usd(g.pl)}, beklemeye giden ${usd(g.burn)}`, `Profit ${usd(g.pl)}, lost to waiting ${usd(g.burn)}`)}><i style={{ width: `${(Math.max(0, net) / top) * 100}%` }} /><u style={{ width: `${(Math.min(g.burn, Math.max(g.pl, g.burn)) / top) * 100}%` }} /></span><em data-t={net < 0 ? "kotu" : undefined}>{usd(net)}</em></button></li> })}</ul> : <Nothing>{tx("Hesabı çıkan sevkiyat yok", "No shipment with a margin yet")}</Nothing>
}

function Lines({ ships, open }) {
  const w = useWatch(), ports = new Map()
  for (const s of ships) if (s.stage === "wait" || (s.stage === "sea" && s.berthAt < w.today + 12 * DAY)) ports.set(s.at, [...(ports.get(s.at) ?? []), s])
  const list = [...ports].map(([port, l]) => ({ port, l: l.sort((a, b) => a.berthAt - b.berthAt), best: l.filter(sails).map((s) => ({ s, b: bestBerth(w, s) })).filter((x) => x.b).sort((a, b) => b.b.saving - a.b.saving)[0] })).sort((a, b) => b.l.length - a.l.length || sum(b.l, (s) => s.risk.total) - sum(a.l, (s) => s.risk.total))
  const swap = ({ s, b }) => toast(tx("Rıhtım sırası değişti", "Berth line changed"), { undo: moveBerth(s.to, b.ids, s) })
  return list.length ? <div className="td-sira">{list.map((g) => <section key={g.port}><b>{g.port}</b><ol>{g.l.map((s, i) => <li key={s.id}><button type="button" onClick={() => open(s.id)} data-t={s.clock?.over ? "kotu" : s.stage}><span>{i + 1}</span><b>{s.label}</b><small>{fmtDay(s.berthAt)}</small></button></li>)}{g.best && <li><Button size="sm" kind="light" onClick={() => swap(g.best)} data-tip={tx(`${g.best.s.label} öne geçer`, `${g.best.s.label} moves up`)}>{tx(`Değiştir, ${usd(g.best.b.saving)} kurtar`, `Swap, save ${usd(g.best.b.saving)}`)}</Button></li>}</ol></section>)}</div> : <Nothing>{tx("Bekleyen yok", "Nobody is waiting")}</Nothing>
}

function Offers({ ships, open }) {
  const w = useWatch()
  return ships.length ? <ul className="td-teklif">{ships.map((s) => { const o = s.offers.find((x) => x.best), left = Math.round((s.laycan.from - w.today) / DAY); return <li key={s.id}><button type="button" onClick={() => open(s.id)}><ShipMark s={s} /><span className="td-iki"><b>{word(s.cargo)}, {fmtTons(s.tons)}</b><small>{s.from} → {s.to}</small></span><time data-yakin={left < 12 || undefined}>{fmtDay(s.laycan.from)}</time></button>{o && <div><span className="td-iki"><b>{o.label}</b><small data-t={o.delta <= 0 ? "iyi" : undefined}>{o.delta === 0 ? tx("bütçe navlunuyla", "at budget freight") : tx(`navlun bütçeden ${usd(Math.abs(o.deltaUsd))} ${o.delta < 0 ? "ucuz" : "pahalı"}`, `${usd(Math.abs(o.deltaUsd))} ${o.delta < 0 ? "under" : "over"} freight budget`)}</small></span><Button size="sm" onClick={() => toast(tx(`${o.label} ile anlaşıldı`, `${o.label} ${sails(s) ? "named" : "booked"}`), { undo: nameVessel(s, o) })}>{modeOf(s).name}</Button></div>}</li> })}</ul> : <Nothing>{tx("Her yükün taşıyıcısı belli", "Every cargo has a carrier")}</Nothing>
}

function Goods({ ships, pick }) {
  const by = new Map(); for (const s of ships) { const g = by.get(s.cargo) ?? { k: s.cargo, t: 0, n: 0 }; g.t += s.tons; g.n += 1; by.set(s.cargo, g) }
  const list = [...by.values()].sort((a, b) => b.t - a.t), top = list[0]?.t ?? 1
  return list.length ? <ul className="fw-sira" style={{ "--k": "1.5rem minmax(0,1fr) minmax(3rem,34%) 4.75rem" }}>{list.map((g) => <li key={g.k}><button type="button" onClick={() => pick(g.k)}><i className="td-yigin" style={{ "--r": cargoTone(g.k) }} /><span className="td-tek">{word(g.k)}</span><span className="td-cift" data-mal="" data-tip={tx(`${g.n} sevkiyat`, `${g.n} ${g.n === 1 ? "shipment" : "shipments"}`)}><i style={{ width: `${(g.t / top) * 100}%` }} /></span><em>{fmtTons(g.t)}</em></button></li>)}</ul> : <Nothing>{tx("Yolda yük yok", "No cargo on the way")}</Nothing>
}
