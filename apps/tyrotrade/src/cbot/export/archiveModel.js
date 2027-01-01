
export const PRODUCT_EN = {
  corn: "Corn",
  wheat: "Wheat",
  soybean: "Soybeans",
  soymeal: "Soybean Meal",
  soyoil: "Soybean Oil",
}

const WASDE_UNIT = "Million Metric Tons"

export const shortMy = (my) => `${String(my).slice(-2)}/${String(my + 1).slice(-2)}`
export const longMy = (my) => `${my}/${my + 1}`

const ES = { date: 0, my: 1, week: 2, netSales: 3, exports: 4, outstanding: 5, accumulated: 6, nextOutstanding: 7, nextNetSales: 8 }

function bySeason(rows, pick, shift = 0) {
  const out = new Map()
  for (const r of rows) {
    const v = pick(r)
    if (v == null) continue
    const my = r[ES.my] + shift
    if (!out.has(my)) out.set(my, [])
    out.get(my)[r[ES.week] - 1] = v
  }
  return out
}

const commitmentsOf = (rows) =>
  bySeason(rows, (r) => (r[ES.accumulated] == null || r[ES.outstanding] == null ? null : r[ES.accumulated] + r[ES.outstanding]))

const SOLD_SPAN = 14

const atWeek = (map, my, week) => map.get(my)?.[Math.min(week, map.get(my)?.length ?? 0) - 1] ?? null

function soldRows(map, psd, current, week, shift = 0) {
  const out = []
  for (let my = current - SOLD_SPAN + 1; my <= current; my++) {
    const value = atWeek(map, my + shift, week)
    if (value != null) out.push({ my, value, total: psd.get(my + shift) ?? null })
  }
  return out
}

export function seasonProgress(rows, wasde, product) {
  if (!rows?.length) return null
  const last = rows.at(-1)
  const current = last[ES.my]
  const week = last[ES.week]
  return { current, week, weekEnding: last[ES.date], rows: soldRows(commitmentsOf(rows), psdExports(wasde, product), current, week) }
}

function lastSeasons(map, current, count) {
  const out = []
  for (let my = current - count + 1; my <= current; my++) if (map.has(my)) out.push(my)
  return out
}

export function psdExports(wasde, product) {
  const out = new Map()
  if (!wasde?.series) return out
  const d = wasde.dict
  for (const [p, r, m, u, , y, , values] of wasde.series) {
    if (d.product[p] !== product || d.region[r] !== "United States" || d.metric[m] !== "Exports") continue
    if (d.unit[u] !== WASDE_UNIT) continue
    const last = values.filter((v) => v != null).at(-1)
    if (last == null) continue
    const my = Number(String(d.period[y]).slice(0, 4))
    out.set(my, Math.round(last * 1000))
  }
  return out
}

function destinations(ins, product, week) {
  const block = ins?.destinations?.[product]
  if (!block) return null
  const byMy = new Map()
  for (const [, my, w, dest, value] of block.rows) {
    if (!byMy.has(my)) byMy.set(my, new Map())
    const row = byMy.get(my).get(dest) ?? { toWeek: 0, total: 0 }
    row.total += value
    if (w <= week) row.toWeek += value
    byMy.get(my).set(dest, row)
  }
  return { names: block.names, byMy }
}

export function buildArchiveModel({ es, ins, wasde, product, countries = null }) {
  const rows = es?.products?.[product]
  if (!rows?.length) return null
  const last = rows.at(-1)
  const current = last[ES.my]
  const week = last[ES.week]
  const accumulated = bySeason(rows, (r) => r[ES.accumulated])
  const commitments = commitmentsOf(rows)
  const newCrop = bySeason(rows, (r) => r[ES.nextOutstanding], 1)
  const psd = psdExports(wasde, product)
  const sold = soldRows(commitments, psd, current, week)
  const soldNew = soldRows(newCrop, psd, current, week, 1).map((r) => ({ my: r.my, target: r.my + 1, value: r.value, total: r.total }))

  return {
    product,
    name: PRODUCT_EN[product] ?? product,
    unit: es.unit ?? "MT",
    current,
    week,
    weekEnding: last[ES.date],
    blocks: {
      accumulated: { map: accumulated, seasons: lastSeasons(accumulated, current, 13) },
      commitments: { map: commitments, seasons: lastSeasons(commitments, current, 7) },
      newCrop: { map: newCrop, seasons: lastSeasons(newCrop, current + 1, 7) },
    },
    data: rows,
    psd,
    sold,
    soldNew,
    countries,
    destinations: ins?.national?.[product] ? destinations(ins, product, week) : null,
    sources: { es: es.source, ins: ins?.source, wasde: wasde?.source },
  }
}

export function average(values) {
  const nums = values.filter((v) => typeof v === "number")
  return nums.length === values.length && nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null
}
