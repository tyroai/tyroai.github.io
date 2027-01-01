// Yükleme yüzdesi: biten aylar ve sürmekte olanların süreye göre tahmini. Kurallar: geri gitmez, ay
// bitmeden tamam sayılmaz, Ticket yavaşlarsa yavaşlar ama durmaz.

export interface Job {
  /** Ayın ilk günü (`yyyy-mm-01`). */
  key: string
  state: "wait" | "busy" | "done"
  /** Başladığı an (ms, `performance.now`). */
  at: number
  count: number
  /** Konulara göre adet (`lib/doc.ts` › TOPIC_KEYS sırası). */
  topics: number[]
}

/** Bir ay çoğunlukla bu kadar sürer (ölçülen 1,5–3,5 sn). */
const WANT_MS = 2200
const CAP = 0.94
const SLOW_MS = 9000

function shareOf(job: Job, now: number): number {
  if (job.state === "done") return 1
  if (job.state === "wait") return 0
  return CAP * (1 - Math.exp((-1.6 * Math.max(0, now - job.at)) / WANT_MS))
}

/** Bütün ayların yüzdesi, 0–99 (yüz, yalnız rapor hazır olunca). */
export const percentOf = (jobs: Job[], now: number): number =>
  jobs.length
    ? Math.min(99, (jobs.reduce((n, j) => n + shareOf(j, now), 0) / jobs.length) * 100)
    : 0

/** Beklenenden çok uzun süren ay var mı. */
export const isSlow = (jobs: Job[], now: number): boolean =>
  jobs.some((j) => j.state === "busy" && now - j.at > SLOW_MS)

export const waiting = (keys: string[]): Job[] =>
  keys.map((key) => ({ key, state: "wait", at: 0, count: 0, topics: [] }))

/** Barkod: `bars` çizgi, konulara payları kadar; çizgi sayısı korunur. */
export function barsOf({ count, topics }: Pick<Job, "count" | "topics">, bars = 26): number[] {
  if (!count) return []
  const exact = topics.map((n) => (n / count) * bars)
  const whole = exact.map(Math.floor)
  const order = exact.map((_, k) => k).sort((a, b) => exact[b] - whole[b] - (exact[a] - whole[a]))
  for (let left = bars - whole.reduce((n, c) => n + c, 0), i = 0; left > 0; left--, i++)
    whole[order[i]]++
  return whole.flatMap((n, k) => new Array<number>(n).fill(k))
}
