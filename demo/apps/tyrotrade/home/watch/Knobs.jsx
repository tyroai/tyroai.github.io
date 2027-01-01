// Rıhtım sırası elde: geminin limana indiği yerden tut, öne ya da arkaya çek. Alev anında kısalır, rakam kurtarılanı söyler.
import { useRef } from "react"
import { hideTip, money } from "@tyro/ui"
import { fmtDay } from "../state/time.js"
import { tx } from "../state/words.js"

const usd = (v) => money(v, "USD"), cost = (ships, port) => ships.filter((s) => s.to === port && s.stage === "wait").reduce((a, s) => a + s.risk.total, 0)

export function Knobs({ ids, byId, shown, dom, scene, trial, onTry, onDone, phone }) {
  const hold = useRef(null)
  /** Yeni sıra: çekilen gemi, ötekilerin rıhtım sürelerinin ortasını geçince yer değiştirir */
  const order = (s, t) => { const rest = s.line.ids.filter((x) => x !== s.id), k = rest.filter((x) => (byId[x].berthAt + byId[x].doneAt) / 2 < t).length; return [...rest.slice(0, k), s.id, ...rest.slice(k)] }
  const same = (s, next) => next.join() === s.line.ids.join()
  const end = (e, keep) => {
    const h = hold.current; if (!h) return
    hold.current = null; e.currentTarget.style.removeProperty("--pull"); delete e.currentTarget.dataset.held
    if (keep && !same(h.s, h.next)) onDone(h.s, h.next)
    onTry(null)
  }
  const nudge = (s, d) => { const i = s.line.ids.indexOf(s.id), j = i + d; if (j < 0 || j >= s.line.ids.length) return; const next = s.line.ids.filter((x) => x !== s.id); next.splice(j, 0, s.id); onDone(s, next) }
  return ids.map((id) => {
    const s = byId[id], now = hold.current?.s.id === id && trial, gain = now ? cost(Object.values(byId).filter((x, i, a) => a.indexOf(x) === i), s.to) - cost(shown.ships, s.to) : 0
    return (
      <button key={id} ref={(el) => { dom.current[id] = el }} type="button" className="th-knob" data-first={s.line.pos === 1 || undefined} data-phone={phone || undefined} aria-label={tx(`${s.label}, rıhtım sırası ${s.line.pos}/${s.line.of}, ${fmtDay(s.berthAt)}. Sol ve sağ ok değiştirir.`, `Berth slot of ${s.label}, ${s.line.pos} of ${s.line.of}, ${fmtDay(s.berthAt)}. Left and right arrows change it.`)} data-tip={tx(`Sırayı değiştirmek için çek, ${s.line.pos}/${s.line.of}`, `Drag to change berth, ${s.line.pos} of ${s.line.of}`)}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); hideTip(); hold.current = { s, x: e.clientX, left: scene.current.xAt(s.berthAt), next: s.line.ids }; e.currentTarget.dataset.held = "" }}
        onPointerMove={(e) => { const h = hold.current; if (!h) return; const d = e.clientX - h.x, next = order(h.s, scene.current.timeAt(h.left + d)); const had = h.next; h.next = next; if (next.join() !== had.join() || !trial) onTry({ port: h.s.to, ids: next }) }}
        onPointerUp={(e) => end(e, true)} onPointerCancel={(e) => end(e, false)}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") { e.preventDefault(); nudge(s, -1) } else if (e.key === "ArrowRight") { e.preventDefault(); nudge(s, 1) } else if (e.key === "Escape" && hold.current) { e.stopPropagation(); e.preventDefault(); end(e, false) } }}>
        <i />
        {now && !same(s, hold.current.next) && <output data-tone={gain > 0 ? "good" : "bad"}>{gain > 0 ? tx(`${usd(gain)} kurtarır`, `Saves ${usd(gain)}`) : gain < 0 ? tx(`${usd(-gain)} kaybettirir`, `Costs ${usd(-gain)}`) : tx("Fark yok", "No change")}</output>}
      </button>
    )
  })
}
