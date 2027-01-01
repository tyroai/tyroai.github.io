// Bitiş tahmini: kalan iş, kişilerin gerçekten boş olan zamanına öncelik sırasıyla yerleştirilir ve yüzlerce kez denenir.
// Aynı deneme her planda aynı şansı kullanır; iki planın farkı bu yüzden yalnız planın farkıdır.
import { rng } from "@tyro/ui"
import { BONDS, PORTFOLIO, TEAM, PHASES } from "./build.js"
import { REST, workDays } from "./calendar.js"

export const TRIALS = 240
const FAR = 78, K = PHASES.length, NP = PORTFOLIO.length
const luck = (() => { let a; return () => { if (!a) { const r = rng("bitis-sansi"); a = new Float32Array(NP * K * TRIALS); for (let i = 0; i < a.length; i++) a[i] = Math.exp(Math.min(2.2, Math.max(-1.8, r.gauss())) * 0.17 + 0.012) } return a } })()
const order = [...PORTFOLIO].sort((a, b) => a.prio - b.prio)
const pi = new Map(PORTFOLIO.map((p) => [p.id, p.i])), who = new Map(TEAM.map((p) => [p.id, p.i]))
const share = Float32Array.from({ length: FAR }, (_, w) => (workDays(w) / 5) * (w === 0 ? REST : 1))

/**
 * simulate(durum, izin payı (kişi, hafta) → %, { calm, noLeave, noLimit, noBond })
 * → Map("proje-aşama" → sıralı bitiş günleri) ; bitmiş aşamalar yok
 */
export function simulate(s, awayOf, { calm = false, noLeave = false, noLimit = false, noBond = false } = {}) {
  const N = calm ? 1 : TRIALS, NT = TEAM.length, L = luck()
  const cap = new Float32Array(FAR * NT)
  for (let w = 0; w < FAR; w++) for (let i = 0; i < NT; i++) cap[w * NT + i] = noLimit ? 1e6 : Math.max(0, TEAM[i].base - (noLeave ? 0 : awayOf(TEAM[i].id, w))) * share[w]
  // İşler: proje önceliği, sonra aşama sırası
  const jobs = [], slot = new Map()
  for (const P of order) for (let k = 0; k < K; k++) {
    const segs = s.segs.filter((x) => x.pr === P.id && x.k === k && x.w + x.n > 0)
    if (!segs.length) continue
    const started = s.segs.some((x) => x.pr === P.id && x.k === k && x.w < 0), first = !jobs.some((j) => j.pr === P.id)
    const list = segs.map((x) => { let rem = 0; for (let w = Math.max(0, x.w); w < x.w + x.n; w++) rem += x.pct * share[w]; return { i: x.p ? who.get(x.p) : -1, pool: x.p ? null : TEAM.filter((t) => t.skills[x.skill] >= 1).map((t) => t.i), w: Math.max(0, x.w), end: x.w + x.n, pct: x.rate ?? x.pct, rem: rem * (started && first ? 1 + P.debt : 1) } })
    slot.set(`${P.id}-${k}`, jobs.length)
    jobs.push({ pr: P.id, k, segs: list, from: Math.min(...list.map((x) => x.w)), end: Math.max(...list.map((x) => x.end)), luck: (pi.get(P.id) * K + k) * TRIALS, prev: jobs.length && jobs[jobs.length - 1].pr === P.id ? jobs.length - 1 : -1, need: [] })
  }
  if (!noBond) for (const b of BONDS) { const a = slot.get(b.from), z = slot.get(b.to); if (a != null && z != null) jobs[z].need.push(a) }
  const J = jobs.length, out = jobs.map(() => new Float32Array(N)), off = [], tot = new Float32Array(J), left = new Float32Array(NT), job = new Float32Array(J), pos = new Int16Array(J)
  let m = 0
  for (const j of jobs) { off.push(m); m += j.segs.length }
  const rem = new Float32Array(m)
  for (let t = 0; t < N; t++) {
    let open = J
    for (let j = 0; j < J; j++) { const x = jobs[j], f = calm ? 1 : L[x.luck + t]; let z = 0; for (let c = 0; c < x.segs.length; c++) z += rem[off[j] + c] = x.segs[c].rem * f; tot[j] = job[j] = z; pos[j] = -1 }
    for (let w = 0; w < FAR && open; w++) {
      left.set(cap.subarray(w * NT, (w + 1) * NT))
      const f = share[w]
      if (!f) continue
      for (let j = 0; j < J; j++) {
        const x = jobs[j]
        if (pos[j] >= 0 || w < x.from) continue
        if (x.prev >= 0 && pos[x.prev] < 0 && job[x.prev] > 0.25 * tot[x.prev]) continue
        let wait = false
        for (const n of x.need) if (pos[n] < 0) wait = true
        if (wait) continue
        let part = 0
        for (let c = 0; c < x.segs.length; c++) {
          const y = x.segs[c], q = off[j] + c
          if (rem[q] <= 0 || w < y.w) continue
          const want = y.pct * 1.08 * f, ask = Math.min(rem[q], want)
          let give = 0
          if (y.i >= 0) { give = Math.min(ask, left[y.i]); left[y.i] -= give } else for (const i of y.pool) { const g = Math.min(ask - give, left[i]); if (g > 0) { left[i] -= g; give += g } if (give >= ask) break }
          rem[q] -= give; job[j] -= give
          part = Math.max(part, want ? give / want : 0)
        }
        if (job[j] < 0.5) {
          // Son aşama bir öncekinden önce bitemez
          let d = w * 7 + Math.min(4, Math.ceil(part * 5) - 1)
          if (x.prev >= 0) { if (pos[x.prev] < 0) { job[j] = 0.4; continue } d = Math.max(d, out[x.prev][t]) }
          pos[j] = w; out[j][t] = d; open--
        }
      }
    }
    for (let j = 0; j < J; j++) if (pos[j] < 0) out[j][t] = FAR * 7
  }
  return new Map(jobs.map((x, j) => [`${x.pr}-${x.k}`, out[j].sort()]))
}
export const quantile = (a, q) => a[Math.min(a.length - 1, Math.floor(a.length * q))]
