import { foldTr, isAllowedUrl, safeExternalUrl } from "@/lib/utils"

export const KINDS = ["agents", "aiApps", "businessApps"]

export const KIND = {
  agents: { all: "allAgents", upsert: "upsertAgent", remove: "removeAgent", tone: "agent" },
  aiApps: { all: "allAiApps", upsert: "upsertAiApp", remove: "removeAiApp", tone: "aiApp" },
  businessApps: {
    all: "allBusinessApps",
    upsert: "upsertBusinessApp",
    remove: "removeBusinessApp",
    tone: "businessApp",
  },
}

export const parseSub = (raw) => (KINDS.includes(raw) ? raw : KINDS[0])

export const isShown = (item) => item?.isActive !== false

export const STATUSES = ["all", "on", "off"]

const SEARCH_FIELDS = ["name", "description", "url", "id", "tenantId", "clientId", "agentId"]

export function matchesQuery(item, query) {
  const words = foldTr(query).trim().split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const hay = SEARCH_FIELDS.map((k) => foldTr(item?.[k])).join(" ")
  return words.every((w) => hay.includes(w))
}

export function filterItems(items, { query = "", status = "all" } = {}) {
  return (items ?? []).filter(
    (it) => (status === "all" || (status === "on") === isShown(it)) && matchesQuery(it, query),
  )
}

export function statusCounts(items) {
  const list = items ?? []
  const on = list.filter(isShown).length
  return { all: list.length, on, off: list.length - on }
}

export function moveIds(items, from, to) {
  const n = items?.length ?? 0
  if (from < 0 || from >= n || to < 0 || to >= n || from === to) return null
  const ids = items.map((i) => String(i.id))
  const [moved] = ids.splice(from, 1)
  ids.splice(to, 0, moved)
  return ids
}

export function emptyEntity(kind) {
  if (kind === "agents") {
    return {
      name: "",
      description: "",
      tenantId: "",
      clientId: "",
      agentId: "",
      iconName: "Robot01Icon",
      logo: null,
      isActive: true,
    }
  }
  const iconName = kind === "aiApps" ? "AiBrain02Icon" : "Office365Icon"
  return { name: "", description: "", url: "", iconName, logo: null, isActive: true }
}

export function duplicateOf(item, kind, suffix) {
  const base = emptyEntity(kind)
  const draft = Object.fromEntries(Object.keys(base).map((k) => [k, item?.[k] ?? base[k]]))
  return { ...draft, name: `${item?.name ?? ""} (${suffix})` }
}

const FORM_FIELDS = [
  "name",
  "description",
  "url",
  "tenantId",
  "clientId",
  "agentId",
  "iconName",
  "logo",
  "isActive",
]
const norm = (k, v) => (k === "isActive" ? v !== false : (v ?? ""))

export function isDirty(initial, form) {
  return FORM_FIELDS.some((k) => norm(k, initial?.[k]) !== norm(k, form?.[k]))
}

export function validateEntity(form, kind) {
  const errors = {}
  if (!String(form?.name ?? "").trim()) errors.name = "settings.catalog.form.nameRequired"
  if (kind !== "agents" && !isAllowedUrl(form?.url)) errors.url = "settings.field.urlInvalid"
  return errors
}

export function toSaved(form, kind) {
  const trimmed = String(form.url ?? "").trim()
  const url =
    kind === "agents" || !trimmed || trimmed === "#" ? form.url : safeExternalUrl(form.url)
  return { ...form, name: String(form.name ?? "").trim(), url }
}

export function hostOf(url) {
  const s = String(url ?? "").trim()
  if (!s || s === "#") return ""
  try {
    return new URL(s).host
  } catch {
    return ""
  }
}
