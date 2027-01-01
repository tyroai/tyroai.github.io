// Zamana düşen olaylar: dünden beri değişenler ve önümüzdeki günler.
import { DAY, HOUR, dayStart, fmtDay } from "./time.js"
import { days as span, tx } from "./words.js"

/** Dünden beri (24 saat; gece yarısı geçişleri dün sayılır). { id, ship, kind, at, text } en yeni üstte */
export function changesOf(ships, now) {
  const out = [], today = dayStart(now), from = today - DAY
  for (const s of ships) {
    const put = (kind, at, text) => { if (at >= from && at <= now) out.push({ id: `${s.id}:${kind}`, ship: s.id, kind, at, text }) }
    if (s.report) put("eta", s.report.on, tx(`Varış ${span(s.report.days)} kaydı, ${fmtDay(s.report.eta)}`, `ETA moved ${span(s.report.days)} to ${fmtDay(s.report.eta)}`))
    if (s.clock?.over) put("demurrage", s.clock.due, tx("Demuraja girdi", "Went on demurrage"))
    if (s.stage === "berth") put("berth", s.berthAt + 6 * HOUR, tx(`${s.to} rıhtımına yanaştı`, `Berthed in ${s.to}`))
    if (s.stage === "wait") put("arrived", s.notice, tx(`${s.to} limanına vardı`, `Arrived off ${s.to}`))
    if (s.stage === "done") put("done", s.doneAt, tx(`${s.to} limanında bitti`, `Finished in ${s.to}`))
  }
  return out.sort((a, b) => b.at - a.at)
}

/**
 * Önümüzdeki `days` gün: { id, ship, kind, at, day, text, warn }
 * kind: arrive · berth · finish · demurrage · laycan · laycanEnd · loading · document · offer
 */
export function upcoming(ships, now, days = 10) {
  const out = [], today = dayStart(now), end = today + days * DAY
  for (const s of ships) {
    const put = (kind, at, text, warn = false) => { if (at >= now - 12 * HOUR && at >= today && at < end) out.push({ id: `${s.id}:${kind}`, ship: s.id, kind, at, day: dayStart(at), text, warn }) }
    if (["sea", "load", "booked"].includes(s.stage)) put("arrive", s.notice, tx(`${s.to} limanına varır`, `Arrives ${s.to}`))
    if (s.stage === "wait" || (s.stage === "sea" && s.berthAt < end)) put("berth", s.berthAt + 6 * HOUR, tx(`${s.to} rıhtımına yanaşır`, `Berths in ${s.to}`))
    if (s.stage === "berth" || s.stage === "wait") put("finish", s.doneAt, tx(`${s.to} limanında biter`, `Finishes in ${s.to}`))
    if (s.clock && !s.clock.over && s.risk.toCome > 0) put("demurrage", s.clock.due, tx("Demuraj başlar", "Demurrage starts"), true)
    if (s.laycan) { put("laycan", s.laycan.from, tx("Laycan açılır", "Laycan opens"), s.stage === "open"); put("laycanEnd", s.laycan.to, tx("Laycan kapanır", "Laycan closes"), s.loadEta > s.laycan.to) }
    if (s.stage === "booked") put("loading", s.ld, tx(`${s.from} limanında yükler`, `Loads in ${s.from}`))
    if (s.stage === "load") put("loading", s.bl, tx(`${s.from} limanından kalkar`, `Leaves ${s.from}`))
    for (const o of s.offers ?? []) if (o.best && o.open) put("offer", o.until, tx(`${o.label} teklifi biter`, `${o.label} offer ends`))
    const d = s.docs.find((x) => x.status === "draft" || x.status === "missing")
    if (d && s.stage === "sea") put("document", s.eta - DAY, tx(`${d.name} gerekli`, `${d.name} needed`), true)
  }
  return out.sort((a, b) => a.at - b.at)
}
