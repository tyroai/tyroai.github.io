// Sefer merceği: gemi ve rota, süre sarmalı, sıradaki karar, kâr şelalesi, belgeler. Denenen her şey önce çizimde görülür.
import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button, Lens, money, Num, Orb, Tag, toast, Why } from "@tyro/ui"
import TickIcon from "@hugeicons/core-free-icons/Tick02Icon"
import { voyageHref } from "@/nonagro/overview/voyageLink"
import { berthPreview, useWatch } from "../state/model.js"
import { decisionsOf, extendLaycan, markHandled, moveBerth, nudge, revert } from "../state/decisions.js"
import { draftFor } from "../state/drafts.js"
import { askTyro } from "../state/ask.jsx"
import { DAY, fmtDay, fmtSpan, fmtTons, HOUR } from "../state/time.js"
import { berthPatch, laycanPatch, offerLanes, planFor } from "./plan.js"
import { Route } from "./Route.jsx"
import { Coil } from "./Coil.jsx"
import { Fall } from "./Fall.jsx"
import { Queue } from "./Queue.jsx"
import { Slip, Window } from "./Window.jsx"
import { Letter, Log, Papers } from "./Papers.jsx"
import "./lens.css"

const usd = (v) => money(v, "USD")
const fresh = (id) => ({ id, order: null, days: null, offer: null, letter: null, text: "", peek: false })
const TONE = { demurrage: "bad", laycan: "bad", clock: "warn", eta: "warn", vessel: "warn", document: "warn" }

/** ship: gemi ya da undefined (kapalı) */
export function Voyage({ ship, onClose }) {
  const w = useWatch(), nav = useNavigate()
  const [raw, setRaw] = useState(() => fresh(ship?.id))
  const st = raw.id === ship?.id ? raw : fresh(ship?.id)
  const set = (patch) => setRaw((p) => ({ ...(p.id === ship.id ? p : fresh(ship.id)), ...patch }))
  // Adresten açılışta uygulama kökü ilk çizimde henüz yok: bir kez daha çizilince mercek ışığını bulur
  useEffect(() => { setRaw((p) => (p.id === ship?.id ? { ...p } : fresh(ship?.id))) }, [ship?.id])

  const offer = st.offer ?? ship?.offers?.find((o) => o.best)?.name
  const plan = useMemo(() => ship && planFor(w, ship, { offer, days: st.days }), [w, ship, offer, st.days])
  const patch = !ship ? null : st.order ? berthPatch(ship.to, st.order) : st.days != null ? laycanPatch(ship, st.days) : st.peek ? plan?.patch : null
  const world = useMemo(() => (patch ? w.whatIf(patch) : w.ships), [w, patch && JSON.stringify(patch)]) // eslint-disable-line
  if (!ship) return <Lens open={false} onClose={onClose} />

  const shown = patch ? world.find((s) => s.id === ship.id) ?? ship : ship
  const draft = st.letter && draftFor(ship, st.letter)
  const openLetter = (kind) => set({ letter: kind, text: draftFor(ship, kind).lines.join("\n"), peek: false })
  const send = () => { const undo = nudge(ship, draft); set({ letter: null }); toast(`${draft.to} nudged`, { undo }) }
  const act = () => { if (plan.letter) return openLetter(plan.letter); const undo = plan.run(); set({ peek: false, days: null, order: null }); if (undo) toast(plan.done, { undo }) }
  const handled = decisionsOf(w.log, ship.id).find((e) => e.slice === "handled")
  const handle = () => { if (ship.handled && handled) { revert(handled.key); return } toast(`${ship.label} handled`, { undo: markHandled(ship) }) }
  const log = decisionsOf(w.log, ship.id)

  return (
    <Lens open id={ship.id} title={ship.label} sub={`${fmtTons(ship.tons)} ${ship.cargo.toLowerCase()}${ship.parcels.length > 1 ? `, ${ship.parcels.length} buyers` : ""}`} onClose={onClose}
      // Sohbet merceğin yerine açılır: ikisi aynı kenarda
      actions={<button type="button" className="th-ask" aria-label="Ask TYRO" data-tip="Ask TYRO" onClick={() => { onClose(); askTyro(`What should I do about ${ship.label}?`, `Voyage ${ship.nos.join(", ")}`) }}><Orb size={24} /></button>}
      foot={<Foot {...{ ship, st, set, plan, act, send, handle }} open={() => nav(voyageHref("/vessels", ship.nos[0]))} />}>
      <Route ship={shown} now={w.now} />
      {ship.clock && <div className="th-clock" data-light="lens-facts"><Coil ship={shown} base={ship} now={w.now} /><Facts ship={shown} /></div>}
      <Next {...{ w, ship, shown, world, st, set, offer }} />
      {draft && <Letter draft={draft} value={st.text} onChange={(text) => set({ text })} onClose={() => set({ letter: null })} />}
      {ship.pl && <Fall ship={shown} />}
      {ship.stage !== "open" && <Papers docs={ship.docs} onAsk={() => openLetter("document")} />}
      {log.length > 0 && <Log list={log} />}
    </Lens>
  )
}

/** Sarmalın yanındaki dört beş ölçü */
function Facts({ ship }) {
  const c = ship.clock, r = ship.risk, done = ship.stage === "done"
  const row = (k, v, tip) => <div data-tip={tip}><dt>{k}</dt><dd>{v}</dd></div>
  const past = (r.soFar / c.rate) * DAY, next = (r.toCome / c.rate) * DAY
  return (
    <dl className="th-facts-list">
      {r.total > 0 && <div data-main><dt>At risk</dt><dd><Why align="end" source={`${usd(c.rate)} a day once her ${fmtSpan(c.allowedH * HOUR)} are used.`}
        rows={[...(r.soFar ? [{ label: `So far, ${fmtSpan(past)}`, v: r.soFar, text: usd(r.soFar), tone: "var(--ty-bad)" }] : []), { op: r.soFar ? "+" : "", label: `To come, ${fmtSpan(next)}`, v: r.toCome, text: usd(r.toCome), tone: "var(--ty-warn)" }, { label: "At risk", v: r.total, text: usd(r.total), total: true }]}><Num v={r.total} kind="money" cur="USD" /></Why></dd></div>}
      {row("Allowed", fmtSpan(c.allowedH * HOUR), `${fmtTons(c.tons)} at ${fmtTons(c.perDay)} a day`)}
      {row("Rate", <>{usd(c.rate)}<small>/day</small></>)}
      {row(ship.berthed ? "Berthed" : "Berths", fmtDay(ship.berthAt), ship.line && `${ship.line.pos} of ${ship.line.of} in ${ship.to}`)}
      {row(done ? "Finished" : "Finishes", fmtDay(ship.doneAt))}
      {ship.unpaid > 0 && row("Unpaid", usd(ship.unpaid), ship.payment.heldBy ? `Waiting for the ${ship.payment.heldBy.toLowerCase()}` : undefined)}
    </dl>
  )
}

/** Sıradaki karar: gemiye göre tek bir elle tutulur çizim */
function Next({ w, ship, shown, world, st, set, offer }) {
  const need = shown.needs[0]
  const settle = (ids) => { const undo = moveBerth(ship.to, ids, ship); set({ order: null, peek: false }); toast("Berth line changed", { undo }) }
  let body = null, side = null
  if (ship.stage === "open") body = <Window laycan={ship.laycan} show={ship.laycan.to} lanes={offerLanes(ship)} pick={offer} onPick={(o) => set({ offer: o })} />
  else if (ship.stage === "booked" && ship.laycan) body = <Window laycan={ship.laycan} show={shown.laycan.to} lanes={[{ id: ship.id, at: ship.loadEta }]} onDrag={(days) => set({ days })} onDrop={() => { const d = st.days; set({ days: null }); if (d != null && d !== ship.laycan.extended) toast(`Laycan closes ${fmtDay(ship.laycan.to + (d - ship.laycan.extended) * DAY)}`, { undo: extendLaycan(ship, d) }) }} />
  else if (ship.line?.of > 1) {
    const ids = st.order ?? (st.peek && world !== w.ships ? world.find((s) => s.id === ship.id).line.ids : null)
    const gain = ids && ids.join() !== ship.line.ids.join() ? berthPreview(w, ship.to, ids).saving : 0
    side = gain ? <b className="th-gain" data-tone={gain > 0 ? "good" : "bad"}>{gain > 0 ? "Saves " : "Costs "}{usd(Math.abs(gain))}</b> : null
    body = <Queue line={ship.line} ships={world} me={ship.id} now={w.now} order={ids} onTry={(order) => set({ order })} onSettle={settle} />
  } else if (ship.stage === "sea" || ship.stage === "load") body = <Slip ship={ship} accepted={st.peek || ship.report?.accepted} />
  const why = ship.hold && !(ship.line?.of > 1) ? ship.hold.text : ship.report && !ship.report.accepted ? ship.report.why : null
  if (!need && !body && !why) return null
  return (
    <section className="th-next">
      <header>
        {need ? <Tag tone={TONE[need.kind]}>{need.text}</Tag> : <Tag tone={ship.stage === "wait" ? "off" : "good"}>{ship.stage === "booked" ? "Inside laycan" : ship.stage === "wait" ? "Waiting to berth" : "On plan"}</Tag>}
        {side ?? (ship.nudged && <span className="ty-3 ty-s ty-cut">{ship.nudged.to} nudged</span>)}
      </header>
      {why && <p className="th-why-text">{why}</p>}
      {body}
    </section>
  )
}

function Foot({ ship, st, set, plan, act, send, handle, open }) {
  const peek = (v) => plan?.patch && ({ onPointerEnter: (e) => e.pointerType !== "touch" && set({ peek: v }), onPointerLeave: () => set({ peek: false }), onFocus: (e) => e.currentTarget.matches(":focus-visible") && set({ peek: v }), onBlur: () => set({ peek: false }) })
  if (st.letter) return <><Button kind="ink" disabled={!st.text.trim()} onClick={send}>Send</Button><Button kind="ghost" onClick={() => set({ letter: null })}>Discard</Button></>
  return (
    <>
      {plan && <Button kind={plan.calm ? "soft" : "ink"} disabled={plan.off} tip={plan.tip} onClick={act} {...peek(true)}>{plan.label}</Button>}
      {(ship.needs.length > 0 || ship.handled) && <Button kind="ghost" aria-pressed={!!ship.handled} icon={ship.handled ? TickIcon : undefined} onClick={handle}>Handled</Button>}
      <span className="ty-gap" />
      <Button kind="ghost" onClick={open} data-tip="Open the voyage file">Voyage file<LinkMark /></Button>
    </>
  )
}
const LinkMark = () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.500 8.500L8.500 2.500M3.500 2.500H8.500V7.500" /></svg>
