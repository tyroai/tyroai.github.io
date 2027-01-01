import { foldAll } from "@/lib/peopleIndex"


const SPLIT = /[\s,.;:/\\|()"'’+_–—›-]+/
const words = (s) => foldAll(s).split(SPLIT).filter(Boolean)

export function textScore(text, query) {
  const tokens = words(query)
  if (!tokens.length) return 0
  const full = foldAll(text)
  const ws = words(text)
  let score = 0
  for (const t of tokens) {
    const s = full.startsWith(t)
      ? 100
      : ws.some((w) => w.startsWith(t))
        ? 80
        : t.length >= 3 && full.includes(t)
          ? 20
          : 0
    if (!s) return 0
    score += s
  }
  return score
}

export function itemScore(label, keys, query) {
  const own = textScore(label, query)
  if (own) return own
  return keys ? Math.round(textScore(keys, query) / 2) : 0
}

export function faqScore(question, answer, query) {
  const q = textScore(question, query)
  if (q) return q + 10
  const both = textScore(`${question} ${answer}`, query)
  return both ? Math.round(both / 2) : 0
}

export function topScored(list, score, limit) {
  return list
    .map((item, i) => ({ item, i, s: score(item) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.item)
}

const ORDER = ["recent", "people", "offices", "pages", "actions", "help", "files", "external"]

export function orderGroups(groups, query) {
  const pageLead = groups.some(
    (g) => g.id === "pages" && g.items.some((it) => foldAll(it.label).startsWith(foldAll(query))),
  )
  const rank = (g) => (pageLead && g.id === "pages" ? -1 : ORDER.indexOf(g.id))
  return [...groups].sort((a, b) => rank(a) - rank(b))
}
