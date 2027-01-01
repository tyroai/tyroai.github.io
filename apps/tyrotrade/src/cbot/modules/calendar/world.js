
export const PHASES = ["plant", "mid", "harvest"]

const span = (v) => (Array.isArray(v) && v.length === 2 ? { begin: v[0], end: v[1] } : null)

export function worldRows(world) {
  if (!world?.columns || !Array.isArray(world.rows)) return []
  const col = Object.fromEntries(world.columns.map((name, i) => [name, i]))
  return world.rows.map((row) => ({
    cc: row[col.cc],
    product: row[col.product],
    season: row[col.season] ?? null,
    label: row[col.label] ?? null,
    share: row[col.share] ?? null,
    plant: span(row[col.plant]),
    mid: span(row[col.mid]),
    harvest: span(row[col.harvest]),
    chartUrl: row[col.chartUrl] ?? null,
    published: row[col.published] ?? null,
  }))
}

export function countriesFor(world, product) {
  const meta = world?.products?.[product]
  const ranking = meta?.ranking ?? []
  const rank = new Map(ranking.map(([cc, share, mmt], i) => [cc, { rank: i + 1, globalShare: share, mmt }]))
  const maps = new Map((world?.maps ?? []).filter((m) => m.product === product).map((m) => [m.cc, m]))
  const groups = new Map()
  for (const row of worldRows(world)) {
    if (row.product !== product) continue
    if (!groups.has(row.cc)) groups.set(row.cc, [])
    groups.get(row.cc).push(row)
  }
  return [...groups.entries()]
    .map(([cc, seasons]) => ({
      cc,
      rank: rank.get(cc)?.rank ?? null,
      globalShare: rank.get(cc)?.globalShare ?? null,
      mmt: rank.get(cc)?.mmt ?? null,
      seasons: seasons
        .map((s, i) => ({ ...s, order: i }))
        .sort((a, b) => (b.share ?? -1) - (a.share ?? -1) || a.order - b.order),
      map: maps.get(cc) ?? null,
    }))
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.cc.localeCompare(b.cc))
}

export function pickCountries(countries, country) {
  return country === "all" ? countries : countries.filter((c) => c.cc === country)
}

export function productMeta(world, product) {
  const meta = world?.products?.[product]
  return meta ? { pageUrl: meta.pageUrl, rankingPeriod: meta.rankingPeriod } : null
}

export function publishedMonths(countries) {
  return [...new Set(countries.flatMap((c) => c.seasons.map((s) => s.published)).filter(Boolean))].sort()
}
