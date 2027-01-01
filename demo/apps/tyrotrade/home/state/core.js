// Sefer satırlarından tek sevkiyat listesi: gemi, konteyner, tır, tren, hava (saf hesap, React yok). Anasayfa da sohbet asistanı da bunu kullanır.
import { dayMs, tradeWorld } from "@/lib/fixtures/demoTrade"
import { agentOf, laytime, wayOf } from "@/lib/fixtures/fleet"
import { DAY, HOUR, dayStart, isoOf, ms, nice } from "./time.js"
import { modeOf } from "./modes.js"
import { needsOf } from "./needs.js"
import { docsOf, track } from "./track.js"
import { tx, word } from "./words.js"

/** Dikey duraklar: çizimin y ekseni (0…5) */
export const STATIONS = ["load", "gate", "sea", "anchorage", "berth", "done"]

let world = null
/** Seferin kurgusal eki (liman çağrısı, süre, teklif): sefer numarası → meta */
export function metas() {
  world ??= new Map(tradeWorld().leaves.map((v) => [v.meta.projid, v.meta]))
  return world
}

const slips = {}
/** Geçmiş varışların plandan sapması (gün), küçükten büyüğe. Gemilerin varış aralığı yalnız gemilerden çıkar; `all`: bütün türler */
export function slipHistory(all = false) {
  slips[all] ??= tradeWorld().voyages.filter((v) => v.meta.arrival <= dayMs(0) && !v.meta.call?.parcel && (all || !v.meta.call?.mode)).map((v) => (v.meta.arrival - (v.meta.blDate + v.meta.transit * DAY)) / DAY).sort((a, b) => a - b)
  return slips[all]
}
const quantile = (list, q) => list[Math.round((list.length - 1) * q)] ?? 0

const add = (list, f) => list.reduce((a, x) => a + (f(x) ?? 0), 0)
const desk = (a) => ({ ...a, name: word(a.name) })
/** Durakların payı beklenen yere kadarki yola göredir */
const named = (way, share) => ({ ...way, nm: way.nm * share, gate: { ...way.gate, frac: way.gate.frac / share, name: word(way.gate.name) }, sea: { ...way.sea, frac: way.sea.frac / share, name: word(way.sea.name) } })

/** Aynı geminin partilerini birleştirir ve adımlarını tek takvime koyar. */
function shell(legs, d, today) {
  const [a] = legs, m = metas().get(a.no), id = m.ship, call = m.call ?? {}, mode = call.mode ?? "ship", ship = mode === "ship"
  // Gemi dışında yük sınırda bekleyebilir: `at` beklenen yer, `share` oraya kadarki yolun payı
  const [stop, share] = call.gate ?? [a.to, 1]
  const loadEta = ms(a.dates[0]) ?? m.ld - 2 * DAY
  const ld = ms(a.dates[2]) ?? loadEta + 2 * DAY
  const loadEnd = ms(a.dates[3]) ?? ld + m.loadDays * DAY
  const bl = ms(a.dates[4]) ?? loadEnd + (ship ? DAY : 0)
  const eta = ms(a.dates[5]) ?? bl + m.transit * DAY
  const berthed = ms(a.dates[7]), finished = ms(a.dates[8])
  const stage = !a.vessel ? "open" : ld > today ? "booked" : bl > today ? "load" : eta > today ? "sea" : !berthed ? "wait" : !finished ? "berth" : "done"
  const extra = d.laycan?.[id]?.days ?? 0
  return {
    id, mode, at: stop, share, units: call.units ?? 1, nos: legs.map((l) => l.no), name: a.vessel, label: a.vessel ? (ship ? nice(a.vessel) : a.vessel) : tx(`${word(nice(a.product))} → ${a.to}`, `${nice(a.product)} to ${a.to}`), stage,
    from: a.from, to: a.to, segment: a.segment, cargo: nice(a.product), tons: add(legs, (l) => l.tons), seller: nice(m.seller), owner: nice(d.vessel?.[id]?.owner ?? m.owner) || null,
    parcels: legs.map((l) => ({ no: l.no, buyer: nice(metas().get(l.no).buyer), tons: l.tons, balance: l.payUsd ?? 0 })),
    loadEta, ld, loadEnd, bl, eta, berthed, finished, dischDays: m.dischDays, transit: m.transit,
    notice: eta + (call.hour ?? 0) * HOUR, hour: call.hour ?? 0,
    hold: stage === "wait" && call.hold ? { kind: call.hold[0], text: word(call.hold[1]) } : null,
    laycan: call.laycan ? { from: dayMs(call.laycan[0]), to: dayMs(call.laycan[1] + extra) + DAY - HOUR, extended: extra } : null,
    agent: desk(agentOf(ship && a.vessel && ld > today ? a.from : stop, mode)), way: named(wayOf(a.from, a.to, call.way), share), meta: m, call, legs,
  }
}

/** Gemi dışında sıra yok: kayıtlı gün serbest kalır, yoksa varıştan bir gün sonra */
function release(s, today) {
  s.berthAt = s.berthed ?? (s.stage === "wait" && s.call.berth != null ? dayMs(s.call.berth) : s.eta + DAY)
  s.doneAt = s.finished ?? Math.max(s.berthed ? today + DAY : 0, s.berthAt + s.dischDays * DAY)
}
/** Rıhtım sırası: limana göre, tek rıhtım. Karar sırayı değiştirdiyse gemiler arka arkaya yeni sırada yanaşır. */
function lineUp(ships, d, today) {
  const ports = {}
  for (const s of ships) {
    if (s.berthed) { s.berthAt = s.berthed; s.doneAt = s.finished ?? Math.max(today + DAY, s.berthed + s.dischDays * DAY) } else (ports[s.to] ??= []).push(s)
  }
  for (const [port, list] of Object.entries(ports)) {
    const asked = d.berth?.[port] ?? []
    const plan = (s) => (s.stage === "wait" && s.call.berth != null ? dayMs(s.call.berth) : s.eta + DAY) // Henüz varmayan gemi: varıştan bir gün sonra
    const place = (s) => { const k = asked.indexOf(s.id); return k < 0 ? 99 : k }
    list.sort((a, b) => place(a) - place(b) || plan(a) - plan(b))
    const waiting = list.filter((s) => s.stage === "wait")
    let free = Math.max(0, ...ships.filter((s) => s.to === port && s.stage === "berth").map((s) => s.doneAt))
    if (waiting.length) free = Math.max(free, Math.min(...waiting.map(plan)))
    for (const s of list) {
      const moved = asked.includes(s.id)
      s.berthAt = Math.max(moved ? s.eta + DAY : plan(s), free, s.stage === "wait" && moved ? today + DAY : 0)
      s.doneAt = free = s.berthAt + s.dischDays * DAY
    }
    waiting.forEach((s) => { s.line = { port, pos: waiting.indexOf(s) + 1, of: waiting.length, ids: waiting.map((x) => x.id), moved: asked.includes(s.id) } })
  }
}

/** Varış aralığı: geçmiş sapmaların %10-%90 dilimi, kalan yola göre daralır. */
function etaRange(s, now, report) {
  if (s.eta <= now || s.stage === "done") return { early: s.notice, late: s.notice, n: 0 }
  const h = slipHistory(), left = Math.min(1, (s.eta - Math.max(now, s.bl)) / (s.transit * DAY)), k = Math.sqrt(Math.max(0.08, left))
  const loose = { open: 2, booked: 1, load: 0.5 }[s.stage] ?? 0
  // Dört günlük yolun sapması otuz günlük yolunki kadar olmaz
  const tight = s.mode === "ship" ? 1 : Math.min(1, 0.25 + s.transit / 24)
  const early = s.notice - (Math.max(0.4, -quantile(h, 0.1)) * k + loose) * tight * DAY
  const late = s.notice + (Math.max(0.6, quantile(h, 0.9)) * k + loose) * tight * DAY
  return { early: Math.max(now, early), late: report && !report.accepted ? Math.max(late, report.eta + 0.5 * DAY) : late, n: h.length }
}

function money(s, now, today) {
  const clock = s.meta.clock && { ...s.meta.clock, notice: s.notice }
  const active = s.stage !== "done"
  const at = (t) => laytime(clock, t)
  const end = s.costEnd, held = s.mode === "ship" || s.stage === "wait" // gemi dışında serbest kalan yük para yakmaz
  const soFarCalc = clock && s.eta <= today ? at(Math.min(today, end)).usd : 0
  const reported = s.legs.every((l) => l.demUsd == null) ? null : add(s.legs, (l) => (l.demUsd ?? 0) + (l.detUsd ?? 0))
  // Bugüne kadarki demuraj her zaman Vessel Ops ve Overview'un okuduğu kayıttır; hesap yalnız kayıt gelene dek konuşur
  const soFar = reported ?? soFarCalc
  const plan = clock ? at(end) : null
  const toCome = active && plan ? Math.max(0, Math.round((plan.usd - soFarCalc) * 100) / 100) : 0
  const live = clock ? at(Math.max(s.notice, Math.min(now, end))) : null
  return {
    clock: clock && {
      tons: clock.tons, perDay: clock.perDay, rate: clock.rate, except: clock.except, notice: s.notice, start: plan.start, due: plan.due,
      allowedH: plan.allowedH, usedH: s.notice <= now ? live.usedH : 0, leftH: (plan.due - now) / HOUR, over: held && now > plan.due && s.notice <= now,
      planUsedH: plan.usedH, planOverH: plan.overH, planSavedH: plan.savedH,
    },
    risk: { soFar: active ? soFar : 0, toCome, total: (active ? soFar : 0) + toCome, perDay: active && held && clock && s.eta <= today && now > plan.due ? clock.rate : 0, settled: active ? 0 : soFar },
    despatch: s.mode === "ship" && plan && plan.savedH > 0 && ["berth", "done"].includes(s.stage) ? { usd: plan.despatchUsd, hours: plan.savedH } : null,
  }
}

function profit(s) {
  const est = s.legs.map((l) => l.est).filter(Boolean)
  if (!est.length) return null
  const costs = {}
  for (const l of s.legs) for (const c of l.costs ?? []) costs[c.name] = (costs[c.name] ?? 0) + c.totalUsd
  const pl = add(est, (e) => e.pl)
  return { sales: add(est, (e) => e.salesUsd), purchase: add(est, (e) => e.purchaseUsd), costs: Object.entries(costs).map(([name, usd]) => ({ name, usd })).sort((a, b) => b.usd - a.usd), est: pl, demurrage: s.risk.soFar, after: pl - s.risk.soFar, atPlan: pl - s.risk.total }
}

function etaNews(s, d, now) {
  const r = s.call.report, done = d.eta?.[s.id]
  const first = s.bl + s.transit * DAY, h = s.hour * HOUR
  const log = s.stage === "open" ? [] : [{ on: Math.min(now, s.bl), eta: first + h, why: s.bl <= now ? word(modeOf(s).paper) : "Plan", by: "Plan" }]
  const report = r && s.stage === "sea" ? { eta: dayMs(s.call.arr + r.days) + s.hour * HOUR, days: r.days, on: now - r.hoursAgo * HOUR, why: word(r.why), by: s.agent.name, accepted: !!done } : null
  if (!report && s.eta !== first && s.bl <= now) log.push({ on: Math.min(now, Math.max(s.bl + DAY, s.eta - 3 * DAY)), eta: s.notice, why: word(s.mode === "ship" || s.mode === "box" ? "Weather and current" : "Traffic on the way"), by: s.agent.name })
  if (report) log.push({ on: report.on, eta: report.eta, why: report.why, by: report.by, pending: !done })
  return { report, etaLog: log, slip: Math.round((s.eta - first) / DAY) }
}

function offersOf(s, now, today) {
  if (!s.call.offers) return null
  const list = s.call.offers.map(([name, owner, delta, arrives, hours]) => {
    const at = dayMs(arrives)
    return { name, label: s.mode === "ship" ? nice(name) : name, owner, delta, usdPerT: Math.round((s.meta.freight + delta) * 100) / 100, deltaUsd: Math.round(delta * s.meta.qtyT), loadEta: at, eta: at + ((s.mode === "ship" ? 3 : 0) + s.meta.loadDays + s.transit) * DAY, fits: !s.laycan || at <= s.laycan.to, until: today + 9 * HOUR + hours * HOUR, open: today + 9 * HOUR + hours * HOUR > now }
  })
  const best = list.filter((o) => o.fits && o.open).sort((a, b) => a.delta - b.delta)[0]
  return list.map((o) => ({ ...o, best: o === best }))
}

/** legs: sefer satırları (bkz. KONTRAT.md) · d: kararlar · now: duvar saati ms */
export function buildShips(legs, d = {}, now) {
  const today = dayStart(now), groups = new Map()
  for (const l of legs) {
    const m = metas().get(l.no)
    if (!m?.call) continue // Penceresi çoktan geçmiş sefer: liman çağrısı yok
    groups.set(m.ship, [...(groups.get(m.ship) ?? []), l])
  }
  const ships = [...groups.values()].map((g) => shell(g.sort((a, b) => a.no.localeCompare(b.no)), d, today))
  for (const s of ships) if (s.mode !== "ship") release(s, today)
  lineUp(ships.filter((s) => s.mode === "ship"), d, today)
  // Bedel gemide boşaltma bitince, ötekilerde yük serbest kalınca durur
  for (const s of ships) s.costEnd = s.mode === "ship" ? s.doneAt : s.berthAt
  return ships.map((s) => {
    const news = etaNews(s, d, now)
    Object.assign(s, news, money(s, now, today))
    s.range = etaRange(s, now, news.report)
    s.pl = profit(s)
    s.unpaid = add(s.legs, (l) => l.payUsd)
    s.docs = docsOf(s, now)
    s.payment = { balance: s.unpaid, billed: ms(s.legs[0].docDate), heldBy: s.docs.find((x) => x.status === "missing" || x.status === "draft")?.name ?? null }
    s.offers = offersOf(s, now, today)
    s.waitDays = s.stage === "wait" ? Math.round((today - s.eta) / DAY) : 0
    Object.assign(s, { handled: d.handled?.[s.id] ?? null, nudged: d.nudge?.[s.id] ?? null, named: d.vessel?.[s.id] ?? null })
    Object.assign(s, track(s, now))
    s.needs = needsOf(s, now)
    return s
  }).sort((a, b) => a.ld - b.ld || a.id.localeCompare(b.id))
}

/** Asistan için: aynı seferler doğrudan kurgusal dünyadan (ekran açılmadan da cevap verebilsin). */
export function worldLegs() {
  const day = (v) => (v ? isoOf(Date.parse(v) + 3 * HOUR) : null)
  const usd = (t) => Number(/^(?:Detention )?([\d.]+) USD/.exec(t ?? "")?.[1] ?? 0)
  return tradeWorld().leaves.map(({ row: r, meta: m }) => ({
    no: m.projid, vessel: r.mserp_vesselname, segment: m.segment, product: m.product, from: m.from, to: m.to, tons: r.mserp_cargoquantity,
    dates: ["mserp_dmoestimatedtimeofarrival", "mserp_dmonoraccepteddate", "mserp_dmoloadstartdate", "mserp_dmoloadenddate", "mserp_dmodeparturedatebl", "mserp_arrivaldate", "mserp_dmoarrivalconfirmdate", "mserp_dmodischargestartdate", "mserp_dmodischargeenddate"].map((k) => day(r[k])),
    demUsd: usd(r.mserp_dmodischargedemurragedesc), detUsd: 0, payUsd: Number((/^Pending - \$([\d.]+)/.exec(r.mserp_dmopaymentstatus)?.[1] ?? "0").replaceAll(".", "")), docDate: null, est: null, costs: [],
  }))
}
