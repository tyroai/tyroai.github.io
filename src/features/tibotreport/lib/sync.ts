import { BASE, mergeRows, type Method, type Row } from "./rows"
import type { Saved } from "./store"

export interface Page {
  rows: Row[]
  next: string | null
  asOf: string
  method: Method
}
export type Read = (query: Record<string, string>) => Promise<Page>

// Görevli her ayı 4 isteğe böler; Ticket 2 saniyede 20 istek kabul ediyor. Üç kol sınıra takılmaz
// (ölçülen ~10 sn), dört kolda istekler geri çevrilmeye başlıyor.
const LANES = 3
/** Yenilemede geriye pay: son çekim sürerken değişen talep kaçmasın. */
const OVERLAP_MS = 10 * 60_000
/** Geçici hatadan sonra beklemeler; hepsi biterse çekim durur. */
const RETRY_MS = [1500, 3000, 6000]
type Wait = (ms: number) => Promise<void>

async function readPage(read: Read, ask: Record<string, string>, wait: Wait): Promise<Page> {
  for (let tries = 0; ; tries++) {
    try {
      return await read(ask)
    } catch (err) {
      const status = (err as { status?: number })?.status ?? -1
      if (![0, 429, 502].includes(status) || tries >= RETRY_MS.length) throw err
      await wait(RETRY_MS[tries])
    }
  }
}

/** Bir süzgecin bütün sayfaları. `stopped` doğruysa yeni sayfa istenmez. */
async function drain(
  read: Read,
  query: Record<string, string>,
  wait: Wait,
  stopped: () => boolean = () => false,
) {
  const pages: Page[] = []
  let after: string | null = null
  do {
    const ask: Record<string, string> = after ? { ...query, after } : query
    const page: Page = await readPage(read, ask, wait)
    pages.push(page)
    after = page.next
  } while (after && !stopped())
  return pages
}

const later: Wait = (ms) => new Promise((done) => setTimeout(done, ms))

/** `BASE`den bugüne aylar (Türkiye saatiyle): [ayın ilki, sonraki ayın ilki]. */
export function monthsUntil(now: Date): [string, string][] {
  const out: [string, string][] = []
  const d = new Date(`${BASE}T00:00:00Z`)
  const today = now.getTime() + 3 * 3_600_000
  while (d.getTime() <= today) {
    const from = d.toISOString().slice(0, 10)
    d.setUTCMonth(d.getUTCMonth() + 1)
    out.push([from, d.toISOString().slice(0, 10)])
  }
  return out
}

/** Ayın başladığı ve bittiği an; `rows` yalnız bitince. */
export type OnMonth = (from: string, rows: Row[] | null) => void

/** İlk çekim: aylar yan yana. */
export async function pullAll(
  read: Read,
  onMonth: OnMonth = () => {},
  { now = new Date(), wait = later } = {},
): Promise<Saved> {
  const queue = monthsUntil(now)
  const pages: Page[] = []
  let failed = false
  await Promise.all(
    Array.from({ length: LANES }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        onMonth(next[0], null)
        const month = await drain(read, { from: next[0], to: next[1] }, wait, () => failed)
        pages.push(...month)
        // Bir kol düştüyse süren kolların ilerlemesi ekrandaki hatayı örtmesin.
        if (failed) return
        onMonth(
          next[0],
          month.flatMap((p) => p.rows),
        )
      }
    }),
  ).catch((err) => {
    // Bir kol düştüyse ötekiler boşuna sürmesin.
    failed = true
    queue.length = 0
    throw err
  })
  return settle([], pages)
}

/** Yenile: yalnız son çekimden beri açılan ya da değişen talepler. */
export async function pullChanges(read: Read, saved: Saved, { wait = later } = {}): Promise<Saved> {
  const since = new Date(Date.parse(saved.asOf) - OVERLAP_MS).toISOString()
  return settle(saved.rows, await drain(read, { since }, wait))
}

/** En eski sayfanın anı geçerlidir: sonraki yenileme arada değişeni de alsın. */
function settle(old: Row[], pages: Page[]): Saved {
  return {
    rows: mergeRows(
      old,
      pages.flatMap((p) => p.rows),
    ),
    asOf: pages.map((p) => p.asOf).sort()[0],
    method: pages[0].method,
  }
}
