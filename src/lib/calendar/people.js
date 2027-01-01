import { firstName } from "./attendees"


export const personLayer = (address) => `p:${String(address ?? "").toLowerCase()}`

const lower = (v) => String(v ?? "").toLocaleLowerCase("tr")
const clip = (word, n) => Array.from(word).slice(0, n).join("")

function lastWord(p) {
  const words = String(p?.name ?? "")
    .trim()
    .split(/\s+/)
  return words.length > 1 && !words[0].includes("@") ? words.at(-1) : ""
}

const fullOf = (r) => String(r.p.name || r.p.address).trim()
const prefixName = (r, n) =>
  r.last ? `${r.first} ${clip(r.last, n)}${Array.from(r.last).length > n ? "." : ""}` : r.first

function distinct(group) {
  const people = [...new Map(group.map((r) => [lower(fullOf(r)), r])).values()]
  const longest = Math.max(...people.map((r) => Array.from(r.last).length), 1)
  for (let n = 1; n <= longest; n++) {
    const names = people.map((r) => lower(prefixName(r, n)))
    if (new Set(names).size === people.length) return group.map((r) => prefixName(r, n))
  }
  return group.map(fullOf)
}

export function shortNames(people) {
  const rows = (people ?? []).map((p) => ({
    key: String(p.address).toLowerCase(),
    p,
    first: firstName(p),
    last: lastWord(p),
  }))
  const groups = new Map()
  for (const r of rows) groups.set(lower(r.first), [...(groups.get(lower(r.first)) ?? []), r])
  const out = new Map()
  for (const group of groups.values()) {
    if (group.length === 1) out.set(group[0].key, group[0].first)
    else distinct(group).forEach((name, i) => out.set(group[i].key, name))
  }
  return out
}
