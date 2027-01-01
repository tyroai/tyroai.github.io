// Sahnenin düzeni: hangi gemi hangi şeritte. Üst üste düşen bekleyişler yan yana demirler, kimse kimsenin üstüne binmez.
import { DAY } from "../state/time.js"
import { tx } from "../state/words.js"

/** Aralıkları şeride dağıtır: önce gelen en alttaki boş şeride. items: [{ id, a, b }] → { lane: {id: 0…}, n } */
function lanes(items, gap) {
  const ends = [], lane = {}
  for (const it of [...items].sort((p, q) => p.a - q.a)) {
    let k = ends.findIndex((e) => e + gap <= it.a)
    if (k < 0) k = ends.length
    ends[k] = it.b; lane[it.id] = k
  }
  return { lane, n: Math.max(1, ends.length) }
}
/** Yükleme kıyısındaki yer: çizgi ve (gemi oradaysa) adı */
const loadSpan = (s, per, wide, now) => ({ id: s.id, a: s.loadEta, b: Math.max(s.bl, (s.stage === "load" ? now : s.stage === "open" || s.stage === "booked" ? s.loadEta : -Infinity) + wide(s) / per) })
/** Limandaki süre: demirden son tona. Her gemiye kendi şeridi; rıhtıma inişi küçük bir basamak. */
const portSpan = (s) => ({ id: s.id, a: s.notice, b: s.doneAt + DAY })
const anchSpan = (s) => ({ id: s.id, a: s.notice, b: s.berthAt + DAY / 4 })
/** Alevin ölçeği sabit: karar parayı azaltınca alev gerçekten incelir */
const maxOf = (ships) => Math.max(480000, ...ships.map((s) => s.risk.total))
const clash = (spans, lane, id, k, gap) => spans.some((o) => o.id !== id && lane[o.id] === k && o.a < spans.find((q) => q.id === id).b + gap && spans.find((q) => q.id === id).a < o.b + gap)

/** Düzen yapışkandır: karar denenirken kimse gereksiz yere şerit değiştirmez, yalnız çakışan kayar */
function keep(spans, prev, gap) {
  const lane = {}; let n = 1
  for (const s of [...spans].sort((a, b) => a.a - b.a)) {
    const free = (k) => !spans.some((o) => lane[o.id] === k && o.a < s.b + gap && s.a < o.b + gap)
    let k = prev[s.id]
    if (k == null || !free(k)) for (k = 0; !free(k);) k++
    lane[s.id] = k; n = Math.max(n, k + 1)
  }
  return { lane, n }
}

/** Gemiye göre: herkes aynı denizde. Üstte yükleme kıyısı, altta liman; ilk gelen en altta. */
function sea({ ships, top, bottom, per, wide, now, prev }) {
  const LS = ships.map((s) => loadSpan(s, per, wide, now)), AS = ships.map(portSpan), L = prev ? keep(LS, prev.load, 10 / per) : lanes(LS, 10 / per), A = prev ? keep(AS, prev.port, DAY) : lanes(AS, DAY)
  const H = bottom - top, most = maxOf(ships), thick = 40, heights = Array.from({ length: A.n }, (_, k) => Math.max(27, ...ships.filter((s) => A.lane[s.id] === k).map((s) => (s.risk.total ? 34 + (s.risk.total / most) * thick : 27))))
  const want = L.n * 25 + heights.reduce((a, b) => a + b, 0), k = Math.min(1.35, (H * (H < 380 ? 0.78 : 0.7)) / want), dl = 25 * Math.max(0.92, k), step = 12 * k, y1 = top + dl * (L.n - 0.4)
  let y = bottom - 8 * k
  const yPort = heights.map((h) => { const c = y - step - (h * k - step) * 0.36; y -= h * k; return c })
  // Yoldaki gemiler şu anda üst üste binmesin: aynı düzen içinde boş şeritler denenir, en ferah olan kalır
  const at = (s) => { const a = y1 - dl * L.lane[s.id], b = yPort[A.lane[s.id]]; return s.stage === "sea" ? a + (b - a) * Math.min(1, Math.max(0, (now - s.bl) / (s.notice - s.bl))) : s.stage === "load" ? a : b }
  const here = ships.filter((s) => s.t0 < now && s.t1 > now), free = here.filter((s) => s.stage === "sea"), cost = () => { let c = 0; for (let i = 0; i < here.length; i++) for (let j = i + 1; j < here.length; j++) c += Math.max(0, 25 - Math.abs(at(here[i]) - at(here[j]))) ** 2; return c }
  const sets = [[L.lane, LS, L.n, 10 / per], [A.lane, AS, A.n, DAY]]
  for (let pass = 0, c = cost(); pass < 5 && c > 0 && !prev; pass++) for (const s of free) for (const [set, spans, n, gap] of sets) for (let q = 0; q < n; q++) {
    const had = set[s.id], other = free.find((o) => o !== s && set[o.id] === q && clash([...spans.filter((z) => z.id === s.id || z.id === o.id)], { [s.id]: q, [o.id]: q }, s.id, q, gap))
    if (q === had) continue
    set[s.id] = q; if (other) set[other.id] = had // dolu şeritte yoldaki bir gemi varsa yer değiştirirler
    const ok = !clash(spans, set, s.id, q, gap) && !(other && clash(spans, set, other.id, had, gap)), z = ok ? cost() : Infinity
    if (z < c - 1) c = z; else { set[s.id] = had; if (other) set[other.id] = q }
  }
  // Şerit yetmezse: birbirine değen iki gemiden yolda olanı, bütün çizgisiyle birlikte biraz yana kayar
  const push = {}
  for (let pass = 0; pass < 6; pass++) for (const s of free) for (const o of here) {
    if (o === s) continue
    const d = at(s) + (push[s.id] ?? 0) - at(o) - (push[o.id] ?? 0), need = 19 - Math.abs(d)
    if (need > 0) push[s.id] = Math.max(-9, Math.min(9, (push[s.id] ?? 0) + (d < 0 ? -need : need) * (free.includes(o) ? 0.5 : 1)))
  }
  const lane = {}
  for (const s of ships) { const yA = yPort[A.lane[s.id]] + (push[s.id] ?? 0); lane[s.id] = { yL: y1 - dl * L.lane[s.id] + (push[s.id] ?? 0), yA, yB: yA + step, yE: yA + step, th: (thick * k) / most } }
  return { lane, rows: null, keep: { load: L.lane, port: A.lane }, bands: [[tx("Yükleme", "Loading"), top + dl * 0.3, y1 + dl * 0.3], [tx("Denizde", "At sea"), y1 + dl * 0.5, y], [tx("Limanda", "In port"), y, bottom]].map(([label, a, b]) => ({ label, a, b })), top, bottom }
}

/** Satırlı düzen: her satır kendi küçük seferi. Limana göre (satır = liman) ve telefonda (satır = gemi). */
function rows({ groups, top, bottom, phone }) {
  const most = maxOf(groups.flatMap((g) => g.ships)), hot = (g) => Math.max(...g.ships.map((s) => s.risk.total)) / most
  const size = groups.map((g) => { const A = lanes(g.ships.map(anchSpan), DAY * 0.4); return { A, u: phone ? phoneRow(g) : 1 + 0.75 * (A.n - 1) + 0.9 * hot(g) - (g.ships.every((s) => s.stage === "done") ? 0.2 : 0) } })
  const k = phone ? 1 : Math.min(92, (bottom - top) / size.reduce((a, r) => a + r.u, 0)), lane = {}, out = []
  let y = top
  groups.forEach((g, i) => {
    const h = size[i].u * k, n = size[i].A.n, head = phone ? 34 + (g.head ? HEAD : 0) : Math.min(15, h * 0.34), step = phone ? 12 : Math.min(9, h * 0.2), thick = Math.min(phone ? 22 : 26, h * 0.34), yL = y + head, yB = y + h - (phone ? 16 : Math.max(8, hot(g) * thick * 0.6 + 4)), rise = n > 1 ? (yB - step - yL) / n : 0
    for (const s of g.ships) { const yA = yB - step - rise * size[i].A.lane[s.id]; lane[s.id] = { yL, yA, yB: yA + step, yE: yA + step, th: thick / most } }
    out.push({ key: g.key, label: g.label, ships: g.ships, top: y, bottom: y + h, lo: yL, hi: yB, pad: phone ? 15 : Math.min(13, (h - (yB - yL)) / 2 + 1) }) // lo…hi: kanalın dibi
    y += h
  })
  return { lane, rows: out, bands: [], top, bottom: groups.length ? y : bottom }
}

const HEAD = 40
/** Telefonda satırın boyu: işi olan gemiye daha çok yer; limanın ilk gemisinin üstünde liman adı */
export const phoneRow = (g) => (g.head ? HEAD : 0) + (g.ships[0].risk.total > 0 ? 92 : g.ships[0].needs.length ? 82 : 66)

/** Telefonda sıra: önce işi olanlar (acilden gevşeğe), sonra bekleyen, rıhtımdaki, yoldaki, en sonda bitenler. Her gemi kendi satırında. */
export function phoneGroups(groups, needs) {
  const rank = new Map(needs.map((n, i) => [n.ship, i]).reverse()), stage = { wait: 100, berth: 110, sea: 120, load: 130, booked: 140, open: 150, done: 200 }
  const score = (s) => rank.get(s.id) ?? stage[s.stage], best = (g) => Math.min(...g.ships.map(score))
  return [...groups].sort((a, b) => best(a) - best(b)).flatMap((g) => [...g.ships].sort((a, b) => score(a) - score(b)).map((s, i) => ({ key: s.id, label: null, head: i ? null : g.label, ships: [s] })))
}

export function layoutOf({ groups, needs, w, h, span, now, phone, pad, wide, prev }) {
  const per = (w - pad.left - pad.right) / (span.to - span.from), ships = groups.flatMap((g) => g.ships), byPort = groups.some((g) => g.label)
  const box = { top: phone ? 158 : Math.max(150, h * 0.19), bottom: h - 112 }
  return phone ? rows({ groups: phoneGroups(groups, needs), ...box, phone }) : byPort ? rows({ groups, ...box }) : sea({ ships, ...box, per, wide, now, prev })
}
