// Bayi ölçüleri: nabız, nefes, puan, kademe koşulu, ziyaret. Puanın her parçası "Neden?" için ayrı döner.
import { clamp, parseIso } from "@tyro/ui/lib/format.js"
import { tierOf, TIERS } from "../data/catalog.js"
import { B, DEALERS, S } from "../data/world.js"
import { CANDIDATES } from "../data/candidates.js"
import { cityByPlate } from "@tyro/world/cities.js"
import { person } from "@tyro/world/people.js"
import { REP, SPOTS } from "../data/places.js"
import { NOW, offsetOf } from "../data/time.js"
import { AGO, breathOf, cell, facts } from "./facts.js"
import { memo, ops, view } from "./store.js"

/** Kullanıcının açtığı bayiler: adaydan doğar, bugün boş dükkândır */
const opened = memo(() => Object.keys(ops.get().opened).map((cid, k) => {
  const c = CANDIDATES.find((x) => x.id === cid), at = { ...c, ...ops.get().cand[cid] }, city = cityByPlate.get(at.plate)
  const spot = SPOTS.find((s) => s[0] === at.spot && s[1] === at.plate), rep = person(at.plate === 34 ? REP.İstanbul : REP[city.region])
  return { i: DEALERS.length + k, id: `b-${cid}`, name: at.spot === "Merkez" ? city.name : at.spot, plate: at.plate, city: city.name, district: at.spot, region: city.region, lat: at.lat ?? spot?.[2] ?? city.lat, lon: at.lon ?? spot?.[3] ?? city.lon, tier: "Işık", opened: 0, contract: 1095, size: 0, story: {}, rep: rep.id, owner: c.name, phone: c.phone, mail: "yeni@bayi.tyrotech.example", tax: "•••••••000", front: c.front, aim: 1, team: [], visits: [] }
}), ["opened", "cand"])

const line = (v, a, b) => clamp((v - a) / (b - a), 0, 1)
function scoreOf(x) {
  const parts = [
    { id: "buyume", label: "Büyüme", max: 30, part: x.growth == null ? null : line(x.growth, -0.06, 0.24), value: x.growth, kind: "pct" },
    { id: "yenileme", label: "Yenileme", max: 30, part: x.breath == null ? null : line(x.breath, 0.64, 0.93), value: x.breath, kind: "pct" },
    { id: "hedef", label: "Hedef", max: 15, part: clamp(x.fresh90 / Math.max(1, x.target), 0, 1), value: x.fresh90 / Math.max(1, x.target), kind: "pct" },
    { id: "saha", label: "Saha", max: 10, part: x.seen == null ? null : 1 - line(x.seen, 30, 95), value: x.seen, kind: "gün" },
    { id: "egitim", label: "Eğitim", max: 15, part: x.team.length ? x.trained : null, value: x.trained, kind: "pct" },
  ]
  // Henüz ölçülemeyen parça puanı düşürmez: payı ötekilere dağılır
  const open = parts.filter((p) => p.part != null), room = open.reduce((s, p) => s + p.max, 0)
  const list = open.map((p) => ({ ...p, max: Math.round((p.max * 1000) / room) / 10, got: Math.round(((p.part * p.max * 100) / room) * 10) / 10 }))
  return { score: Math.round(list.reduce((s, p) => s + p.got, 0)), parts: list }
}

const everyone = memo(() => {
  const { M, end, net } = facts(), o = ops.get(), base = [...DEALERS, ...opened()], n = base.length
  const arr = new Float64Array(n), biz = new Int32Array(n), term = new Int32Array(n), quiet = new Int32Array(n), mix = new Int32Array(n * 6), monthly = new Int32Array(n), met = new Uint8Array(B.n), machine = new Uint8Array(B.n)
  for (let s = 0; s < S.n; s++) {
    if (end[s] < 0) continue
    const d = S.dealer[s], b = S.biz[s]
    arr[d] += net[s] * (S.plan[s] ? 12 : 1); mix[d * 6 + S.pkg[s]]++; monthly[d] += S.plan[s]
    if (!met[b]) { met[b] = 1; biz[d]++ }
    if ((S.pkg[s] === 1 || S.pkg[s] === 2) && !machine[b]) { machine[b] = 1; term[d]++; if (S.silent[s] > 30) quiet[d]++ }
  }
  return base.map((d) => {
    const at = (g, k = NOW) => cell(M[g], d.i, k), live = at("live"), was = at("live", AGO), now = breathOf(at("ren12"), at("lap12")), then = breathOf(at("ren12", AGO), at("lap12", AGO))
    const plans = o.visits.filter((v) => v.dealer === d.id).map((v) => ({ ...v, day: offsetOf(parseIso(v.date)) })), last = d.visits[0]?.day ?? null, year = [21, 18, 15, 12].reduce((s, k) => s + at("fresh90", k), 0)
    const x = {
      ...d, tier: o.tier[d.id] ?? d.tier, contract: d.contract + (o.contract[d.id] ?? 0), repName: person(d.rep).name, age: -d.opened, fresh: -d.opened < 120,
      live, was, change: live - was, growth: was >= 8 ? live / was - 1 : null, prevGrowth: at("live", 18) >= 8 ? at("live", 21) / at("live", 18) - 1 : null,
      arr: arr[d.i], rev30: at("rev30"), fresh30: at("fresh30"), lost30: at("lost30"), fresh90: at("fresh90"), lost90: at("lost90"), fresh90Was: at("fresh90", AGO), biz: biz[d.i], term: term[d.i], quiet: quiet[d.i], monthly: monthly[d.i],
      mix: Array.from({ length: 6 }, (_, p) => mix[d.i * 6 + p]), breath: now.rate, breathN: now.n, breathWas: then.rate, breathDelta: now.rate != null && then.n >= 8 ? now.rate - then.rate : null, thin: now.n > 0 && now.n < 12,
      target: o.target[d.id] ?? Math.max(4, Math.round((Math.max(year / 4, at("fresh90", 21), d.size / 9)) * d.aim)), aimed: o.target[d.id] != null,
      last, seen: last == null ? null : -last, plans, trained: d.team.length ? d.team.reduce((s, m) => s + m.done.filter(Boolean).length, 0) / (d.team.length * 5) : 0,
    }
    const s = scoreOf(x)
    const mood = x.breath == null || x.fresh ? "tomurcuk" : s.score < 48 || (x.growth < -0.02 && x.breathDelta < -0.03) ? "sonuyor" : s.score >= 74 ? "parlak" : "dengeli"
    return { ...x, score: s.score, parts: s.parts, mood }
  })
}, ["paid", "grace", "gone", "tier", "target", "contract", "visits", "opened", "cand"])

export const MOODS = { parlak: { label: "Parlak", tone: "good" }, dengeli: { label: "Dengeli", tone: "off" }, sonuyor: { label: "Sönüyor", tone: "bad" }, tomurcuk: { label: "Yeni", tone: "light" } }
/** Kapsamdaki bütün bayiler (bayi gözünde yalnız o bayi) */
export const dealers = memo(() => { const v = view.get().dealer; return v ? everyone().filter((d) => d.id === v) : everyone() })
export const dealer = (id) => dealers().find((d) => d.id === id) ?? null
/** Kapsamdan bağımsız: seçici, şerit ve ad gösterimi için */
export const allDealers = () => everyone()
export const nameOf = (id) => everyone().find((d) => d.id === id)?.name ?? "–"

/** Aylık nabız: [{ m, live, fresh, lost, ciro, breath }] 25 nokta */
export const pulse = memo((id) => {
  const d = everyone().find((x) => x.id === id), { M } = facts()
  return Array.from({ length: NOW + 1 }, (_, m) => ({ m, live: cell(M.live, d.i, m), fresh: cell(M.fresh, d.i, m), lost: cell(M.lost, d.i, m), ciro: cell(M.first, d.i, m) + cell(M.renew, d.i, m) - cell(M.refund, d.i, m), breath: breathOf(cell(M.ren12, d.i, m), cell(M.lap12, d.i, m)).rate }))
}, ["paid", "grace", "gone", "opened", "cand"])

/** Bir üst kademe: { next, ready, checks: [{ label, value, need, ok, kind }] } · en üstteyse null */
export function tierNext(id) {
  const d = dealer(id), next = d && TIERS[tierOf(d.tier).rank]
  if (!next) return null
  const checks = [["Abonelik", d.live, next.need.live, "num"], ["Yenileme", d.breath ?? 0, next.need.renewal, "pct"], ["Puan", d.score, next.need.score, "num"]].map(([label, value, need, kind]) => ({ label, value, need, kind, ok: value >= need }))
  return { next: next.id, ready: checks.every((c) => c.ok), checks }
}
/** Planlı ziyaretler, yakından uzağa: [{ id, dealer, name, day, who, kind, note }] */
export const visitPlan = memo(() => dealers().flatMap((d) => d.plans.map((v) => ({ ...v, name: d.name }))).sort((a, b) => a.day - b.day))
