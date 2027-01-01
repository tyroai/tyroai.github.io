// Pano: aşağı akan dört bölüm. Yükler nerede, bugün seni isteyenler ve bedeli, önümüzdeki on gün, para nerede.
// Her rakam ve ad süzülmüş listeye gider: jump({ stage, market, port… }).
import { useMemo, useState } from "react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { Button, hideTip, num, pct, showTip, tipBox, toast } from "@tyro/ui"
import { Big, Card, Section } from "@tyro/ui/look.jsx"
import { Jobs, Kpi, More } from "@tyro/ui/work.jsx"
import { daysAhead, totals, useWatch } from "../state/model.js"
import { slipHistory } from "../state/core.js"
import { nameVessel } from "../state/decisions.js"
import { DAY, fmtClock, fmtDay, fmtDayLong, fmtDayShort, fmtTons } from "../state/time.js"
import { modeOf, sails } from "../state/modes.js"
import { tx, word } from "../state/words.js"
import { cargoTone } from "../lens/Hull.jsx"
import { SeaMap } from "../map/SeaMap.jsx"
import { Glyph } from "../strip/glyphs.jsx"
import { calls, jobsOf, ShipMark, slipping, usd } from "./parts.jsx"

const sum = (l, f) => l.reduce((a, x) => a + (f(x) ?? 0), 0)
const ships = (n) => tx(`${n} sevkiyat`, `${n} ${n === 1 ? "shipment" : "shipments"}`)
const Go = ({ children, onClick }) => <More icon={ArrowRight01Icon} onClick={onClick}>{children}</More>
const Nothing = ({ children }) => <p className="fw-bos">{children}</p>

/** tip: üstteki öneri; onun işi listede ikinci kez durmaz */
export function Dash({ rows, open, go, sift, tip }) {
  const w = useWatch(), live = useMemo(() => rows.filter((s) => s.stage !== "done"), [rows]), m = useMemo(() => totals(live), [live]), jump = (more) => go("gemiler", more)
  const jobs = jobsOf(w, rows, open), rest = jobs.filter((j) => j.id !== tip?.ship)
  const pl = sum(live, (s) => s.pl?.est), slips = slipHistory(true), good = slips.filter((d) => d <= 1).length / (slips.length || 1), late = live.filter(slipping).length
  return (
    <>
      <div className="fw-kpis" data-light="rakam">
        <Kpi name={tx("Canlı sevkiyat", "Live shipments")} v={num(live.length)} note={tx(`${m.atSea} yolda, ${m.waiting} bekliyor`, `${m.atSea} on the way, ${m.waiting} waiting`)} onClick={() => jump({ stage: "canli" })} />
        <Kpi name={tx("Riskteki para", "Money at risk")} v={usd(m.total)} note={m.perDay ? tx(`bugün ${usd(m.perDay)} yanıyor`, `${usd(m.perDay)} burning today`) : tx("bugün yanan yok", "nothing burning today")} onClick={() => jump({ stage: "risk", sort: "risk" })} />
        <Kpi name={tx("Beklenen kâr", "Expected profit")} v={usd(pl)} note={tx(`bekleme sonrası ${usd(pl - m.total)}`, `${usd(pl - m.total)} after waiting`)} onClick={() => jump({ stage: "canli", sort: "pl" })} />
        <Kpi name={tx("Zamanında varış", "Arrivals on time")} v={pct(good)} note={late ? tx(`şimdi ${late} geciken var`, `${late} running late now`) : tx("şimdi geciken yok", "none running late")} tip={tx(`Son ${slips.length} sevkiyat`, `Last ${slips.length} shipments`)} onClick={() => jump({ stage: late ? "gec" : "canli", sort: "eta" })} />
      </div>
      <Section className="p-harita" light="harita" name={tx("Yükler nerede?", "Where is everything?")} side={<Go onClick={() => go("zaman", {})}>{tx("Zaman çizelgesi", "Timeline")}</Go>}>
        <Card><SeaMap ships={rows} onOpen={open} onPlace={(port) => jump({ port })} /></Card>
      </Section>
      <Section light="isler" name={tx("Bugün seni isteyenler", "Needs you today")} side={jobs.length > 0 && <Go onClick={() => jump({ stage: "is" })}>{tx(`${jobs.length} işin hepsi`, `All ${jobs.length}`)}</Go>}>
        <div className="fv-altin">
          <Card className="td-isler"><Jobs list={rest} n={6} big /></Card>
          <Cost m={m} jump={jump} />
        </div>
      </Section>
      <Section light="gunler" name={tx("Önümüzdeki 10 gün", "Next 10 days")}>
        <Calendar ships={rows} open={open} />
        <div className="fv-izg td-alt">
          <Card name={tx("Kim nerede bekliyor?", "Who waits where?")}><Lines ships={live} open={open} jump={jump} /></Card>
          <Card name={tx("Taşıyıcı arayan yükler", "Cargo looking for a carrier")}><Offers ships={live.filter((s) => s.stage === "open")} open={open} /></Card>
        </div>
      </Section>
      <Section light="para" name={tx("Para nerede?", "Where is the money?")}>
        <div className="fv-izg" style={{ "--n": 3 }}><Markets ships={live} v={pl - m.total} on={sift.market} jump={jump} /><Owed ships={live} v={m.unpaid} jump={jump} /><Goods ships={live} v={m.tons} jump={jump} /></div>
      </Section>
    </>
  )
}

/** Beklemenin bedeli: bugün yanan para, gün gün çubuklar, yanan ve yanacak toplam */
function Cost({ m, jump }) {
  const w = useWatch(), from = w.today - 4 * DAY
  const days = Array.from({ length: 14 }, (_, i) => { const t = from + i * DAY, parts = m.ships.map((s) => [s.label, (Math.max(0, Math.min(t + DAY, s.costEnd) - Math.max(t, s.clock.due)) / DAY) * s.clock.rate]).filter((x) => x[1] > 0); return { t, parts, v: sum(parts, (x) => x[1]) } }), top = Math.max(1, ...days.map((d) => d.v)), name = (t) => (t === w.today ? tx("Bugün", "Today") : fmtDayLong(t))
  const tell = (e, d) => { const r = e.currentTarget.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top - 4, tipBox(name(d.t), d.parts.length ? d.parts.map(([n, v]) => [n, usd(v), "var(--ty-bad)"]) : [[tx("Yanan yok", "Nothing burning"), ""]])) }
  const list = () => { hideTip(); jump({ stage: "risk", sort: "risk" }) }
  return (
    <Card className="td-bedel" name={tx("Beklemenin bedeli", "What waiting costs")} light="risk">
      <p className="td-buyuk"><Big>{usd(m.perDay)}</Big><span>{tx("bugün yanıyor", "burning today")}</span></p>
      <div className="td-gunler" role="group" aria-label={tx("Gün gün bekleme bedeli", "Waiting cost day by day")}>{days.map((d, i) => <button key={d.t} type="button" data-once={d.t < w.today || undefined} data-bugun={d.t === w.today || undefined} aria-label={`${name(d.t)}, ${usd(d.v)}`} onPointerEnter={(e) => tell(e, d)} onPointerLeave={hideTip} onClick={list}><u style={{ height: `${(d.v / top) * 100}%` }} />{(d.t === w.today || i === 0 || i === 13 || i === 9) && <small>{d.t === w.today ? name(d.t) : fmtDay(d.t)}</small>}</button>)}</div>
      <dl className="td-pay"><div><dt><i style={{ "--r": "var(--fv-neg)" }} />{tx("Bugüne dek", "So far")}</dt><dd>{usd(m.soFar)}</dd></div><div><dt><i style={{ "--r": "var(--td-burn2)" }} />{tx("Yanacak", "To come")}</dt><dd>{usd(m.toCome)}</dd></div></dl>
    </Card>
  )
}

const DAYS = 6
/** On günlük takvim: güne basınca o günün varışları ve işleri altında açılır */
function Calendar({ ships, open }) {
  const w = useWatch(), ids = new Set(ships.map((s) => s.id)), list = daysAhead(w, 10).filter((e) => ids.has(e.ship)), days = Array.from({ length: 10 }, (_, i) => { const t = w.today + i * DAY; return { t, list: list.filter((e) => e.day === t).sort((a, b) => b.warn - a.warn || a.at - b.at) } })
  const [pick, set] = useState(null), [all, setAll] = useState(false), on = days.find((d) => d.t === pick) ?? days.find((d) => d.list.some((e) => e.warn)) ?? days.find((d) => d.list.length) ?? days[0]
  const name = (t) => (t === w.today ? tx("Bugün", "Today") : t === w.today + DAY ? tx("Yarın", "Tomorrow") : fmtDayLong(t))
  return (
    <Card className="td-takvim10">
      <div className="td-on" role="tablist" aria-label={tx("Günler", "Days")}>{days.map((d) => { const more = d.list.length - 3; return (
        <button key={d.t} type="button" role="tab" aria-selected={d === on} data-bos={!d.list.length || undefined} aria-label={`${fmtDayLong(d.t)}, ${d.list.length} ${tx("olay", d.list.length === 1 ? "event" : "events")}`} onClick={() => { set(d.t); setAll(false) }}>
          <small>{d.t === w.today ? tx("Bugün", "Today") : fmtDayShort(d.t).replace(/\s?\d+\s?/, "")}</small><b>{new Date(d.t).getUTCDate()}</b>
          <span>{d.list.slice(0, more === 1 ? 4 : 3).map((e) => <i key={e.id} data-uyari={e.warn || undefined}><Glyph kind={e.kind} mode={w.byId[e.ship].mode} /></i>)}{more > 1 && <em>+{more}</em>}</span>
        </button>) })}</div>
      <div className="td-ogun" role="tabpanel" aria-label={name(on.t)}>
        <h4>{name(on.t)}</h4>
        {on.list.length ? <ul>{(all ? on.list : on.list.slice(0, DAYS)).map((e) => <li key={e.id}><button type="button" onClick={() => open(e.ship)} data-uyari={e.warn || undefined}><ShipMark s={w.byId[e.ship]} /><span className="td-iki"><b>{w.byId[e.ship].label}</b><small>{e.text}{["arrive", "demurrage", "offer"].includes(e.kind) ? `, ${fmtClock(e.at)}` : ""}</small></span></button></li>)}</ul> : <p>{tx("Bu gün boş", "Nothing on this day")}</p>}
        {on.list.length > DAYS && <button type="button" className="fv-more" aria-expanded={all} onClick={() => setAll((p) => !p)}>{all ? tx("Daha az", "Show less") : tx(`${on.list.length} olayın hepsi`, `All ${on.list.length}`)}</button>}
      </div>
    </Card>
  )
}

/** Yer yer bekleyenler, serbest kalma sırasıyla. Yere basınca oradaki bütün sevkiyatlar */
function Lines({ ships, open, jump }) {
  const w = useWatch(), ports = new Map()
  for (const s of ships) if (s.stage === "wait" || (s.stage === "sea" && s.berthAt < w.today + 12 * DAY)) ports.set(s.at, [...(ports.get(s.at) ?? []), s])
  const risk = (l) => sum(l, (s) => s.risk.total), list = [...ports].map(([port, l]) => ({ port, l: l.sort((a, b) => a.berthAt - b.berthAt) })).sort((a, b) => risk(b.l) - risk(a.l) || b.l.length - a.l.length).slice(0, 5)
  return list.length ? <ul className="td-sira">{list.map((g) => <li key={g.port}><button type="button" className="td-yer" onClick={() => jump({ port: g.port })}><b>{g.port}</b><small>{tx(`${calledAt(w, g.port)} sevkiyat`, `${calledAt(w, g.port)} in all`)}</small></button><ol>{g.l.slice(0, 3).map((s) => <li key={s.id}><button type="button" onClick={() => open(s.id)} data-t={s.clock?.over ? "kotu" : s.stage} data-tip={tx(`${s.label}, çıkış ${fmtDay(s.berthAt)}`, `${s.label}, released ${fmtDay(s.berthAt)}`)}><i /><b>{s.label}</b><small>{fmtDay(s.berthAt)}</small></button></li>)}</ol></li>)}</ul> : <Nothing>{tx("Bekleyen yok", "Nobody is waiting")}</Nothing>
}
const calledAt = (w, port) => w.ships.filter((s) => calls(s).includes(port)).length

/** Taşıyıcısı olmayan yükler: en iyi teklif ve tek düğme */
function Offers({ ships, open }) {
  const w = useWatch()
  return ships.length ? <ul className="td-teklif">{ships.map((s) => { const o = s.offers.find((x) => x.best), left = Math.round((s.laycan.from - w.today) / DAY); return <li key={s.id}>
    <button type="button" onClick={() => open(s.id)}><ShipMark s={s} /><span className="td-iki"><b>{word(s.cargo)}, {fmtTons(s.tons)}</b><small>{s.from} → {s.to}</small></span></button>
    <time data-yakin={left < 12 || undefined} data-tip={tx(`${modeOf(s).Window} açılışı`, `${modeOf(s).Window} opens`)}>{fmtDay(s.laycan.from)}</time>
    {o ? <Button size="sm" data-tip={tx(`${o.label}, navlun bütçeden ${usd(Math.abs(o.deltaUsd))} ${o.delta <= 0 ? "ucuz" : "pahalı"}`, `${o.label}, ${usd(Math.abs(o.deltaUsd))} ${o.delta <= 0 ? "under" : "over"} freight budget`)} onClick={() => toast(tx(`${o.label} ile anlaşıldı`, `${o.label} ${sails(s) ? "named" : "booked"}`), { undo: nameVessel(s, o) })}>{modeOf(s).name}</Button> : <span />}
  </li> })}</ul> : <Nothing>{tx("Her yükün taşıyıcısı belli", "Every cargo has a carrier")}</Nothing>
}

// ── Para: üç sıralama. Satıra basınca o pazarın, alıcının ya da yükün sevkiyatları ──
const FIRST = 5
/** items: [{ k, label, mark, tone, a, b, text, tip, bad, on }] · a dolu, b açık çubuk · top: en uzun çubuk */
function Ranks({ name, v, note, items, onPick, all, empty }) {
  const [more, set] = useState(false), top = Math.max(1, ...items.map((x) => Math.max(0, x.a) + (x.b ?? 0)))
  return (
    <Card className="td-siralama" name={name}>
      <p className="td-buyuk"><Big>{v}</Big><span>{note}</span></p>
      {items.length ? <ul>{(more ? items : items.slice(0, FIRST)).map((x) => <li key={x.k}><button type="button" aria-pressed={x.on || undefined} data-tip={x.tip} onClick={() => onPick(x.k)}><span>{x.mark && <i style={{ "--r": x.mark }} />}<b>{x.label}</b></span><em data-t={x.bad ? "kotu" : undefined}>{x.text}</em><span className="td-cift" style={{ "--a": x.tone }}><i style={{ width: `${(Math.max(0, x.a) / top) * 100}%` }} /><u style={{ width: `${((x.b ?? 0) / top) * 100}%` }} /></span></button></li>)}</ul> : <Nothing>{empty}</Nothing>}
      {items.length > FIRST && <footer><button type="button" className="fv-more" aria-expanded={more} onClick={() => set((p) => !p)}>{more ? tx("Daha az", "Show less") : all(items.length)}</button></footer>}
    </Card>
  )
}
const group = (list, key, add) => { const by = new Map(); for (const x of list) { const k = key(x); by.set(k, add(by.get(k), x)) } return [...by].map(([k, g]) => ({ k, ...g })) }

function Markets({ ships: list, v, on, jump }) {
  const items = group(list.filter((s) => s.pl), (s) => s.segment, (g = { pl: 0, burn: 0, n: 0 }, s) => ({ pl: g.pl + s.pl.est, burn: g.burn + s.risk.total, n: g.n + 1 })).sort((a, b) => b.pl - b.burn - (a.pl - a.burn))
    .map((g) => ({ k: g.k, label: g.k, tone: "var(--fv-pos)", a: g.pl - g.burn, b: Math.min(g.burn, Math.max(g.pl, g.burn)), text: usd(g.pl - g.burn), bad: g.pl < g.burn, on: on === g.k, tip: tx(`${ships(g.n)}, beklemeye giden ${usd(g.burn)}`, `${ships(g.n)}, ${usd(g.burn)} lost to waiting`) }))
  return <Ranks name={tx("Hangi pazar kazandırıyor?", "Which market earns?")} v={usd(v)} note={tx("bekleme sonrası kâr", "profit after waiting")} items={items} onPick={(market) => jump({ market, stage: "canli" })} all={(n) => tx(`${n} pazarın hepsi`, `All ${n} markets`)} empty={tx("Hesabı çıkan sevkiyat yok", "No shipment with a margin yet")} />
}
function Owed({ ships: list, v, jump }) {
  const n = list.filter((s) => s.unpaid > 0).length, items = group(list.flatMap((s) => s.parcels).filter((p) => p.balance > 0), (p) => p.buyer, (g = { usd: 0, n: 0 }, p) => ({ usd: g.usd + p.balance, n: g.n + 1 })).sort((a, b) => b.usd - a.usd).map((g) => ({ k: g.k, label: g.k, tone: "var(--fv-bar)", a: g.usd, text: usd(g.usd), tip: ships(g.n) }))
  return <Ranks name={tx("Kimde alacağın var?", "Who owes you?")} v={usd(v)} note={tx(`${n} sevkiyatta`, `on ${ships(n)}`)} items={items} onPick={(q) => jump({ q, stage: "canli" })} all={(k) => tx(`${k} alıcının hepsi`, `All ${k} buyers`)} empty={tx("Alacak yok", "Nothing owed")} />
}
function Goods({ ships: list, v, jump }) {
  const items = group(list, (s) => s.cargo, (g = { t: 0, n: 0 }, s) => ({ t: g.t + s.tons, n: g.n + 1 })).sort((a, b) => b.t - a.t).map((g) => ({ k: g.k, label: word(g.k), mark: cargoTone(g.k), tone: "var(--fv-bar)", a: g.t, text: fmtTons(g.t), tip: ships(g.n) }))
  return <Ranks name={tx("Yolda ne var?", "What is on the way?")} v={fmtTons(v)} note={tx(`${items.length} çeşit yük`, `${items.length} kinds of cargo`)} items={items} onPick={(cargo) => jump({ cargo, stage: "canli" })} all={(n) => tx(`${n} yükün hepsi`, `All ${n} cargoes`)} empty={tx("Yolda yük yok", "No cargo on the way")} />
}
