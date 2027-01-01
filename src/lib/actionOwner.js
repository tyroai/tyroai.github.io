const fold = (text) =>
  String(text ?? "")
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")

export const nameKey = (name) =>
  fold(name)
    .split(/[\s,.;()]+/)
    .filter(Boolean)
    .sort()
    .join(" ")

export function splitMine(actions, names) {
  const keys = new Set(names.map(nameKey).filter((key) => key.includes(" ")))
  if (!keys.size || !actions?.length) return null
  const mine = []
  const others = []
  actions.forEach((a, i) => (a.owner && keys.has(nameKey(a.owner)) ? mine : others).push(i))
  return mine.length ? { mine, others } : null
}
