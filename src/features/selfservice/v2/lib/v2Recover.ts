import { ErpWriteError } from "@/features/selfservice/lib/erpWrite"
import { readV2Drafts, type V2Drafts } from "@/features/selfservice/v2/lib/v2Api"
import { onSessionClear } from "@/lib/sessionCache"

/**
 * Belirsiz sonuçlu yazım: ERP yavaşken istek zaman aşımına düşer ama kayıt arkada geç de olsa
 * yazılabilir. Aynı formu yeniden göndermek o zaman kaydı çoklar. Burada belirsiz hatada önce
 * taslaklar yeniden okunur: kayıt oluşmuşsa o kullanılır, oluşmamışsa "ERP yavaş" hatası döner ve
 * aynı yazım bir sonraki denemede önce yine listeye bakar (`pending`).
 */

type Err = { kind?: string; code?: string | null } | null | undefined

/** İsteğin ERP'ye ulaşıp ulaşmadığı bilinmiyor: tarayıcı bekleyip kesti ya da ERP zaman aşımı. */
export function unsure(err: unknown): boolean {
  const e = err as Err
  if (e?.kind === "network" || e?.kind === "unavailable") return true
  return /\btimeout\b/.test(e?.code ?? "")
}

/** "ERP yavaş" hatası: formda `selfService.erp.error.slow`, listede `v2.error.timeout` (kodda timeout). */
export function slowError(err: unknown): ErpWriteError {
  const e = err as Err & { message?: string }
  const out = new ErpWriteError("slow", e?.message || "timeout")
  ;(out as { code: string | null }).code = /\btimeout\b/.test(e?.code ?? "")
    ? (e?.code ?? "timeout")
    : `${e?.code ? `${e.code} · ` : ""}timeout`
  return out
}

// Son okunan taslak listesinin kimlikleri (`useV2Drafts` her okumada günceller) + bu oturumda
// yazılanlar: eşleşme yalnız bunların DIŞINDA aranır, önceden var olan benzer kayıt karışmaz.
const seen = new Set<string>()
export function rememberDrafts(d: V2Drafts | null | undefined) {
  if (!d) return
  for (const l of d.leaves ?? []) seen.add(`l:${l.id}`)
  for (const a of d.advances ?? []) seen.add(`a:${a.number}`)
  for (const e of d.expenses ?? []) {
    seen.add(`e:${e.number}`)
    for (const x of e.lines ?? []) seen.add(`x:${x.id}`)
  }
}

// Belirsiz kalan ya da onaya gönderimi düşen yazım: parmak izi → o anki bilinen kimlikler.
// Aynı yazım yeniden gelince önce listeye bakılır; 15 dk sonra unutulur.
type Pending = { known: Set<string>; at: number }
const pending = new Map<string, Pending>()
const TTL = 15 * 60_000
/** Yazım (onaya gönderim dahil) tamamlandı: parmak izi unutulur. */
export const settled = (fp: string) => pending.delete(fp)
export const clearPending = () => {
  pending.clear()
  seen.clear()
}
// Parmak izleri kişinin tarih ve tutarlarını taşır: çıkışta silinir.
onSessionClear(clearPending, "v2Recover")

const day = (v: unknown) => String(v ?? "").slice(0, 10)
const same = (a: unknown, b: unknown) =>
  String(a ?? "")
    .trim()
    .toLocaleLowerCase("tr") ===
  String(b ?? "")
    .trim()
    .toLocaleLowerCase("tr")
const num = (a: unknown, b: unknown) => Number(a) === Number(b)

/** Taslaklarda yeni (bilinmeyen) kaydı bulur; dönüş kaydın anahtarı (`seen` biçimi) ve değeri. */
export type Finder = (d: V2Drafts, known: Set<string>) => { key: string; value: unknown } | null

export const find = {
  leave:
    (r: { type: string; start: string; end: string }): Finder =>
    (d, known) => {
      const l = d.leaves.find(
        (x) =>
          !known.has(`l:${x.id}`) &&
          same(x.type, r.type) &&
          day(x.start) === day(r.start) &&
          day(x.end) === day(r.end),
      )
      return l ? { key: `l:${l.id}`, value: l.id } : null
    },
  advance:
    (r: { date: string; amount: number; currency: string }): Finder =>
    (d, known) => {
      const a = d.advances.find(
        (x) =>
          !known.has(`a:${x.number}`) &&
          day(x.date) === day(r.date) &&
          num(x.amount, r.amount) &&
          same(x.currency, r.currency),
      )
      return a ? { key: `a:${a.number}`, value: a.number } : null
    },
  expense:
    (r: { title: string; company: string }): Finder =>
    (d, known) => {
      const e = d.expenses.find(
        (x) => !known.has(`e:${x.number}`) && same(x.title, r.title) && same(x.company, r.company),
      )
      return e ? { key: `e:${e.number}`, value: e.number } : null
    },
  line:
    (r: { number: string; date: unknown; amount: unknown }): Finder =>
    (d, known) => {
      const e = d.expenses.find((x) => x.number === r.number)
      const l = e?.lines.find(
        (x) => !known.has(`x:${x.id}`) && day(x.date) === day(r.date) && num(x.amount, r.amount),
      )
      return l ? { key: `x:${l.id}`, value: l.id } : null
    },
}

// Geç yazımı yakalamak için iki bakış: hemen sonra ve biraz bekleyip.
export const VERIFY_DELAYS = [1500, 5000]
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const read = () => readV2Drafts().catch(() => null)

async function look<T>(test: (d: V2Drafts) => T | null): Promise<T | null> {
  for (const ms of VERIFY_DELAYS) {
    await wait(ms)
    const d = await read()
    const hit = d ? test(d) : null
    if (hit != null) return hit
  }
  return null
}

/**
 * Yeni kayıt açan yazım; dönüş kaydın kimliği (`create`ın döndürdüğü ya da listede bulunan).
 * Belirsiz hatada kayıt taslaklarda aranır; bulunamazsa `slowError`. `hold`: ardından onaya gönderim
 * var — parmak izi `settled`e kadar tutulur, gönderim düşerse yeniden denemede taslak yeniden açılmaz.
 */
export async function guardedCreate(
  fp: string,
  prefix: string,
  finder: Finder,
  create: () => Promise<unknown>,
  hold = false,
): Promise<unknown> {
  const p = pending.get(fp)
  const fresh = p && Date.now() - p.at < TTL ? p : null
  const known = fresh?.known ?? new Set(seen)
  const take = (hit: { key: string; value: unknown }) => {
    seen.add(hit.key)
    if (!hold) pending.delete(fp)
    return hit.value
  }
  if (fresh) {
    const d = await read()
    const hit = d ? finder(d, known) : null
    if (hit) return take(hit)
  }
  pending.set(fp, { known, at: fresh?.at ?? Date.now() })
  try {
    const value = await create()
    if (value != null && value !== "") seen.add(`${prefix}:${value}`)
    if (!hold) pending.delete(fp)
    return value
  } catch (err) {
    if (!unsure(err)) {
      pending.delete(fp)
      throw err
    }
    const hit = await look((d) => finder(d, known))
    if (hit) return take(hit)
    throw slowError(err)
  }
}

/**
 * Kaydı listeden çıkaran iş (sil, onaya gönder, kalem sil). Belirsiz hatada liste okunur: kayıt
 * artık yoksa iş olmuş sayılır; hâlâ varsa `slowError` (yeniden denemek güvenli).
 */
export async function settleGone(job: () => Promise<unknown>, gone: (d: V2Drafts) => boolean) {
  try {
    await job()
  } catch (err) {
    if (!unsure(err)) throw err
    if (await look((d) => (gone(d) ? true : null))) return
    throw slowError(err)
  }
}

export const gone = {
  leave: (id: number) => (d: V2Drafts) => !d.leaves.some((x) => x.id === id),
  advance: (number: string) => (d: V2Drafts) => !d.advances.some((x) => x.number === number),
  expense: (number: string) => (d: V2Drafts) => !d.expenses.some((x) => x.number === number),
  line: (number: string, id: number) => (d: V2Drafts) =>
    !d.expenses.find((x) => x.number === number)?.lines.some((x) => x.id === id),
}

/** Belirsiz hatada güncelleme yeniden denenmez (ERP zaten yavaş); hata "ERP yavaş"a çevrilir. */
export async function settleUpdate<T>(job: () => Promise<T>): Promise<T> {
  try {
    return await job()
  } catch (err) {
    throw unsure(err) ? slowError(err) : err
  }
}

/** Düzenlenen masrafın ERP'deki güncel kalem kimlikleri (önceki kaydetme yarıda kaldıysa). */
export async function freshLines(number: string): Promise<number[] | null> {
  const d = await read()
  const e = d?.expenses.find((x) => x.number === number)
  return e ? e.lines.map((l) => l.id) : null
}
