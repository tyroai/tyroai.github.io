// Bir geminin yolu: çizilecek parçalar, belirsizlik yelpazesi ve "şu anda nerede" sorusu.
import { DAY, HOUR } from "./time.js"
import { tx, word } from "./words.js"
const sails = (s) => s.mode === "ship"

/** Parçalar: kind queue·load·sail·canal·wait·discharge·burn·leave. `burn`: demuraj işleyen süre (working: boşaltırken). */
function segments(s) {
  const out = [], put = (kind, t0, t1, s0, s1, place, more) => { if (t1 > t0) out.push({ kind, t0, t1, s0, s1, place, ...more }) }
  const due = s.clock?.due ?? Infinity
  // Süre dolunca parça ikiye ayrılır: öncesi bekleme ya da iş, sonrası yanan
  const split = (kind, t0, t1, y, place, more) => {
    const cut = Math.min(t1, Math.max(t0, due))
    put(kind, t0, cut, y, y, place, more)
    put("burn", cut, t1, y, y, place, { ...more, working: kind === "discharge", usd: ((t1 - cut) / DAY) * (s.clock?.rate ?? 0) })
  }
  put("queue", s.loadEta, s.ld, 0, 0, s.from)
  put("load", s.ld, s.bl, 0, 0, s.from)
  const { gate, sea } = s.way, T = s.notice - s.bl, leg = (a, b) => tx(`${a} → ${b}`, `${a} to ${b}`)
  const g0 = s.bl + gate.frac * T, g1 = g0 + gate.days * DAY, m0 = Math.max(g1 + HOUR, s.bl + sea.frac * T), m1 = m0 + sea.days * DAY
  put("sail", s.bl, g0, 0, 1, leg(s.from, gate.name))
  put("canal", g0, g1, 1, 1, gate.name)
  put("sail", g1, m0, 1, 2, leg(gate.name, sea.name))
  put("canal", m0, m1, 2, 2, sea.name)
  put("sail", m1, s.notice, 2, 3, leg(sea.name, s.at))
  const in0 = Math.max(s.notice, s.berthAt), in1 = in0 + 6 * HOUR
  split("wait", s.notice, in0, 3, sails(s) ? tx(`${s.to} demir yeri`, `${s.to} anchorage`) : s.at, { hold: s.hold })
  // Gemi dışında serbest kalan yük kapıya yürür; o sırada bedel işlemez
  if (!sails(s)) { put("deliver", in0, s.doneAt, 4, 5, s.at === s.to ? s.to : leg(s.at, s.to)); return out }
  put("berthing", in0, in1, 3, 4, s.to)
  split("discharge", in1, s.doneAt, 4, s.to)
  put("leave", s.doneAt, s.doneAt + 12 * HOUR, 4, 5, s.to)
  return out
}

export function track(s, now) {
  const segs = segments(s)
  const t0 = segs[0].t0, t1 = segs[segs.length - 1].t1
  const sailH = segs.filter((x) => x.kind === "sail").reduce((a, x) => a + x.t1 - x.t0, 0) / HOUR
  const knots = s.way.nm && sailH ? Math.round((s.way.nm / sailH) * 10) / 10 : null
  // Yelpaze: şimdiden sonraki her durak için en erken ve en geç an
  const waiting = s.stage === "wait"
  const early = waiting ? -0.5 * DAY : s.range.early - s.notice, late = waiting ? (0.6 + 0.18 * Math.max(0, (s.berthAt - now) / DAY)) * DAY : s.range.late - s.notice
  const goal = waiting ? s.berthAt : s.notice
  const open = ["berth", "done"].includes(s.stage)
  const fan = open ? [] : [{ t: now, lo: now, hi: now, s: posAt(segs, now).s }, ...segs.filter((x) => x.t1 > now).map((x) => {
    const k = Math.sqrt(Math.min(1, Math.max(0, (x.t1 - now) / Math.max(HOUR, goal - now))))
    return { t: x.t1, lo: Math.max(now, x.t1 + early * k), hi: x.t1 + late * k, s: x.s1 }
  })]
  return { segs, t0, t1, knots, fan, here: posAt(segs, now, knots) }
}

/** t anında gemi: durak (0…5), parça, yer, hız. Yola çıkmadıysa `before`, bittiyse `after`. */
export function posAt(segs, t, knots) {
  const first = segs[0], last = segs[segs.length - 1]
  if (t <= first.t0) return { s: first.s0, seg: first, place: first.place, knots: 0, before: true }
  if (t >= last.t1) return { s: last.s1, seg: last, place: last.place, knots: 0, after: true }
  const seg = segs.find((x) => t >= x.t0 && t < x.t1) ?? last
  const p = (t - seg.t0) / (seg.t1 - seg.t0)
  return { s: seg.s0 + (seg.s1 - seg.s0) * p, seg, place: seg.place, knots: seg.kind === "sail" ? knots ?? null : 0 }
}

const DOCS = {
  ship: ["Bill of lading", "Insurance", "Certificate of origin", "Quality certificate", "Weight certificate", "Discharge report"],
  box: ["Bill of lading", "Insurance", "Certificate of origin", "Quality certificate", "Packing list", "Delivery receipt"],
  truck: ["CMR waybill", "Insurance", "Certificate of origin", "Export declaration", "Packing list", "Delivery receipt"],
  rail: ["Rail waybill", "Insurance", "Certificate of origin", "Export declaration", "Packing list", "Delivery receipt"],
  air: ["Air waybill", "Insurance", "Certificate of origin", "Export declaration", "Packing list", "Delivery receipt"],
}
/** Altı belge: durum approved·draft·missing·later, `at` onay ya da beklenen gün. name ekranda, en mektupta. */
export function docsOf(s, now) {
  const k = sails(s) || s.mode === "box" ? 3 * DAY : 0, due = [s.bl, s.bl, s.bl + k, s.bl + k, s.bl + k, s.doneAt + (sails(s) ? DAY : 0)]
  return DOCS[s.mode].map((en, i) => {
    const fixed = s.stage === "done" ? null : s.call.docs?.[en]
    return { name: word(en), en, status: due[i] > now ? "later" : fixed ?? "approved", at: due[i], blocks: s.hold?.kind === "Documents" && fixed === "missing" }
  })
}
