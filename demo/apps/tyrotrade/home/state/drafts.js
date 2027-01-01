// Hazır taslaklar: kime, hangi konuda, hangi cümlelerle. Kullanıcı düzenler, `nudge` gönderilmiş sayar.
// Mektuplar her dilde İngilizcedir: alıcılar yabancı acente, armatör ve broker.
import { money, setLocale } from "@tyro/ui"
import { fmtDay, fmtSpan, fmtTime, fmtTons, HOUR } from "./time.js"
import { modeOf, sails } from "./modes.js"
import { inEnglish, lang, word } from "./words.js"

const KINDS = { agent: "Berth", document: "Document", despatch: "Despatch claim", owner: "Vessel dates", broker: "Vessel wanted" }
const LAND = { ...KINDS, agent: "Release", owner: "Loading dates", broker: "Carrier wanted" }

/** Gemi için en uygun taslak türü */
export const draftKind = (s) => (s.hold?.kind === "Documents" || s.needs[0]?.kind === "document" ? "document" : s.stage === "open" ? "broker" : s.stage === "booked" ? "owner" : s.despatch ? "despatch" : "agent")

/** { kind, topic, to, firm, mail, subject, lines[] }. `to` ekrandaki ad, gerisi mektubun kendisi. */
export function draftFor(s, kind = draftKind(s)) {
  const was = lang()
  setLocale("en")
  try { const d = inEnglish(() => write(s, kind)); return { ...d, to: word(d.to) } } finally { setLocale(was) }
}

function write(s, kind) {
  const a = kind === "owner" ? { name: s.owner, firm: s.owner, mail: sails(s) ? "chartering@owner.example" : "bookings@carrier.example" } : kind === "broker" ? sails(s) ? { name: "Chartering desk", firm: "Northquay Brokers", mail: "fixing@northquay.example" } : { name: "Booking desk", firm: "Northquay Forwarding", mail: "booking@northquay.example" } : s.agent
  const usd = (v) => money(v, "USD")
  const doc = s.docs.find((d) => d.status === "missing" || d.status === "draft")
  const c = s.clock, W = modeOf(s), topic = (sails(s) ? KINDS : LAND)[kind]
  const lines = {
    agent: !sails(s) ? [
      s.stage === "wait" ? `${s.label} has been at ${s.at} since ${fmtTime(s.notice)}.` : `${s.label} is due at ${s.at} on ${fmtDay(s.eta)}.`,
      c?.over ? `The free time ran out on ${fmtTime(c.due)}. We now pay ${usd(c.rate)} a day.` : c ? `The free time ends on ${fmtTime(c.due)}.` : null,
      "Please confirm the release time today.",
    ] : [
      s.stage === "wait" ? `${s.label} has been at ${s.to} anchorage since ${fmtTime(s.notice)}.` : `${s.label} is due at ${s.to} on ${fmtDay(s.eta)}.`,
      c?.over ? `She is ${fmtSpan((c.leftH) * HOUR)} over laytime at ${usd(c.rate)} a day.` : c ? `Her laytime runs out on ${fmtTime(c.due)}.` : null,
      "Please confirm the earliest berth time today.",
    ],
    document: [`${doc?.en ?? "A document"} for ${s.label} is still ${doc?.status === "missing" ? "missing" : "in draft"}.`, `${usd(s.unpaid)} is waiting on it.`, "Please send the final copy today."],
    despatch: [`${s.label} finishes ${fmtSpan((s.despatch?.hours ?? 0) * HOUR)} inside her laytime.`, `We claim despatch of ${usd(s.despatch?.usd ?? 0)}.`, "The time sheet is attached."],
    broker: [`We need a ${sails(s) ? "vessel" : W.one.toLowerCase()} for ${fmtTons(s.tons)} of ${s.cargo.toLowerCase()}, ${s.from} to ${s.to}.`, s.laycan ? `${W.Window} ${fmtDay(s.laycan.from)} to ${fmtDay(s.laycan.to)}.` : null, "Please send your best offers today."],
    owner: [`${s.label} reaches ${s.from} on ${fmtDay(s.loadEta)}.`, s.laycan ? `The ${W.window} closes on ${fmtDay(s.laycan.to)}.` : null, "Please confirm the dates or offer a replacement today."],
  }[kind].filter(Boolean)
  return { kind, topic, to: a.name, firm: a.firm, mail: a.mail, subject: `${s.label}: ${topic.toLowerCase()}`, lines }
}
