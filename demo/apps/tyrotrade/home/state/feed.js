// Zamana düşen olaylar: dünden beri değişenler ve önümüzdeki günler.
import { DAY, HOUR, dayStart, fmtDay } from "./time.js"

/** Dünden beri (24 saat; gece yarısı geçişleri dün sayılır). { id, ship, kind, at, text } en yeni üstte */
export function changesOf(ships, now) {
  const out = [], today = dayStart(now), from = today - DAY
  for (const s of ships) {
    const put = (kind, at, text) => { if (at >= from && at <= now) out.push({ id: `${s.id}:${kind}`, ship: s.id, kind, at, text }) }
    if (s.report) put("eta", s.report.on, `ETA moved ${s.report.days} days to ${fmtDay(s.report.eta)}`)
    if (s.clock?.over) put("demurrage", s.clock.due, "Went on demurrage")
    if (s.stage === "berth") put("berth", s.berthAt + 6 * HOUR, `Berthed in ${s.to}`)
    if (s.stage === "wait") put("arrived", s.notice, `Arrived off ${s.to}`)
    if (s.stage === "done") put("done", s.doneAt, `Finished in ${s.to}`)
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
    if (["sea", "load", "booked"].includes(s.stage)) put("arrive", s.notice, `Arrives ${s.to}`)
    if (s.stage === "wait" || (s.stage === "sea" && s.berthAt < end)) put("berth", s.berthAt + 6 * HOUR, `Berths in ${s.to}`)
    if (s.stage === "berth" || s.stage === "wait") put("finish", s.doneAt, `Finishes in ${s.to}`)
    if (s.clock && !s.clock.over && s.risk.toCome > 0) put("demurrage", s.clock.due, "Demurrage starts", true)
    if (s.laycan) { put("laycan", s.laycan.from, "Laycan opens", s.stage === "open"); put("laycanEnd", s.laycan.to, "Laycan closes", s.loadEta > s.laycan.to) }
    if (s.stage === "booked") put("loading", s.ld, `Loads in ${s.from}`)
    if (s.stage === "load") put("loading", s.bl, `Leaves ${s.from}`)
    for (const o of s.offers ?? []) if (o.best && o.open) put("offer", o.until, `${o.label} offer ends`)
    const d = s.docs.find((x) => x.status === "draft" || x.status === "missing")
    if (d && s.stage === "sea") put("document", s.eta - DAY, `${d.name} needed`, true)
  }
  return out.sort((a, b) => a.at - b.at)
}
