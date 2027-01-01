
export const foldText = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")

const isGroup = (item) => Array.isArray(item?.options)

export function normalizeItems(items) {
  const out = []
  items.forEach((item, i) => {
    if (isGroup(item)) {
      out.push({
        key: `g${i}`,
        label: item.label,
        options: item.options,
        hideOnSearch: item.hideOnSearch,
      })
      return
    }
    const last = out[out.length - 1]
    if (last && !last.label) last.options.push(item)
    else out.push({ key: `l${i}`, options: [item] })
  })
  return out
}

export const realValue = (o) => o.aliasOf ?? o.value

export const optionMatches = (o, needle) =>
  foldText(`${o.label} ${o.meta ?? ""} ${o.keywords ?? ""}`).includes(needle)

export function filterSections(sections, needle) {
  if (!needle) return sections
  return sections
    .filter((s) => !s.hideOnSearch)
    .map((s) => ({ ...s, options: s.options.filter((o) => optionMatches(o, needle)) }))
    .filter((s) => s.options.length)
}

export function sliceSections(sections, limit) {
  const out = []
  let left = limit
  for (const s of sections) {
    if (left <= 0) break
    if (s.options.length <= left) out.push(s)
    else out.push({ ...s, options: s.options.slice(0, left) })
    left -= s.options.length
  }
  return out
}
