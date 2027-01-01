// Büyüme: illerin boşluğu, aday uygunluğu, paketler ve fiyat denemesi.
import { clamp, parseIso } from "@tyro/ui/lib/format.js"
import { rng } from "@tyro/ui/lib/rng.js"
import { CITIES, cityByPlate } from "@tyro/world/cities.js"
import { SET } from "../data/sets.js"
import { APPETITE, SPOTS } from "../data/places.js"
import { DOCS, PACKAGES, PROTECT_KM, STAGES } from "../data/catalog.js"
import { CANDIDATES } from "../data/candidates.js"
import { S } from "../data/world.js"
import { km, plateAt } from "../data/geo.js"
import { dateOf, offsetOf } from "../data/time.js"
import { allDealers, dealers } from "./dealers.js"
import { facts, mine } from "./facts.js"
import { memo, ops, view } from "./store.js"

export const REACH = 0.055 // olgun bir ilde ulaşılan işletme payı
const room = new Map(CITIES.map((c) => [c.plate, Math.round(c.pop * APPETITE[c.region] * rng(`${SET.seed}talep:${c.plate}`).between(...(SET.seed ? [0.72, 1.3] : [0.93, 1.08])))]))

/** İller: [{ plate, name, region, lat, lon, dealers, live, biz, potential, reach, gap, hollow, empty, worth }]. gap: ulaşılabilir ama alınmamış işletme · hollow 0-1: çukurun derinliği · worth: yıllık ciro karşılığı */
export const provinces = memo(() => {
  const list = allDealers(), biz = list.reduce((s, d) => s + d.biz, 0), each = list.reduce((s, d) => s + d.arr, 0) / Math.max(1, biz), own = view.get().dealer
  const rows = CITIES.map((c) => {
    const here = list.filter((d) => d.plate === c.plate), n = here.reduce((s, d) => s + d.biz, 0), potential = room.get(c.plate), gap = Math.max(0, Math.round(potential * REACH) - n)
    return { plate: c.plate, name: c.name, region: c.region, lat: c.lat, lon: c.lon, dealers: here.map((d) => d.id), live: here.reduce((s, d) => s + d.live, 0), biz: n, potential, reach: n / potential, gap, empty: !here.length, worth: Math.round(gap * each) }
  })
  const top = Math.max(...rows.filter((r) => r.empty).map((r) => r.gap), 1)
  return rows.map((r) => ({ ...r, hollow: r.empty ? clamp(r.gap / top, 0, 1) : 0, inView: !own || r.dealers.includes(own) }))
})
export const province = (plate) => provinces().find((p) => p.plate === +plate) ?? null
/** Boş iller, en yüksek potansiyelden */
export const hollows = memo(() => provinces().filter((p) => p.empty).sort((a, b) => b.gap - a.gap))
export const spot = (name, plate) => SPOTS.find((s) => s[0] === name && s[1] === plate)

/** Hattaki adaylar, yeri ve adımıyla; uyum burada yok */
const hopefuls = memo(() => {
  if (view.get().dealer) return []
  const o = ops.get()
  return CANDIDATES.filter((c) => !o.opened[c.id] && !o.cand[c.id]?.out).map((c) => {
    const own = o.cand[c.id], x = { ...c, ...own, since: own?.at ? offsetOf(parseIso(own.at)) : c.since, docs: { ...c.docs, ...own?.docs } }, at = spot(x.spot, x.plate), city = cityByPlate.get(x.plate)
    return { ...x, city: city.name, lat: x.lat ?? at?.[2] ?? city.lat, lon: x.lon ?? at?.[3] ?? city.lon }
  })
}, ["opened", "cand"])
/** Yeri söz verilmiş adaylar: sözleşme ve eğitim adımındakiler. Başkası için artık orada bir dükkân var sayılır */
const PROMISE = STAGES.findIndex((s) => s.id === "sozlesme")
export const promised = (except) => hopefuls().filter((c) => c.stage >= PROMISE && c.id !== except)

/** Uyum (100): boşluk 40 + deneyim 25 + sermaye 20 + belge 15; koruma alanında 0. Boşluk, ildeki bayilerle ve yeri söz verilmiş adaylarla bölüşülür. place: { plate, lat, lon } verilirse orada sınanır */
export function fit(c, place = c) {
  const p = province(place.plate), words = promised(c.id), far = (x) => km(place.lat, place.lon, x.lat, x.lon)
  const near = [...allDealers().map((d) => ({ id: d.id, name: d.name, km: far(d) })), ...words.map((x) => ({ id: x.id, name: x.name, km: far(x), hopeful: true }))].sort((a, b) => a.km - b.km)[0]
  const best = Math.max(...provinces().map((x) => x.gap / (x.dealers.length + 1))), clash = near && near.km < PROTECT_KM ? near : null, mates = words.filter((x) => x.plate === p.plate).map((x) => ({ id: x.id, name: x.name, km: far(x), hopeful: true })).sort((a, b) => a.km - b.km), share = p.dealers.length + mates.length + 1
  const parts = [{ id: "bosluk", label: "Bölge boşluğu", max: 40, got: Math.round(40 * Math.sqrt(clamp(p.gap / share / best, 0, 1))) }, { id: "deneyim", label: "Deneyim", max: 25, got: Math.round(25 * clamp(c.years / 10, 0, 1)) }, { id: "sermaye", label: "Sermaye", max: 20, got: c.capital * 5 }, { id: "belge", label: "Belge", max: 15, got: Math.round((15 * DOCS.filter(([k]) => c.docs[k]).length) / DOCS.length) }]
  return { score: clash ? 0 : parts.reduce((s, x) => s + x.got, 0), parts, clash, near, rival: mates[0] ?? null, province: p } // rival: aynı ilde yeri söz verilmiş aday
}
/** Haritaya bırakılan nokta: { plate, lat, lon, spot } ya da null (deniz, yurt dışı) */
export function placeAt(lon, lat) {
  const plate = plateAt(lon, lat)
  if (!plate) return null
  const s = SPOTS.filter((x) => x[1] === plate).map((x) => ({ n: x[0], km: km(lat, lon, x[2], x[3]) })).sort((a, b) => a.km - b.km)[0]
  return { plate, lat, lon, spot: s && s.km < 25 ? s.n : "Merkez" }
}
/** Yeri konuşulmaya başlanan adım: bu adımdaki adayın ili başkasına önerilmez */
export const SEATED = STAGES.findIndex((s) => s.id === "bolge")
/** Bu adaya en uygun yer: bilinen yerler ve boş il merkezleri içinde, başka adayın yerinin konuşulmadığı illerden */
export function bestPlace(c) {
  const taken = new Set(hopefuls().filter((x) => x.id !== c.id && x.stage >= SEATED).map((x) => x.plate))
  const all = [...SPOTS.map(([name, plate, lat, lon]) => ({ spot: name, plate, lat, lon })), ...provinces().filter((p) => p.empty).map((p) => ({ spot: "Merkez", plate: p.plate, lat: p.lat, lon: p.lon }))].filter((p) => !taken.has(p.plate))
  return all.map((p) => ({ ...p, ...fit(c, p) })).sort((a, b) => b.score - a.score)[0]
}
/** Açık adaylar, uyuma göre: [{ id, name, spot, plate, city, lat, lon, stage, stageName, wait, late, years, capital, docs, missing, source, phone, fit }] */
export const candidates = memo(() => hopefuls().map((y) => ({ ...y, stageName: STAGES[y.stage].label, wait: -y.since, sinceDate: dateOf(y.since), late: -y.since > STAGES[y.stage].days, missing: DOCS.filter(([k]) => !y.docs[k]).map(([, l]) => l), fit: fit(y) })).sort((a, b) => b.fit.score - a.fit.score), ["paid", "grace", "gone", "opened", "cand"])
export const candidate = (id) => candidates().find((c) => c.id === id) ?? null
/** Bir ile uyan adaylar */
export const candidatesFor = (plate) => candidates().filter((c) => c.plate === +plate)

/** Paketler: [{ …paket, price, list, trial, yearly, live, yearlyN, monthlyN, share, arr, breath, fresh90, dealers }] */
export const packages = memo(() => {
  const { end, net, pays, stop, back } = facts(), o = ops.get(), n = PACKAGES.length, z = () => new Float64Array(n), live = z(), mon = z(), arr = z(), fresh = z(), ren = z(), lap = z()
  for (let s = 0; s < S.n; s++) {
    if (!mine(S.dealer[s])) continue
    const p = S.pkg[s]
    if (S.start[s] > -90) fresh[p]++
    if (end[s] >= 0) { live[p]++; mon[p] += S.plan[s]; arr[p] += net[s] * (S.plan[s] ? 12 : 1) } else if (end[s] >= -365 && !S.plan[s] && (stop[s] > 0 || o.gone[s])) lap[p]++
    if (back[s] && !S.plan[s]) lap[p]++ // geri kazanılan: eski kaçış kararı da sayılır, Ağ ile aynı
  }
  for (let k = 0; k < pays.n; k++) if (pays.kind[k] && pays.day[k] > -365 && !S.plan[pays.sub[k]] && mine(S.dealer[pays.sub[k]])) ren[S.pkg[pays.sub[k]]]++
  const all = live.reduce((a, b) => a + b, 0), list = dealers()
  return PACKAGES.map((p, i) => ({ ...p, i, list: p.price, price: o.price[p.id] ?? p.price, trial: o.price[p.id] != null, yearly: (o.price[p.id] ?? p.price) * 10, live: live[i], monthlyN: mon[i], yearlyN: live[i] - mon[i], share: all ? live[i] / all : 0, arr: arr[i], breath: ren[i] + lap[i] ? ren[i] / (ren[i] + lap[i]) : null, fresh90: fresh[i], dealers: list.filter((d) => d.mix[i] > 0).length }))
}, ["paid", "grace", "gone", "price", "opened", "cand"])
/** Fiyat oynayınca bir yıllık etki: { from, to, delta, lost, live, arr, next, keep }. next: yeni fiyat ve ek kayıpla yıllık ciro */
export function priceImpact(id, price) {
  const p = packages().find((x) => x.id === id), r = price / p.list - 1, lost = Math.round(p.live * clamp(r > 0 ? p.el * r * (1 + 3 * r) : p.el * r * 0.45, -0.25, 0.9)), live = p.live - lost, next = Math.round(p.live ? (p.arr / p.live) * (1 + r) * live : 0)
  return { from: p.list, to: price, change: r, lost, live, arr: p.arr, next, delta: next - p.arr }
}
/** Ciroyu en çok artıran aylık bedel */
export function bestPrice(id) { const p = packages().find((x) => x.id === id); let best = { to: p.list, delta: 0 }; for (let k = -30; k <= 60; k += 2) { const x = priceImpact(id, Math.round((p.list * (1 + k / 100)) / 10) * 10); if (x.delta > best.delta) best = x } return best }
/** Hangi bayi hangisini satıyor: [{ dealer, name, tier, live, cells: [6 adet], gap: satmadığı ama benzerlerinin en çok sattığı paket no | null }] */
export const packageMatrix = memo(() => {
  const list = dealers().filter((d) => d.live > 0), share = packages().map((p) => p.share)
  return list.map((d) => { const miss = d.mix.map((n, i) => share[i] - n / d.live), i = miss.indexOf(Math.max(...miss)); return { dealer: d.id, name: d.name, tier: d.tier, live: d.live, cells: d.mix, gap: miss[i] > 0.07 && d.live >= 20 ? i : null } }).sort((a, b) => b.live - a.live)
})
