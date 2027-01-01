// Aynı gemiler, liste olarak: masaüstünde ekran okuyucu ve klavye için, telefonda satırların kendisi.
import { useRef } from "react"
import { money } from "@tyro/ui"
import { posAt } from "../state/track.js"
import { phoneRow } from "./layout.js"
import { tx } from "../state/words.js"

const usd = (v) => money(v, "USD")
const say = (s, at) => [tx(`${s.label}, ${s.from} → ${s.to}`, `${s.label}, ${s.from} to ${s.to}`), posAt(s.segs, at, s.knots).place, s.handled ? tx("ele alındı", "handled") : s.needs[0]?.text, s.risk.total > 0 && tx(`${usd(s.risk.total)} riskte`, `${usd(s.risk.total)} at risk`)].filter(Boolean).join(", ")

export function Ships({ list, groups, open, at, onOpen, onDay, onFocus }) {
  const box = useRef(null)
  const keys = (e) => {
    const all = [...box.current.querySelectorAll("button")], i = all.indexOf(document.activeElement)
    const go = { ArrowDown: () => all[(i + 1) % all.length]?.focus(), ArrowUp: () => all[(i - 1 + all.length) % all.length]?.focus(), ArrowRight: () => onDay(e.shiftKey ? 7 : 1), ArrowLeft: () => onDay(e.shiftKey ? -7 : -1) }[e.key]
    if (go) { e.preventDefault(); go() }
  }
  const row = (s) => ({ type: "button", "aria-pressed": open === s.id, "aria-label": say(s, at), onClick: () => onOpen(s.id), onFocus: (e) => { if (e.currentTarget.matches(":focus-visible")) onFocus(s.id) }, onBlur: () => onFocus(null) })
  if (!groups) return <ul ref={box} className="ty-sr" aria-label={tx("Gemiler", "Ships")} onKeyDown={keys}>{list.map((s) => <li key={s.id}><button {...row(s)}>{s.label}</button></li>)}</ul>
  const byPort = groups.some((g) => g.head)
  return (
    <ul ref={box} className="th-ships" aria-label={tx("Gemiler", "Ships")} onKeyDown={keys}>
      {groups.map((g) => (
        <li key={g.key} style={{ height: phoneRow(g) }}>
          {g.head && <h3>{g.head}</h3>}
          {g.ships.map((s) => <button key={s.id} {...row(s)}><b>{s.label}</b>{!byPort && s.stage !== "open" && <span>{s.to}</span>}<Mark s={s} /></button>)}
        </li>
      ))}
    </ul>
  )
}
/** Satırın sağı: para, süre ya da işin kısa işareti */
function Mark({ s }) {
  const n = s.handled ? null : s.needs[0]
  if (s.risk.total > 0) return <em data-tone={s.clock.over ? "bad" : "warn"}>{usd(s.risk.total)}</em>
  return n ? <em data-tone="need">{n.text}</em> : null
}
