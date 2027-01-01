import { dateFloor } from "@/lib/filesDates"
import { activeTypes, KNOWN_EXTS, TYPE_FAMILIES } from "@/lib/filesTypes"


const KQL_OPERATORS = /\b(AND|OR|NOT|NEAR|ONEAR|XRANK|WORDS)\b/g

const PREFIX_EVERY_WORD = true

export function kqlSafe(text) {
  const words = String(text ?? "")
    .normalize("NFC")
    .replace(/["():*\\[\]{}<>=]/g, " ")
    .replace(KQL_OPERATORS, (w) => w.toLowerCase())
    .split(/\s+/)
    .map((w) => w.replace(/^[+-]+/, ""))
    .filter(Boolean)
  if (!words.length) return ""
  const last = words.length - 1
  return words
    .map((w, i) => ((PREFIX_EVERY_WORD || i === last) && [...w].length >= 3 ? `${w}*` : w))
    .join(" ")
}

export function kqlPhrase(value) {
  return `"${String(value ?? "").replace(/"/g, "")}"`
}

export function pathKql(webUrl) {
  if (!webUrl) return ""
  let url = String(webUrl)
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "")
  try {
    url = decodeURI(url)
  } catch {
  }
  return `path:${kqlPhrase(url)}`
}

export function typesKql(types) {
  const list = activeTypes(types)
  if (!list.length) return ""
  const known = list.filter((t) => t !== "other")
  if (list.includes("other"))
    return known.length ? "" : KNOWN_EXTS.map((e) => `-filetype:${e}`).join(" ")
  const exts = known.flatMap((t) => TYPE_FAMILIES.find((f) => f.id === t)?.exts ?? [])
  if (!exts.length) return ""
  return `(${exts.map((e) => `filetype:${e}`).join(" OR ")})`
}

export function typesNeedClientFilter(types) {
  const list = activeTypes(types)
  return list.includes("other") && list.some((t) => t !== "other")
}

export function dateKql(preset, now = Date.now()) {
  const floor = dateFloor(preset, now)
  if (floor == null) return ""
  const iso = new Date(floor).toISOString().replace(/\.\d{3}Z$/, "Z")
  return preset === "older" ? `LastModifiedTime<${iso}` : `LastModifiedTime>=${iso}`
}

export function personKql(person, upn) {
  if (!upn) return ""
  const who = kqlPhrase(upn)
  if (person === "me") return `(EditorOWSUSER:${who} OR AuthorOWSUSER:${who})`
  if (person === "others") return `-EditorOWSUSER:${who}`
  return ""
}
