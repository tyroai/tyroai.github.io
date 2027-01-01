import { useEffect, useMemo, useState } from "react"
import { readGzJson } from "@/cbot/data/gzJson"

const ARCHIVE_URL = `${import.meta.env.BASE_URL}cbot-archive/wasde-archive.json.gz`
let pending = null

export function loadWasdeArchive() {
  if (!pending) {
    pending = fetch(ARCHIVE_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`wasde arşivi: ${res.status}`)
        return readGzJson(res)
      })
      .catch((err) => {
        pending = null
        throw err
      })
  }
  return pending
}

export function mergeWasde(archive, live) {
  if (!archive?.releases?.length) return live
  const liveDates = new Set(live.releases.map((r) => r.date))
  const old = archive.releases.filter((r) => !liveDates.has(r.date))
  const releases = [...old, ...live.releases].sort((a, b) => (a.date < b.date ? -1 : 1))
  const pos = new Map(releases.map((r, i) => [r.date, i]))
  const dict = { product: [], region: [], metric: [], unit: [], period: [] }
  const slot = (name, value) => {
    let i = dict[name].indexOf(value)
    if (i < 0) i = dict[name].push(value) - 1
    return i
  }
  const merged = new Map()
  const add = (file, keep) => {
    const dates = file.releases.map((r) => r.date)
    for (const [p, r, m, u, b, y, start, values] of file.series) {
      const row = [
        slot("product", file.dict.product[p]),
        slot("region", file.dict.region[r]),
        slot("metric", file.dict.metric[m]),
        slot("unit", file.dict.unit[u]),
        b,
        slot("period", file.dict.period[y]),
      ]
      const key = row.join("|")
      const entry = merged.get(key) ?? { row, values: new Map() }
      values.forEach((v, k) => {
        const date = dates[start + k]
        if (v !== null && keep(date)) entry.values.set(pos.get(date), v)
      })
      merged.set(key, entry)
    }
  }
  add(archive, (date) => !liveDates.has(date))
  add(live, () => true)
  const series = []
  for (const { row, values } of merged.values()) {
    if (values.size === 0) continue
    const at = [...values.keys()]
    const start = Math.min(...at)
    const list = Array(Math.max(...at) - start + 1).fill(null)
    for (const [i, v] of values) list[i - start] = v
    series.push([...row, start, list])
  }
  return { ...live, releases, dict, series }
}

export function useWithArchive(live) {
  const [archive, setArchive] = useState(null)
  useEffect(() => {
    if (!live) return undefined
    let alive = true
    loadWasdeArchive()
      .then((file) => alive && setArchive(file))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [live])
  return useMemo(() => (live && archive ? mergeWasde(archive, live) : live), [live, archive])
}
