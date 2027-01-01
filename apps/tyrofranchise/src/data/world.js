// Kurgusal ağ: 64 bayi, işletmeler, abonelikler ve ödemeler. Hepsi tohumlu ve sütun dizilerinde (nesne yok, hızlı ve küçük).
import { rng } from "@tyro/ui/lib/rng.js"
import { person } from "@tyro/world/people.js"
import { cityByPlate } from "@tyro/world/cities.js"
import { fold } from "@tyro/ui/lib/format.js"
import { SET } from "./sets.js"
import { GRACE, MODULES, MONTHLY, PACKAGES, RAISE, TYPES, YEAR } from "./catalog.js"
import { fakePerson, NOTES } from "./names.js"
import { ageOf, PLACES, REP } from "./places.js"
import { dateOf, LAST, monthOf, NOW, START, TODAY } from "./time.js"

export const NONE = 32767
const pad = (n, k = 2) => String(n).padStart(k, "0")

/** Bir günün fiyat listesi: her temmuzda yenilenir */
const listAge = (d) => { const a = dateOf(d), n = (x) => x.getFullYear() * 2 + (x.getMonth() >= 6 ? 1 : 0); return Math.floor((n(TODAY) + (TODAY.getMonth() >= 6 ? 0 : 1)) / 2) - Math.floor((n(a) + (a.getMonth() >= 6 ? 0 : 1)) / 2) }
const cachePrice = new Map()
export function priceAt(p, plan, d) {
  const age = listAge(d), k = p * 100 + plan * 10 + age
  if (!cachePrice.has(k)) cachePrice.set(k, Math.round((PACKAGES[p].price * Math.pow(RAISE, -age)) / 5) * 5 * (plan ? 1 : 10))
  return cachePrice.get(k)
}

/** İş gününe kaydır (ziyaret, görüşme hafta sonuna düşmesin) */
export function workday(d) { const w = dateOf(d).getDay(); return w === 6 ? d - 1 : w === 0 ? d - 2 : d }

const seedTier = (live) => (live >= 92 ? "Yıldız" : live >= 40 ? "Alev" : "Işık")
export const DEALERS = PLACES.map(([name, plate, district, lat, lon, size, years, keep, story = {}], i) => {
  const age = ageOf(years)
  const r = rng(`${SET.seed}bayi:${name}`), city = cityByPlate.get(plate), crew = Math.max(2, Math.min(6, Math.round(size / 32) + 1))
  const contract = story.bitis ?? (() => { const left = 1095 - (age % 1095); return left < 75 ? left + 1095 : left })()
  const rep = person(plate === 34 ? REP.İstanbul : REP[city.region])
  const last = -workday(-r.int(6, story.dip ? 96 : 62))
  return {
    i, id: `b-${pad(i + 1)}`, name, plate, city: city.name, district, region: city.region, lat, lon, tier: seedTier(size * 0.94), opened: -age, contract, size, keep, story, rep: rep.id,
    owner: fakePerson(`${SET.seed}sahip:${name}`), phone: `+90 555 010 ${pad(10 + (i % 80))} ${pad((i * 37) % 100)}`, mail: `${fold(name).replace(/[^a-z]/g, "")}@bayi.tyrotech.example`, tax: `•••••••${pad(r.int(100, 999), 3)}`,
    front: r.int(0, 3), aim: r.between(0.86, 1.16),
    team: Array.from({ length: crew }, (_, k) => ({ id: `e-${i}-${k}`, name: fakePerson(`${SET.seed}ekip:${name}:${k}`), role: k === 0 ? "Mağaza sorumlusu" : k % 2 ? "Satış" : "Destek", done: MODULES.map(() => r.chance(age < 90 ? 0.45 : story.dip ? 0.55 : 0.84)) })),
    visits: age < 20 ? [] : Array.from({ length: Math.min(6, Math.ceil(age / 70)) }, (_, k) => ({ id: `z-${i}-${k}`, day: workday(-(last + k * r.int(44, 71))), who: rep.id, kind: r.weighted([["Olağan", 5], ["Denetim", 3], ["Kurtarma", 1]]), score: r.int(61, 97), note: r.pick(NOTES) })).filter((v) => v.day > -age),
  }
})

const CAP = 9000, PCAP = 26000
/** S: abonelikler · B: işletmeler · P: ödemeler */
export const S = { n: 0, dealer: new Uint8Array(CAP), biz: new Uint16Array(CAP), pkg: new Uint8Array(CAP), plan: new Uint8Array(CAP), start: new Int16Array(CAP), due: new Int16Array(CAP), stop: new Int16Array(CAP).fill(NONE), camp: new Uint8Array(CAP), silent: new Uint8Array(CAP), terms: new Uint8Array(CAP), net: new Int32Array(CAP) }
/** big: çok şubeli müşteri (grup): cihazların çoğu birkaç müşteride toplanır */
export const B = { n: 0, dealer: new Uint8Array(CAP), type: new Uint8Array(CAP), big: new Uint8Array(CAP) }
export const P = { n: 0, sub: new Uint16Array(PCAP), day: new Int16Array(PCAP), due: new Int16Array(PCAP), kind: new Uint8Array(PCAP), net: new Int32Array(PCAP), refund: new Int16Array(PCAP).fill(NONE) }

const poisson = (r, l) => { let k = 0, p = Math.exp(-l), s = p; const u = r(); while (u > s && k < 40) { k++; p *= l / k; s += p } return k }
/** Kampanya haftaları: 8-21 Ocak ve 7-20 Eylül; bir yıl sonra yenileme dalgasının tepesini doğurur */
const campaign = (d) => { const a = dateOf(d), m = a.getMonth(), g = a.getDate(); return (m === 0 && g >= 8 && g <= 21) || (m === 8 && g >= 7 && g <= 20) }

/** Yıllık abonelikte vadesinde kaybetme olasılığı. Üretici ve TYRO'nun riski AYNI etkenleri kullanır. */
export const lapseOdds = (keep, p, { camp, silent, first }) => Math.min(0.96, Math.max(0.02, 1 - keep - PACKAGES[p].keep - 0.05 + (camp ? 0.12 : 0) + (silent ? 0.34 : 0) + (first ? 0.03 : 0)))

function pay(s, day, due, kind, net) {
  if (day < START[0]) return -1
  const n = P.n++
  P.sub[n] = s; P.day[n] = day; P.due[n] = due; P.kind[n] = kind; P.net[n] = net
  return n
}

for (const d of DEALERS) {
  const r = rng(`${SET.seed}satis:${d.name}`), age = -d.opened, mine = [], chains = [], rc = rng(`${SET.seed}zincir:${d.name}`), many = d.size >= 110 ? 3 : d.size >= 60 ? 2 : d.size >= 34 ? 1 : 0
  const mean = Math.min(age, 900) / YEAR, need = d.size / (0.42 + 0.58 * Math.min(1, mean * 1.05)), weeks = Math.max(1, Math.min(age, 860) / 7)
  let refunds = 0
  const [showDay, showN] = d.story.tanitim ?? [1, 0], starts = []
  for (let k = 0; k < showN; k++) starts.push(showDay + r.int(0, 5))
  for (let at = d.opened; at <= 0; at += 7) {
    const since = at + age, calm = (d.story.dip && at > -d.story.dip ? 0.22 : 1) * (d.story.hot && at > -200 ? d.story.hot : 1)
    const wave = campaign(at + 3), l = (need / weeks) * (0.55 + 0.45 * Math.min(1, since / 120)) * (0.86 + 0.28 * Math.min(1, since / Math.max(age, 1))) * calm * (wave ? 2.1 : 1) * 0.85
    const count = poisson(r, l), show = starts.filter((x) => x >= at && x < at + 7)
    for (let k = count + show.length; k > 0; k--) {
      const shown = k > count, day = shown ? show[k - count - 1] : at + r.int(0, 6)
      if (day > 0) continue
      let b, p
      if (mine.length > 6 && r.chance(0.19)) { b = r.pick(mine); p = r.int(0, 5); if (chains.length && rc.chance(0.8)) b = rc.chance(0.6) ? chains[0] : rc.pick(chains) } else { b = B.n++; B.dealer[b] = d.i; B.type[b] = r.int(0, TYPES.length - 1); mine.push(b); if (chains.length < many && mine.length % 2 === 0) { B.big[b] = 1; chains.push(b) } p = r.weighted(TYPES[B.type[b]].w.map((w, j) => [j, w * PACKAGES[j].share])) }
      const s = S.n++, plan = !shown && r.chance(0.13) ? 1 : 0, camp = shown || (wave && !plan && r.chance(0.7)) ? 1 : 0
      S.dealer[s] = d.i; S.biz[s] = b; S.pkg[s] = p; S.plan[s] = plan; S.start[s] = day; S.camp[s] = camp
      const len = plan ? MONTHLY : YEAR
      let net = Math.round(priceAt(p, plan, day) * (camp ? 0.8 : 1)), due = day + len, terms = 1
      const first = pay(s, day, day, 0, net)
      // İade: olağanda binde sekiz; iade hikâyesinde son kapanan ayın satışlarına yığılır
      const odd = d.story.iade && !plan && monthOf(day) >= LAST - 1 && monthOf(day) <= LAST && refunds < d.story.iade && day < START[NOW] - 4
      if (first >= 0 && day < -6 && (odd || r.chance(0.008))) {
        const back = odd ? Math.min(START[NOW] - 1, Math.max(START[LAST], day + 4) + r.int(0, 9)) : day + r.int(5, 34)
        if (back <= 0) { P.refund[first] = back; S.stop[s] = back; S.due[s] = due; S.net[s] = net; S.terms[s] = 1; if (odd) refunds++; continue }
      }
      for (;;) {
        const keep = d.keep - (d.story.dip && due > -d.story.dip ? 0.2 : 0), silent = r.chance(0.1), lag = r.chance(0.72) ? -r.int(0, 11) : r.int(1, GRACE)
        S.silent[s] = silent ? r.int(31, 88) : r.int(0, 9)
        const gone = plan ? r.chance(0.022 + (silent ? 0.1 : 0) + (1 - keep) * 0.06) : r.chance(lapseOdds(keep, p, { camp: camp && terms === 1, silent, first: terms === 1 }))
        if (gone || due + (plan ? Math.max(-2, Math.min(3, lag)) : lag) > 0) break
        const when = due + (plan ? Math.max(-2, Math.min(3, lag)) : lag)
        net = priceAt(p, plan, when); pay(s, when, due, 1, net); due += len; if (terms < 250) terms++
      }
      S.due[s] = due; S.net[s] = net; S.terms[s] = terms
    }
  }
}
