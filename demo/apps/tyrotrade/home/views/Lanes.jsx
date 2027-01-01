// Ticaret hatları: yedi hat tek tahtada. Hatta ya da satırına basınca o hat düzleşip öne gelir, durakları ve sevkiyatları açılır.
// Yerler lanes/board.js, çizim lanes/stage.js (three, sonradan iner); WebGL yoksa aynı tahta SVG ile çizilir.
import { Fragment, useEffect, useMemo, useRef, useState } from "react"
import ArrowLeftIcon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import { Button, Icon, num, useKeys, usePhone, useSize } from "@tyro/ui"
import { Card, None, State, Table } from "@tyro/ui/look.jsx"
import { useTheme } from "@/hooks/useTheme"
import { cargoTone } from "../lens/Hull.jsx"
import { coatOf } from "../map/coat.js"
import { pictureOf, stuck, whyOf } from "../map/film.jsx"
import { at, boardOf, heightOf, TOP } from "../lanes/board.js"
import { endsOf, LANES, laneName, pathsOf, readLanes, stopName } from "../lanes/lanes.js"
import { useWatch } from "../state/model.js"
import { fmtDay, fmtTons } from "../state/time.js"
import { tx, word } from "../state/words.js"
import { calm } from "./Ships.jsx"
import { jobsOf, late, planned, ShipMark, StageTag, Track, usd } from "./parts.jsx"
import "../lanes/lanes.css"

const can3d = () => { try { return Boolean(document.createElement("canvas").getContext("webgl2")) } catch { return false } }
const tone = (s) => ({ coat: coatOf(s), load: cargoTone(s.cargo) }), ends = (l) => endsOf(l).join(" – ")
const ORDER = { wait: 0, berth: 1, sea: 2, load: 3, booked: 4, open: 5, done: 6 }

/** hat: açık hattın kimliği · onHat(id | null) · onEvent(id): olay yerine iner */
export function Lanes({ rows, hat, onHat, open, onEvent, on }) {
  const w = useWatch(), reads = useMemo(() => readLanes(rows), [rows]), focus = reads.some((r) => r.lane.id === hat) ? hat : null, mine = reads.find((r) => r.lane.id === focus), [lit, setLit] = useState(null)
  useKeys({ escape: () => onHat(null) }, Boolean(focus) && !on)
  const press = (s) => (stuck(s) && !s.handled ? onEvent(s.id) : open(s.id))
  return (
    <div className="td-hatlar">
      <Board {...{ reads, focus, mine, onHat, press, lit, setLit }} now={w.now} />
      {focus ? <Inside {...{ mine, open, on }} w={w} /> : <Compare {...{ reads, onHat, setLit }} />}
    </div>
  )
}

function Board({ reads, focus, mine, now, onHat, press, lit, setLit }) {
  const [box, { w }] = useSize(), phone = usePhone(), { theme } = useTheme(), dark = theme === "dark", cv = useRef(null), stage = useRef(null), [mode, setMode] = useState(() => (can3d() ? "3d" : "svg")), [still, setStill] = useState(false)
  const h = w ? heightOf(w, phone, focus) : 0, board = useMemo(() => (w ? boardOf({ reads, focus, w, h, phone, now }) : null), [reads, focus, w, h, phone, now])
  useEffect(() => {
    if (mode !== "3d") return undefined
    let off = false
    import("../lanes/stage.js").then(({ LaneStage }) => { if (off) return; stage.current = new LaneStage(cv.current, { phone, onRest: () => setStill(true) }); stage.current.theme(dark); if (latest.current) stage.current.set(latest.current, tone); cv.current.dataset.hazir = "" }).catch(() => off || setMode("svg"))
    return () => { off = true; stage.current?.close(); stage.current = null }
  }, [mode, phone]) // eslint-disable-line
  const latest = useRef(null); latest.current = board
  useEffect(() => { if (board) { setStill(mode !== "3d"); stage.current?.set(board, tone) } }, [board, mode])
  useEffect(() => { if (focus) box.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }) }, [focus]) // eslint-disable-line
  useEffect(() => stage.current?.theme(dark), [dark])
  useEffect(() => stage.current?.light(focus ? null : lit), [lit, focus])
  const v = board?.view, c = (l) => l.color[dark ? 1 : 0], path = (t) => t.p.map(([x, z], i) => `${i ? "L" : "M"}${at(v, x, z, TOP / 2).map((n) => n.toFixed(1)).join(" ")}`).join("")
  const tracks = v ? (board.one ? [[board.one, pathsOf(board.one, board.tall).line]] : reads.map(({ lane }) => [lane, pathsOf(lane).map])) : []
  return (
    <section ref={box} className="td-tahta" data-light="hat" data-tek={focus ? "" : undefined} data-dur={still || undefined} style={{ height: h || 420 }}>
      {mode === "3d" && <canvas key={phone ? "t" : "m"} ref={cv} aria-hidden="true" />}
      {v && (
        <svg width={w} height={h} role="group" aria-label={focus ? laneName(mine.lane) : tx("Ticaret hatları", "Trade lanes")}>
          {tracks.map(([lane, T]) => (
            <g key={lane.id} className="td-hat-yol" data-on={lit === lane.id || undefined} style={{ "--hat": c(lane) }} {...(focus ? {} : { onPointerEnter: () => setLit(lane.id), onPointerLeave: () => setLit(null), onClick: () => onHat(lane.id) })}>
              {T.map((t, k) => <Fragment key={k}>{mode === "svg" && <path className="is-cizgi" d={path(t)} style={{ strokeWidth: Math.max(4, v.k * 0.24) }} />}{!focus && <path className="is-dokun" d={path(t)} />}</Fragment>)}
            </g>
          ))}
          {mode === "svg" && !focus && <rect className="td-levha" x={at(v, 0.36, 0)[0] - v.k * 0.9} y={at(v, 0, -0.24, 0.3)[1] - v.k * 1.05} width={v.k * 1.8} height={v.k * 2.1} rx={v.k * 0.42} />}
          {mode === "svg" && board.stops.filter((s) => focus || s.id !== "ev").map((s) => { const [x, y] = at(v, s.x, s.z, TOP); return <circle key={s.key} className="td-durak" data-hot={s.hot || undefined} cx={x} cy={y} r={Math.max(4, v.k * (s.hot ? 0.26 : 0.2))} /> })}
          {board.cars.map((m) => {
            const [x, y] = at(v, m.x, m.z, m.y + 0.1), W = Math.max(26, m.long * v.k), name = `${m.s.label}, ${m.s.from} – ${m.s.to}`
            return (
              <g key={m.id} className="td-arac" data-light={`ship:${m.id}`} role="button" tabIndex={focus ? 0 : -1} aria-label={name} data-tip={m.s.label} data-tip-sub={`${m.s.from} – ${m.s.to}, ${fmtDay(m.s.notice)}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} onClick={(e) => { e.stopPropagation(); press(m.s) }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(m.s) } }}>
                {mode === "svg" && <image href={pictureOf(m.s)} x={-W / 2} y={-W * 0.34} width={W} height={W * 0.5} transform={Math.cos(m.turn) < -0.05 ? "scale(-1 1)" : undefined} />}
                <rect x={-W / 2 - 3} y={m.park && !board.tall ? -v.k * 0.38 : -Math.max(13, W * 0.26)} width={W + 6} height={m.park && !board.tall ? v.k * 0.64 : Math.max(26, W * 0.44)} rx="8" />
              </g>
            )
          })}
        </svg>
      )}
      {v && <Words key={focus ?? "hepsi"} {...{ board, reads, focus, phone, dark, onHat, press, lit, setLit }} />}
      {focus && <Head mine={mine} color={c(mine.lane)} onBack={() => onHat(null)} phone={phone} />}
    </section>
  )
}

/** Tahtanın yazıları. Bütün hatlarda yalnız hat adları, tıkanan duraklar ve uçlar; tek hatta bütün duraklar */
function Words({ board, reads, focus, phone, dark, onHat, press, lit, setLit }) {
  const { view: v, stops, tall } = board, live = new Set(reads.map((r) => r.lane.id)), put = (x, z, y = 0) => { const [a, b] = at(v, x, z, y); return { left: a, top: b } }
  if (!focus) {
    const seen = new Set(), names = stops.filter((s) => s.id !== "ev" && (s.hot || (s.end && !phone) || (lit === s.lane.id && !phone))).sort((a, b) => b.hot - a.hot).filter((s) => { const k = `${s.id}:${Math.round(s.x / 2)}:${Math.round(s.z / 2)}`; if (seen.has(k)) return false; seen.add(k); return true }).map((s) => ({ ...s, side: s.side })), hub = stops.filter((s) => s.id === "ev" && s.hot), usdHub = [...new Map(hub.flatMap((s) => s.ships.map((x) => [x.id, x.risk.total]))).values()].reduce((a, b) => a + b, 0)
    // Yan yana iki tıkalı durağın sözü çakışırsa ikincisi çizginin öbür yanına geçer
    const wide = (s) => (stopName(s.id).length + usd(s.usd).length) * 7.2 + 44, done = []
    for (const s of names.filter((x) => x.hot).sort((a, b) => a.x - b.x)) { const [x] = at(v, s.x, s.z), y = s.z, hit = (side) => done.some((o) => o.side === side && Math.abs(o.y - y) < 1.2 && Math.abs(o.x - x) < (o.w + wide(s)) / 2 + 8); if (hit(s.side)) s.side = s.side === "u" ? "d" : "u"; done.push({ x, y, side: s.side, w: wide(s) }) }
    return (
      <div className="td-sozler">
        {!phone && LANES.filter((l) => live.has(l.id)).map((l) => <button key={l.id} type="button" className="td-hat-ad" data-light={`hat:${l.id}`} data-yan={l.ad[2]} data-on={lit === l.id || undefined} style={{ ...put(l.ad[0], l.ad[1], TOP / 2), "--hat": l.color[dark ? 1 : 0] }} onPointerEnter={() => setLit(l.id)} onPointerLeave={() => setLit(null)} onClick={() => onHat(l.id)}><i />{laneName(l)}</button>)}
        {!phone && names.map((s) => <span key={s.key} className="td-durak-ad" data-yan={s.side} data-hot={s.hot || undefined} style={put(s.x, s.z, TOP / 2)}>{s.hot && s.ships.length ? <button type="button" onClick={() => press(s.ships.reduce((a, b) => (b.risk.total > a.risk.total ? b : a)))}>{stopName(s.id)}<b>{usd(s.usd)}</b></button> : stopName(s.id)}</span>)}
        <span className="td-merkez" style={put(0.36, -0.24, 0.4)}>Türkiye{usdHub > 0 && !phone && <b>{usd(usdHub)}</b>}</span>
      </div>
    )
  }
  return <div className="td-sozler">{stops.map((s) => { const why = s.ships[0] && whyOf(s.ships[0]);  return <span key={s.key} className="td-durak-ad is-tek" data-yan={tall ? (s.k ? "r" : "l") : `d${s.fork}`} data-hot={s.hot || undefined} style={put(s.x, s.z, TOP / 2)}><span>{stopName(s.id)}</span>{s.hot && <small><b>{usd(s.usd)}</b>{!tall && why}</small>}</span> })}</div>
}

/** Açık hattın başlığı: geri, ad ve dört gerçek */
function Head({ mine, color, onBack, phone }) {
  const { lane, go, held, plan, tons, risk } = mine, facts = [[tx("Yolda", "Moving"), num(go.length)], [tx("Durakta", "At a stop"), num(held.length)], [tx("Planlı", "Planned"), num(plan.length)], [tx("Yük", "Cargo"), fmtTons(tons)]]
  return (
    <header className="td-hat-bas" style={{ "--hat": color }}>
      <Button size="sm" kind="soft" onClick={onBack}><Icon of={ArrowLeftIcon} size={16} />{tx("Bütün hatlar", "All lanes")}</Button>
      <div><h3><i />{laneName(lane)}</h3>{!phone && <p>{ends(lane)}</p>}</div>
      {!phone && <dl>{facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}<div><dt>{tx("Riskte", "At risk")}</dt><dd data-t={risk ? "kotu" : undefined}>{usd(risk)}</dd></div></dl>}
    </header>
  )
}

/** Hatların karşılaştırması: satıra basınca hat açılır */
function Compare({ reads, onHat, setLit }) {
  const { theme } = useTheme(), phone = usePhone(), c = (l) => l.color[theme === "dark" ? 1 : 0], list = reads.map((r) => ({ ...r, id: r.lane.id }))
  const name = (r) => <span className="td-hat-kim" data-hat={r.id} data-light={`hat:${r.id}`}><i style={{ background: c(r.lane) }} /><span><b>{laneName(r.lane)}</b><small>{ends(r.lane)}</small></span></span>
  if (phone) return <ul className="td-hat-liste">{list.map((r) => <li key={r.id}><button type="button" onClick={() => onHat(r.id)}>{name(r)}<span className="td-iki" data-sag=""><b data-t={r.risk ? "kotu" : undefined}>{r.risk ? usd(r.risk) : tx("temiz", "clear")}</b><small>{num(r.live.length)} {tx("sevkiyat", r.live.length === 1 ? "shipment" : "shipments")}</small></span></button></li>)}</ul>
  const columns = [
    { key: "ad", title: tx("Hat", "Lane"), width: "25%", get: (r) => laneName(r.lane), render: name },
    { key: "canli", title: tx("Sevkiyat", "Shipments"), width: "19%", get: (r) => r.live.length, render: (r) => <span className="td-hat-dolu" data-tip={tx(`${r.go.length} yolda, ${r.held.length} durakta, ${r.plan.length} planlı`, `${r.go.length} moving, ${r.held.length} at a stop, ${r.plan.length} planned`)}><b>{num(r.live.length)}</b><span>{r.go.map((s) => <i key={s.id} data-k="go" />)}{r.held.map((s) => <i key={s.id} data-k={stuck(s) ? "hot" : "held"} />)}{r.plan.map((s) => <i key={s.id} />)}</span></span> },
    { key: "yuk", title: tx("Yük", "Cargo"), right: true, width: "11%", get: (r) => r.tons, render: (r) => fmtTons(r.tons) },
    { key: "zaman", title: tx("Zamanında", "On time"), width: "14%", get: (r) => (r.live.length ? r.onTime / r.live.length : 1), render: (r) => <State t={r.onTime === r.live.length ? "iyi" : "uyari"}>{r.onTime === r.live.length ? tx("hepsi", "all") : `${r.onTime} / ${r.live.length}`}</State> },
    { key: "risk", title: tx("Bekleme bedeli", "Waiting cost"), right: true, width: "15%", get: (r) => r.risk, render: (r) => (r.risk ? <span className="td-iki" data-sag=""><b data-t="kotu">{usd(r.risk)}</b>{r.perDay > 0 && <small>{tx(`günde ${usd(r.perDay)}`, `${usd(r.perDay)} a day`)}</small>}</span> : <span className="ty-3">{tx("yok", "none")}</span>) },
    { key: "pl", title: tx("Beklenen kâr", "Expected profit"), right: true, get: (r) => r.pl, render: (r) => <b className="td-para" data-t={r.pl < 0 ? "kotu" : undefined}>{usd(r.pl)}</b> },
  ]
  const over = (e) => setLit(e.target.closest?.("tr")?.querySelector("[data-hat]")?.dataset.hat ?? null)
  return <div onPointerOver={over} onPointerLeave={() => setLit(null)}><Card light="liste"><Table min={56} rows={list} columns={columns} onPick={(r) => onHat(r.id)} sortBy={["risk", -1]} label={tx("Ticaret hatları", "Trade lanes")} /></Card></div>
}

/** Açık hattın sevkiyatları: yanan önce, sonra yoldakiler */
function Inside({ mine, open, on, w }) {
  const rows = mine.live, jobs = new Map(jobsOf(w, rows, open).map((j) => [j.id, j]))
  const columns = [
    { key: "label", title: tx("Sevkiyat", "Shipment"), width: "24%", get: (s) => s.label, render: (s) => <span className="fw-kim" data-light={`ship:${s.id}`}><ShipMark s={s} /><span><b>{s.label}</b><small>{word(s.cargo)}, {fmtTons(s.tons)}</small></span></span> },
    { key: "stage", title: tx("Durum", "Status"), width: "15%", get: (s) => ORDER[s.stage] - (s.clock?.over ? 0.5 : 0), render: (s) => <StageTag s={s} /> },
    { key: "yol", title: tx("Yol", "Route"), width: "19%", get: (s) => `${s.from} ${s.to}`, render: (s) => <span className="td-sefer"><small><span>{s.from}</span><span>{s.to}</span></small><Track s={s} now={w.now} /></span> },
    { key: "eta", title: tx("Varış", "Arrival"), width: "10%", get: (s) => s.notice, render: (s) => <span className="td-iki"><b>{fmtDay(s.notice)}</b><small data-t={s.slip > 1 ? "kotu" : undefined}>{planned(s) ? tx("planlanan", "planned") : late(s)}</small></span> },
    { key: "risk", title: tx("Bekleme bedeli", "Waiting cost"), right: true, width: "12.5%", get: (s) => s.risk.total, render: (s) => (s.risk.total ? <b className="td-para" data-t="kotu">{usd(s.risk.total)}</b> : <span className="ty-3">{tx("yok", "none")}</span>) },
    { key: "is", title: tx("Sıradaki adım", "Next step"), right: true, get: (s) => -(s.needs[0]?.rank ?? 0), render: (s) => { const j = jobs.get(s.id); return j ? <Button size="sm" data-tip={s.needs[0].text} onClick={(e) => { e.stopPropagation(); j.run() }}>{j.label}</Button> : <span className="td-sakin">{calm(s)}</span> } },
  ]
  return <Card light="liste">{rows.length ? <Table key={mine.lane.id} min={60} rows={rows} columns={columns} picked={on} onPick={(s) => open(s.id)} sortBy={["stage", 1]} label={laneName(mine.lane)} /> : <None>{tx("Bu hatta canlı sevkiyat yok", "Nothing live on this lane")}</None>}</Card>
}
