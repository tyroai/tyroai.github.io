// Tohumdan ilk durum: sabit sözlükler (kişi, proje, alan) ve değişebilen satırlar (iplik, izin, taş, görev).
import { person } from "@tyro/world"
import { fold, groupBy, rng, slug } from "@tyro/ui"
import { AREAS, CREW, LEAVES, LINKS, PHASES, PROJECTS } from "./seed.js"
import { SET, dress } from "../data/sets.js"
import { toWorkday } from "./calendar.js"

/** Veri şekli değişince artır: eski kayıt yok sayılır */
export const VERSION = 2
export const PLAN_KEY = SET.key("tyroproject.plan.v1")
const { projects: LIST, links: TIES } = dress(PROJECTS, LINKS)

/** Kadro: dünyadaki kişi + bu uygulamanın kimliği, hafta payı, ücreti ve becerileri */
export const TEAM = CREW.map(([name, base, rate, skills], i) => ({ ...person(name), wid: person(name).id, id: slug(name), i, base, rate, skills, unit: ["BT", "Ürün"].includes(person(name).dept) ? person(name).dept : "İş birimleri" }))
export const MEMBER = new Map(TEAM.map((p) => [p.id, p]))
export const memberByName = new Map(TEAM.map((p) => [p.name, p]))
const byFirst = new Map(TEAM.map((p) => [fold(p.first), p]))
export const byFirstName = (first) => byFirst.get(fold(first))

const shade = {}
/** Sabit proje bilgisi. shade: aynı alandaki projeleri ayıran ton (0, 1 açık, -1 koyu, 2…) */
export const PORTFOLIO = LIST.map(({ crew, stones, tasks, ...p }, i) => {
  const n = shade[p.area] = (shade[p.area] ?? -1) + 1
  return { ...p, i, owner: memberByName.get(p.owner).id, lead: memberByName.get(p.lead).id, areaName: AREAS.find((a) => a.id === p.area).name, color: AREAS.find((a) => a.id === p.area).color, shade: [0, 1, -1, 2, -2][n % 5] }
})
export const PROJECT = new Map(PORTFOLIO.map((p) => [p.id, p]))

const stoneId = (pr, k) => `${pr}-${k}`
export const BONDS = TIES.map(([a, b, lag]) => ({ from: stoneId(...a), to: stoneId(...b), lag }))

function build() {
  const segs = [], stones = [], tasks = []
  for (const P of LIST) {
    P.crew.forEach(([k, who, skill, w, n, pct], j) => segs.push({ id: `${P.id}.${j}`, pr: P.id, k, p: who ? byFirstName(who).id : null, skill, w, n, pct }))
    for (const [k, name, w, dow, slips = []] of P.stones) {
      // Söz, aşamadaki son iplikten önce olamaz
      const last = Math.max(...P.crew.filter((c) => c[0] === k).map((c) => c[3] + c[4] - 1)), d = toWorkday(Math.max(w * 7 + dow, w >= 0 ? last * 7 + Math.max(3, dow) : -999))
      // İz: ilk söz, sonra her karardaki yeni tarih. at: kararın günü, why: neden (ilkinde yok)
      const dates = [...slips.map(([sw]) => toWorkday(sw * 7 + dow)), d]
      stones.push({ id: stoneId(P.id, k), pr: P.id, k, name, d, trail: dates.map((x, i) => (i ? { d: x, at: slips[i - 1][1] * 7 + 1, why: slips[i - 1][2] } : { d: x, at: null, why: null })) })
    }
    const byK = groupBy(P.tasks.map((t) => t.split(/:(.+)/)), (t) => t[0]), r = rng(`gorev:${P.id}`)
    for (const [k, list] of Object.entries(byK)) {
      const crew = P.crew.filter((c) => c[0] === +k && c[1]), a = Math.min(...P.crew.filter((c) => c[0] === +k).map((c) => c[3])) * 7, end = stones.find((s) => s.id === stoneId(P.id, k))?.d ?? a + 28
      list.forEach(([, name], i) => tasks.push({ id: `${P.id}:${k}${i}`, pr: P.id, k: +k, name, p: byFirstName(crew[i % crew.length][1]).id, d: toWorkday(a + ((end - a) * (i + 1)) / (list.length + 0.4) + r.int(-2, 1)) }))
    }
  }
  const leaves = LEAVES.map(([who, d0, d1, kind], i) => ({ id: `izin${i}`, p: byFirstName(who).id, d0, d1, kind }))
  return { v: VERSION, segs, stones, tasks, leaves, slide: {}, done: {}, step: {} }
}
/** Değişmemiş plan: bütçe tavanı ve "ilk hâline göre" karşılaştırması buna bakar */
export const INITIAL = build()
export { AREAS, PHASES }
