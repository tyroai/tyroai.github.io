import { fold } from "@/lib/fold"
import { searchPeople } from "@/lib/peopleIndex"

export const MAX_CANDIDATES = 5
export const MIN_QUERY = 2

const low = (v) =>
  String(v ?? "")
    .trim()
    .toLowerCase()
const domainOf = (address) => low(address).split("@")[1] ?? ""
const isPerson = (p, limited) => limited || Boolean(p.givenName || p.surname)
const keysOf = (p) => [low(p.upn), low(p.address)].filter(Boolean)
const matchesText = (p, q) =>
  fold(p.name).includes(q) || fold(p.address).includes(q) || fold(p.upn).includes(q)

export function delegateCandidates({ query, me, recent = [], directory = null, remote = [] }) {
  const q = fold(String(query ?? "").trim())
  if (q.length < MIN_QUERY) return []
  const self = low(me)
  const seen = new Set(self ? [self] : [])
  const out = []
  const add = (p) => {
    const keys = keysOf(p)
    if (!keys.length || keys.some((k) => seen.has(k))) return
    keys.forEach((k) => seen.add(k))
    const address = p.upn || p.address
    out.push({ name: p.name || address, address, mail: p.address || address })
  }

  if (directory) {
    const { people, index, limited } = directory
    const known = new Map()
    for (const p of people) if (isPerson(p, limited)) keysOf(p).forEach((k) => known.set(k, p))
    for (const r of recent) {
      const hit = keysOf(r)
        .map((k) => known.get(k))
        .find(Boolean)
      if (hit && matchesText(hit, q)) add(hit)
      if (out.length >= MAX_CANDIDATES) return out
    }
    for (const { person } of searchPeople(index, query)) {
      if (!isPerson(person, limited)) continue
      add(person)
      if (out.length >= MAX_CANDIDATES) break
    }
    return out
  }

  const home = domainOf(me)
  for (const p of [...recent, ...remote]) {
    if (!home || !keysOf(p).some((k) => domainOf(k) === home)) continue
    if (!matchesText(p, q)) continue
    add(p)
    if (out.length >= MAX_CANDIDATES) break
  }
  return out
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function typedCandidate(raw, { me, directory = null }) {
  const text = String(raw ?? "").trim()
  if (!EMAIL_RE.test(text)) return null
  const want = low(text)
  if (want === low(me)) return null
  if (!directory)
    return domainOf(want) === domainOf(me) ? { name: text, address: text, mail: text } : null
  const p = directory.people.find((x) => isPerson(x, directory.limited) && keysOf(x).includes(want))
  if (!p || keysOf(p).includes(low(me))) return null
  return { name: p.name, address: p.upn || p.address, mail: p.address || p.upn }
}
