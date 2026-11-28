import { DATAVERSE_URL, FREIGHT_DATAVERSE_URL } from "@/lib/msal"
import { compileFilter, UnsupportedFilter } from "./odataFilter"
import { getTable } from "./demoData"

/**
 * DEMO: Dataverse istekleri kurgusal tablolardan (demoData.js) cevaplanır.
 * Sorgu gerçek gibi işlenir: `$filter`, `$orderby`, `$top`, `$select`, `$count`,
 * `$apply` (filter + groupby + aggregate). Yazmalar bellekte kalır.
 */

const BASES = [...new Set([FREIGHT_DATAVERSE_URL, DATAVERSE_URL])]
  .filter(Boolean)
  .map((u) => `${String(u).replace(/\/+$/, "")}/api/data/v9.2/`)

/** Adres bir Dataverse adresi mi; öyleyse `/api/data/v9.2/`den sonraki yol. */
export function matchDataverse(url) {
  const s = String(url)
  const base = BASES.find((b) => s.startsWith(b))
  if (base) return s.slice(base.length)
  // Aktarıcı yolu (/api/dv/…) da aynı tablolara gider.
  const i = s.indexOf("/api/dv/")
  return i >= 0 ? s.slice(i + "/api/dv/".length) : null
}

const json = (body, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; odata.metadata=minimal" },
  })

const FV = "@OData.Community.Display.V1.FormattedValue"

function project(row, select) {
  if (!select) return row
  const out = {}
  for (const f of select) {
    if (f in row) out[f] = row[f]
    else out[f] = null
    if (`${f}${FV}` in row) out[`${f}${FV}`] = row[`${f}${FV}`]
  }
  for (const k of Object.keys(row)) if (k.startsWith("@odata") || k.startsWith("_")) out[k] = row[k]
  return out
}

function order(rows, spec) {
  const keys = spec.split(",").map((s) => {
    const [field, dir] = s.trim().split(/\s+/)
    return { field, desc: dir?.toLowerCase() === "desc" }
  })
  return [...rows].sort((a, b) => {
    for (const { field, desc } of keys) {
      const x = a[field]
      const y = b[field]
      if (x === y) continue
      if (x === null || x === undefined) return 1
      if (y === null || y === undefined) return -1
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))
      return desc ? -c : c
    }
    return 0
  })
}

function keyOf(row, key) {
  const k = key.replace(/^'|'$/g, "").toLowerCase()
  if (k.includes("=")) {
    // Alternatif anahtar: alan='değer',alan2='değer'
    return k.split(",").every((part) => {
      const [f, v] = part.split("=")
      return String(row[f.trim()] ?? "").toLowerCase() === v.trim().replace(/^'|'$/g, "")
    })
  }
  return Object.entries(row).some(
    ([f, v]) => (f.endsWith("id") || f === "mserp_recid") && String(v).toLowerCase() === k,
  )
}

/* ── $apply: filter(...)/groupby((a,b),aggregate(x with sum as t,$count as n)) ── */
function splitTop(src, sep) {
  const out = []
  let depth = 0
  let quote = false
  let cur = ""
  for (const c of src) {
    if (c === "'") quote = !quote
    if (!quote) {
      if (c === "(" || c === "[") depth++
      if (c === ")" || c === "]") depth--
      if (depth === 0 && c === sep) {
        out.push(cur)
        cur = ""
        continue
      }
    }
    cur += c
  }
  out.push(cur)
  return out
}

function inner(s, head) {
  const t = s.trim()
  return t.startsWith(`${head}(`) && t.endsWith(")") ? t.slice(head.length + 1, -1) : null
}

function applyQuery(rows, apply) {
  let out = rows
  for (const step of splitTop(apply, "/")) {
    const f = inner(step, "filter")
    if (f !== null) {
      try {
        out = out.filter(compileFilter(f))
      } catch (err) {
        if (!(err instanceof UnsupportedFilter)) throw err
        console.warn("[demo] $apply süzgeci anlaşılmadı:", f)
      }
      continue
    }
    const g = inner(step, "groupby")
    if (g !== null) {
      const [fieldsPart, aggPart] = splitTop(g, ",").reduce(
        (acc, p) => {
          if (acc[1] !== null || p.trim().startsWith("aggregate(")) acc[1] = (acc[1] ? `${acc[1]},` : "") + p
          else acc[0] = (acc[0] ? `${acc[0]},` : "") + p
          return acc
        },
        ["", null],
      )
      const fields = fieldsPart.trim().replace(/^\(|\)$/g, "").split(",").map((s) => s.trim()).filter(Boolean)
      const aggs = aggPart ? parseAggs(inner(aggPart, "aggregate")) : []
      const groups = new Map()
      for (const r of out) {
        const key = JSON.stringify(fields.map((x) => r[x] ?? null))
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push(r)
      }
      out = [...groups.values()].map((list) => {
        const o = {}
        for (const x of fields) o[x] = list[0][x] ?? null
        for (const a of aggs) o[a.as] = aggregate(list, a)
        return o
      })
      continue
    }
    const a = inner(step, "aggregate")
    if (a !== null) {
      const aggs = parseAggs(a)
      const o = {}
      for (const ag of aggs) o[ag.as] = aggregate(out, ag)
      out = [o]
    }
  }
  return out
}

function parseAggs(src) {
  return splitTop(src ?? "", ",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const m = /^(\$count)\s+as\s+(\w+)$/i.exec(s)
      if (m) return { op: "count", as: m[2] }
      const n = /^(\w+)\s+with\s+(\w+)\s+as\s+(\w+)$/i.exec(s)
      return n ? { field: n[1], op: n[2].toLowerCase(), as: n[3] } : null
    })
    .filter(Boolean)
}

function aggregate(list, a) {
  if (a.op === "count") return list.length
  const vals = list.map((r) => Number(r[a.field])).filter((v) => Number.isFinite(v))
  if (a.op === "sum") return Math.round(vals.reduce((s, v) => s + v, 0) * 100) / 100
  if (a.op === "max") return vals.length ? Math.max(...vals) : null
  if (a.op === "min") return vals.length ? Math.min(...vals) : null
  if (a.op === "average") return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null
  if (a.op === "countdistinct") return new Set(list.map((r) => r[a.field])).size
  return null
}

const missing = new Set()

/** Dataverse isteğini kurgusal veriden cevaplar. */
export async function routeDataverse(rest, init = {}) {
  const method = (init.method || "GET").toUpperCase()
  const [pathPart, query = ""] = rest.split("?")
  const path = decodeURIComponent(pathPart)

  if (path.startsWith("$batch")) return json({ responses: [] })
  // WhoAmI ve benzeri işlevler
  if (/^WhoAmI/i.test(path)) {
    return json({ UserId: "0d3f9a52-6b1e-4c7a-9e21-5a8c3f1b7d01", BusinessUnitId: "1", OrganizationId: "1" })
  }
  if (/^EntityDefinitions/i.test(path)) return json({ value: [] })

  const m = /^([A-Za-z0-9_]+)(?:\(([^)]*)\))?(\/.*)?$/.exec(path)
  if (!m) return json({ value: [] })
  const [, set, key, sub] = m
  const rows = getTable(set)
  if (!rows) {
    if (!missing.has(set)) {
      missing.add(set)
      console.info("[demo] tablo kurgusal veride yok, boş döner:", set)
    }
    if (method !== "GET") return json(null, 204)
    return json({ value: [] })
  }

  if (method !== "GET") {
    if (key) {
      const row = rows.find((r) => keyOf(r, key))
      if (method === "DELETE" && row) rows.splice(rows.indexOf(row), 1)
      else if (row && init.body) Object.assign(row, JSON.parse(String(init.body)))
      else if (!row && init.body && method === "PATCH") rows.push(JSON.parse(String(init.body)))
    } else if (method === "POST" && init.body) {
      const body = JSON.parse(String(init.body))
      rows.push(body)
      return json(body, 201)
    }
    return json(null, 204)
  }

  const params = new URLSearchParams(query)
  if (key) {
    const row = rows.find((r) => keyOf(r, key))
    if (!row) return json({ error: { code: "0x80040217", message: "not found" } }, 404)
    return json(sub ? { value: [] } : row)
  }

  let out = rows
  const apply = params.get("$apply")
  if (apply) return json({ value: applyQuery(out, apply) })

  const filter = params.get("$filter")
  if (filter) {
    try {
      out = out.filter(compileFilter(filter))
    } catch (err) {
      if (!(err instanceof UnsupportedFilter)) throw err
      console.info("[demo] süzgeç anlaşılmadı, satırlar süzülmeden döndü:", set, filter)
    }
  }
  const total = out.length
  const orderBy = params.get("$orderby")
  if (orderBy) out = order(out, orderBy)
  const skip = Number(params.get("$skip"))
  if (Number.isFinite(skip) && skip > 0) out = out.slice(skip)
  const top = Number(params.get("$top"))
  if (Number.isFinite(top) && params.has("$top")) out = out.slice(0, top)
  const select = params.get("$select")?.split(",").map((s) => s.trim())
  const body = { value: out.map((r) => project(r, select)) }
  if (params.get("$count") === "true") body["@odata.count"] = total
  return json(body)
}
