import { METRICS, STU_DENOMINATOR, metricOf } from "./metrics"

/**
 * wasde.json (sütunlu) → ürün/bölge gruplarına indekslenmiş görünüm. Dosya biçimi için bkz.
 * `scripts/cbot-data/sources/wasde/store.mjs`. Burada hiçbir değer üretilmez, yalnız okunur;
 * eksik hücre `null` kalır (0 değil).
 */
const BASES = ["domestic", "metric"]

/** `item.values[i - start]`: yayın dizinine (i) göre değer; aralık dışı ve boş `null`. */
export const at = (item, i) => item?.values[i - item.start] ?? null

/** "2026/27" → "2025/26" (bir önceki pazarlama yılı). */
export function priorPeriod(period) {
  const m = /^(\d{4})\/(\d{2})$/.exec(period ?? "")
  if (!m) return null
  const year = Number(m[1]) - 1
  return `${year}/${String((year + 1) % 100).padStart(2, "0")}`
}

export const regionKey = (region) => region.toLowerCase().replace(/[^a-z]/g, "")

/** En çok kaç ondalık yazılmış (üst sınır 3): fiyat 4,70 → 2, verim 181,2 → 1, üretim → 0. */
export function decimalsOf(values) {
  let max = 0
  for (const v of values) {
    if (v === null) continue
    const frac = String(v).split(".")[1]
    if (frac && frac.length > max) max = frac.length
  }
  return Math.min(max, 3)
}

/** Oran: payda sıfır/negatif ya da biri eksikse `null`; bayat bir payı sessizce 0 yapmaz. */
export function ratio(numerator, denominator) {
  if (numerator === null || denominator === null || !(denominator > 0)) return null
  return (numerator / denominator) * 100
}

// Görünüm ve dashboard özeti aynı dosya nesnesini paylaşır; 5 bin seriyi iki kez indekslemeyelim.
const INDEXED = new WeakMap()

/** Dosyayı bir kez indeksler: { dates, releases, byProduct: Map(product → Map(grup kimliği → grup)) }. */
export function indexFile(file) {
  const cached = INDEXED.get(file)
  if (cached) return cached
  const { releases, dict, series } = file
  const byProduct = new Map()
  for (const [p, r, m, u, b, y, start, values] of series) {
    const product = dict.product[p]
    const region = dict.region[r]
    const basis = BASES[b]
    const groups = byProduct.get(product) ?? new Map()
    const id = `${region}|${basis}`
    const group = groups.get(id) ?? { id, region, basis, metrics: new Map() }
    const name = dict.metric[m]
    const metric = group.metrics.get(name.toLowerCase()) ?? { name, unit: dict.unit[u], items: new Map() }
    metric.items.set(dict.period[y], { start, values })
    group.metrics.set(name.toLowerCase(), metric)
    groups.set(id, group)
    byProduct.set(product, groups)
  }
  const index = { releases, dates: releases.map((r) => r.date), byProduct }
  INDEXED.set(file, index)
  return index
}

/**
 * Bölge seçenekleri: önce ABD (yerel birim, sonra metrik), dünya toplamları, sonra ülkeler.
 * `both`: aynı bölge iki tabanda da varsa seçenek adına taban eklenir (karışmasın).
 */
const LEAD = ["United States|domestic", "United States|metric", "World|metric", "Total Foreign|metric",
  "World Less China|metric", "Major Exporters|metric", "Major Importers|metric"]

export function groupsFor(index, product) {
  const groups = [...(index.byProduct.get(product)?.values() ?? [])]
  const rank = (g) => (LEAD.includes(g.id) ? LEAD.indexOf(g.id) : LEAD.length)
  const regionBases = new Map()
  for (const g of groups) regionBases.set(g.region, (regionBases.get(g.region) ?? 0) + 1)
  return groups
    .sort((a, b) => rank(a) - rank(b) || (a.region < b.region ? -1 : 1))
    .map((g) => ({ ...g, both: regionBases.get(g.region) > 1 }))
}

/**
 * Bir grubun kalemleri (`product`: ürüne özgü adlar için), katalog sırasında; her kalem
 * `get(period, i)` ile okunur. Stok/kullanım
 * kaynakta yoksa (şeker hazır verir) sonuç stoku ÷ kullanımdan türetilir ve `derived` işaretlenir.
 */
export function entriesOf(group, product) {
  const known = new Map()
  const extra = []
  for (const metric of group.metrics.values()) {
    const info = metricOf(metric.name, product)
    const entry = {
      key: metric.name.toLowerCase(),
      id: info?.id ?? null,
      label: info ? (info.label ?? info.id) : null,
      name: metric.name,
      unit: metric.unit,
      sub: Boolean(info?.sub),
      derived: false,
      periods: [...metric.items.keys()],
      decimals: decimalsOf([...metric.items.values()].flatMap((it) => it.values)),
      get: (period, i) => at(metric.items.get(period), i),
    }
    if (info) known.set(info.id, { entry, rank: info.rank })
    else extra.push(entry)
  }
  const stu = stuEntry(group, known)
  if (stu) known.set(stu.id, { entry: stu, rank: METRICS.findIndex((m) => m.id === "stu") })
  const ordered = [...known.values()].sort((a, b) => a.rank - b.rank).map((x) => x.entry)
  return [...ordered, ...extra]
}

function stuEntry(group, known) {
  if (known.has("stu")) return null
  const ending = known.get("ending")?.entry
  const denominator = known.get(STU_DENOMINATOR[group.basis])?.entry
  if (!ending || !denominator) return null
  return {
    key: "stu*",
    id: group.basis === "domestic" ? "stu" : "stuDomestic",
    label: group.basis === "domestic" ? "stu" : "stuDomestic",
    name: "Stocks to Use Ratio",
    unit: "%",
    sub: false,
    derived: true,
    periods: ending.periods.filter((p) => denominator.periods.includes(p)),
    decimals: 1,
    get: (period, i) => ratio(ending.get(period, i), denominator.get(period, i)),
  }
}

/** Seçilen yayında en az bir değeri olan pazarlama yılları, eskiden yeniye. */
export function periodsAt(entries, i) {
  const all = new Set(entries.flatMap((e) => e.periods))
  return [...all].filter((p) => entries.some((e) => e.get(p, i) !== null)).sort()
}
