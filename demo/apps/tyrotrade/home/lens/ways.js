// Olay yerindeki çıkış yolları: her biri gerçek bir karar (decisions.js), kazancı sahnenin kendi hesabından. Panel yalnız bunu çizer.
import { money } from "@tyro/ui"
import { bestBerth } from "../state/model.js"
import { markHandled, moveBerth, nudge, sent } from "../state/decisions.js"
import { draftFor } from "../state/drafts.js"
import { modeOf, sails } from "../state/modes.js"
import { DAY, fmtDay } from "../state/time.js"
import { days as span, tx } from "../state/words.js"

const usd = (v) => money(v, "USD")
/** Bugün serbest kalırsa yanmayacak para: kalan bekleme günü × günlük bedel */
export const spareable = (w, s) => (s.clock ? Math.max(0, ((s.berthAt - Math.max(w.now, s.clock.due)) / DAY) * s.clock.rate) : 0)
/** [{ id, act: sahne (go, ask, null), name, note, gain (eksi: kurtarır, artı: yanar), cta, run, done, tip: rakamın açılımı }] · ilk sıradaki öneri */
export function waysOut(w, s) {
  const out = [], swap = bestBerth(w, s), W = modeOf(s), spare = spareable(w, s)
  if (swap) {
    const me = swap.ships.find((x) => x.id === s.id), after = swap.ids[swap.ids.indexOf(s.id) + 1], n = Math.round((me.from - me.to) / DAY), other = w.byId[after]?.label
    out.push({ id: "swap", act: "go", name: other ? tx(`${other} beklesin`, `Berth before ${other}`) : tx("Sırada öne al", "Move up the line"), note: tx(`${span(n)} erken, ${fmtDay(me.to)} yanaşır`, `${span(n)} sooner, on ${fmtDay(me.to)}`), gain: -swap.saving, tip: swap.ships.filter((x) => Math.abs(x.was - x.will) > 1).map((x) => (x.will < x.was ? tx(`${x.label} ${usd(x.was - x.will)} kurtarır`, `${x.label} saves ${usd(x.was - x.will)}`) : tx(`${x.label} ${usd(x.will - x.was)} yakar`, `${x.label} burns ${usd(x.will - x.was)}`))).join(", "), cta: tx("Öne al", "Move her up"), run: () => moveBerth(s.to, swap.ids, s), done: tx(`${fmtDay(me.to)} yanaşır, ${usd(swap.saving)} kurtuldu`, `Berths ${fmtDay(me.to)}, ${usd(swap.saving)} saved`), at: me.to })
  }
  const letter = (kind, name, best) => { const d = draftFor(s, kind); out.push({ id: kind, act: "ask", asked: s.nudged?.kind === kind, name, note: best && spare > 0 ? tx(`${d.to}, bugün çözülürse`, `${d.to}, if solved today`) : d.to, gain: best && spare > 0 ? -spare : null, cta: tx("Mektubu gönder", "Send the letter"), run: () => nudge(s, d), done: sent(d) }) }
  if (s.hold?.kind === "Documents") letter("document", tx("Belgeyi iste", "Ask for the document"), true)
  letter("agent", W.nudge, !out.length)
  out.push({ id: "wait", act: null, name: tx("Bekle", "Wait"), note: sails(s) ? tx(`${fmtDay(s.berthAt)} yanaşır`, `Berths ${fmtDay(s.berthAt)}`) : tx(`${fmtDay(s.berthAt)} serbest kalır`, `Released ${fmtDay(s.berthAt)}`), gain: s.risk.toCome || null, cta: tx("Beklemeyi seç", "Choose to wait"), run: () => markHandled(s), done: tx("Beklemeye bırakıldı", "Left to wait") })
  return out
}
