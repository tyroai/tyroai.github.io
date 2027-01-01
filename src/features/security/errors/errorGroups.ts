/**
 * Hata kaydında gruplama: aynı hata (bölüm · işlem · tür · durum · ileti) tek satır olur; kaç
 * kişide, kaç kez görüldüğü sayılır. Çok kişiye dokunan hata en üste çıkar. İletideki değişken
 * parçalar (GUID, uzun sayı, saat) anahtardan düşer: aynı hatanın her kaydı başka kimlik taşır.
 * Belge: `docs/features/hata-kaydi.md` › Gruplu görünüm.
 */

/** `errorsModel.toRow` çıktısının gruplamada kullanılan alanları. */
export interface ErrorRow {
  id: string
  at: string | null
  name: string
  email: string
  page: string
  area: string
  op: string
  kind: string
  status: number | string | null
  message: string
  detail: string
  build: string
}

export interface GroupPerson {
  name: string
  email: string
  count: number
  last: string | null
}

export interface ErrorGroup {
  key: string
  /** En yeni kayıt: ileti, ayrıntı ve bölüm bilgisi ondan okunur. */
  latest: ErrorRow
  count: number
  people: GroupPerson[]
  pages: string[]
  builds: string[]
  first: string | null
  last: string | null
  ids: string[]
}

const GUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi
const STAMP = /\b\d{4}-\d{2}-\d{2}(?:[t ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?z?)?\b/gi
const CLOCK = /\b\d{1,2}:\d{2}(?::\d{2})?\b/g
const LONG_NUMBER = /\b\d{3,}\b/g

/** İletinin değişken parçaları `#` olur; büyük-küçük harf ve boşluk farkı yok sayılır. */
export function messageKey(message: string): string {
  return String(message ?? "")
    .toLocaleLowerCase("tr")
    .replace(GUID, "#")
    .replace(STAMP, "#")
    .replace(CLOCK, "#")
    .replace(LONG_NUMBER, "#")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200)
}

/** Grup başlığı: değişken parçalar `…` olur (başlık tek bir kaydı anlatıyormuş gibi durmasın). */
export function displayMessage(message: string): string {
  return String(message ?? "")
    .replace(GUID, "…")
    .replace(STAMP, "…")
    .replace(CLOCK, "…")
    .replace(LONG_NUMBER, "…")
    .replace(/\s+/g, " ")
    .trim()
}

export function groupKey(r: ErrorRow): string {
  return [r.area, r.op, r.kind, r.status ?? "", messageKey(r.message)].join("\u0001")
}

const time = (at: string | null): number => {
  const ms = at ? Date.parse(at) : NaN
  return Number.isNaN(ms) ? 0 : ms
}

const personKey = (r: ErrorRow): string => r.email.trim().toLowerCase() || r.name.trim()

/** Değerleri sıklığa göre sıralar (eşitlikte ilk görülen önde), boşları atar. */
function byFrequency(values: string[]): string[] {
  const n = new Map<string, number>()
  for (const v of values) if (v) n.set(v, (n.get(v) ?? 0) + 1)
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([v]) => v)
}

/**
 * Satırlar → gruplar. Sıra: kişi sayısı, sonra kayıt sayısı, sonra en yeni kayıt (çoktan aza).
 * Grup içindeki kişiler en çok yaşayan önde.
 */
export function groupErrors(rows: readonly ErrorRow[]): ErrorGroup[] {
  const buckets = new Map<string, ErrorRow[]>()
  for (const r of rows) {
    const key = groupKey(r)
    const list = buckets.get(key)
    if (list) list.push(r)
    else buckets.set(key, [r])
  }
  const groups: ErrorGroup[] = []
  for (const [key, list] of buckets) {
    const sorted = [...list].sort((a, b) => time(b.at) - time(a.at))
    const people = new Map<string, GroupPerson>()
    for (const r of sorted) {
      const pk = personKey(r)
      const p = people.get(pk)
      if (p) p.count += 1
      else people.set(pk, { name: r.name, email: r.email, count: 1, last: r.at })
    }
    groups.push({
      key,
      latest: sorted[0],
      count: sorted.length,
      people: [...people.values()].sort((a, b) => b.count - a.count || time(b.last) - time(a.last)),
      pages: byFrequency(sorted.map((r) => r.page)),
      builds: byFrequency(sorted.map((r) => r.build)),
      first: sorted[sorted.length - 1].at,
      last: sorted[0].at,
      ids: sorted.map((r) => r.id),
    })
  }
  return groups.sort(
    (a, b) => b.people.length - a.people.length || b.count - a.count || time(b.last) - time(a.last),
  )
}
