import { dateKql, kqlSafe, personKql, typesKql } from "@/lib/filesKql"
import { activeTypes } from "@/lib/filesTypes"


export const SORTS = ["relevance", "modified", "name", "size"]
const SORT_PROPERTY = {
  modified: { name: "lastModifiedDateTime", isDescending: true },
  name: { name: "name", isDescending: false },
  size: { name: "size", isDescending: true },
}

function sortProperty(sort, caps = {}) {
  const sp = SORT_PROPERTY[sort]
  if (!sp) return null
  if (sort === "modified" && caps.sortName === "LastModifiedTime")
    return { ...sp, name: "LastModifiedTime" }
  return sp
}

export const SEARCH_CAPS = ["aggregations", "sort", "fields", "template"]

export const SEARCH_FIELDS = [
  "id",
  "name",
  "size",
  "webUrl",
  "lastModifiedDateTime",
  "lastModifiedBy",
  "createdDateTime",
  "createdBy",
  "parentReference",
  "file",
  "folder",
]

export function buildSearchRequest({
  text = "",
  scope = [],
  kind = "files",
  types = [],
  date = "",
  person = "",
  upn = "",
  personClause,
  sort = "",
  from = 0,
  size = 25,
  caps = {},
  withAggregations = false,
  now = Date.now(),
} = {}) {
  const on = (c) => caps[c] !== false
  const folders = kind === "folders"
  const terms = kqlSafe(text)
  const restrictions = [
    folders ? "IsContainer:true" : "IsDocument:true",
    folders ? "" : "-filetype:aspx",
    ...(scope ?? []),
    folders ? "" : typesKql(types),
    dateKql(date, now),
    folders ? "" : personClause !== undefined ? personClause : personKql(person, upn),
  ].filter(Boolean)
  let query
  if (!terms) query = { queryString: restrictions.join(" ") }
  else if (on("template"))
    query = { queryString: terms, queryTemplate: `({searchTerms}) ${restrictions.join(" ")}` }
  else query = { queryString: [`(${terms})`, ...restrictions].join(" ") }
  const req = { entityTypes: ["driveItem"], query, from, size }
  if (on("fields")) req.fields = SEARCH_FIELDS
  const sp = sortProperty(sort, caps)
  if (sp && on("sort")) req.sortProperties = [sp]
  if (withAggregations && on("aggregations") && !folders && !activeTypes(types).length) {
    req.aggregations = [
      {
        field: "FileType",
        size: 30,
        bucketDefinition: { sortBy: "count", isDescending: true, minimumCount: 1 },
      },
    ]
  }
  return { requests: [req] }
}

export function searchTrials(body, caps = {}) {
  const r = body?.requests?.[0] ?? {}
  const out = []
  if (r.aggregations) out.push({ cap: "aggregations", patch: { aggregations: false } })
  if (r.sortProperties) {
    if (
      r.sortProperties[0]?.name === "lastModifiedDateTime" &&
      caps.sortName !== "LastModifiedTime"
    ) {
      out.push({
        cap: "sort",
        patch: { sortName: "LastModifiedTime" },
        variant: true,
        label: "sort: lastModifiedDateTime → LastModifiedTime",
      })
    }
    out.push({ cap: "sort", patch: { sort: false } })
  }
  if (r.fields) out.push({ cap: "fields", patch: { fields: false } })
  if (r.query?.queryTemplate) out.push({ cap: "template", patch: { template: false } })
  return out
}


export const SEL_WIDE =
  "id,name,size,lastModifiedDateTime,lastModifiedBy,createdDateTime,createdBy,webUrl,folder,file,package,parentReference,remoteItem"
export const SEL_NARROW =
  "id,name,size,lastModifiedDateTime,lastModifiedBy,webUrl,folder,file,parentReference"
export const CHILD_ORDERBY = {
  name: "name",
  modified: "lastModifiedDateTime desc",
  size: "size desc",
}

export function childrenPath(base, { sort = "name", caps = {}, top = 200 } = {}) {
  const sel = caps.wideSelect === false ? SEL_NARROW : SEL_WIDE
  const ob =
    caps.orderby !== false && CHILD_ORDERBY[sort]
      ? `&$orderby=${encodeURIComponent(CHILD_ORDERBY[sort])}`
      : ""
  return `${base}?$top=${top}&$select=${sel}${ob}`
}

export function childrenTrials(sort, caps = {}) {
  const out = []
  if (caps.orderby !== false && CHILD_ORDERBY[sort])
    out.push({ cap: "orderby", patch: { orderby: false }, label: "$orderby kapatıldı" })
  if (caps.wideSelect !== false)
    out.push({ cap: "wideSelect", patch: { wideSelect: false }, label: "geniş $select kapatıldı" })
  return out
}
