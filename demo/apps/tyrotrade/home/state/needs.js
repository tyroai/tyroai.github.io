// "Hangi gemi şimdi beni istiyor?": her geminin bekleyen işleri, aciliyet sırasıyla. Etiketler en çok 4 sözcük.
import { DAY, HOUR, dayStart, fmtDay, fmtSpan } from "./time.js"
import { days, tx } from "./words.js"

/**
 * { id, kind, rank, by, perDay, usd, text, act }
 * kind: demurrage · clock · laycan · eta · vessel · document   act: önerilen karar (bkz. decisions.js)
 */
export function needsOf(s, now) {
  const out = [], today = dayStart(now), c = s.clock
  const put = (kind, rank, by, text, act, more) => out.push({ id: `${s.id}:${kind}`, ship: s.id, kind, rank, by, text, act, perDay: 0, usd: 0, ...more })
  const front = s.line && s.line.pos > 1
  if (s.stage === "open") {
    const left = Math.round((s.laycan.from - today) / DAY)
    put("vessel", 400 - left, s.laycan.from, tx(`Gemisi yok, laycan ${fmtDay(s.laycan.from)}`, `No vessel, laycan ${fmtDay(s.laycan.from)}`), "nameVessel")
    return out
  }
  if (["wait", "berth"].includes(s.stage) && c?.over) put("demurrage", 1000 + c.rate / 1000, c.due, tx(`Demurajda, ${fmtSpan(now - c.due)}`, `On demurrage ${fmtSpan(now - c.due)}`), front ? "moveBerth" : "nudge", { perDay: c.rate, usd: s.risk.total })
  else if (s.stage === "wait" && c && c.leftH <= 96 && s.risk.toCome > 0) put("clock", 800 - c.leftH, c.due, tx(`Kalan süre ${fmtSpan(c.leftH * HOUR)}`, `${fmtSpan(c.leftH * HOUR)} of laytime left`), "nudge", { perDay: c.rate, usd: s.risk.toCome })
  const late = s.laycan && Math.round((s.loadEta - dayStart(s.laycan.to)) / DAY)
  if (s.stage === "booked" && s.laycan && s.loadEta > s.laycan.to) put("laycan", 600, s.laycan.to, tx(`Laycan'ı ${days(late)} kaçırıyor`, `Misses laycan by ${days(late)}`), "extendLaycan")
  if (s.report && !s.report.accepted) put("eta", 500, s.report.on + DAY, tx(`Varış ${days(s.report.days)} kaydı`, `ETA slips ${days(s.report.days)}`), "acceptEta")
  const doc = s.docs.find((d) => d.status === "missing" || d.status === "draft")
  if (doc && !out.length && s.eta - now < 8 * DAY) put("document", 300, s.eta, tx(`${doc.name} taslakta`, `${doc.name} in draft`), "nudge")
  return out
}

/** Bütün filonun sırası: önce en acil. Ele alınmış (handled) gemiler sonda değil, listede yok. */
export const rankNeeds = (ships) => ships.filter((s) => !s.handled).flatMap((s) => s.needs).sort((a, b) => b.rank - a.rank)
