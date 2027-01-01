const MARK = /\[([^\]]+)\]\((\w+)\)/g

export const termed = (label, id) => (id ? `[${label}](${id})` : label)

export function splitTerms(text) {
  const src = String(text ?? "")
  const parts = []
  let last = 0
  for (const m of src.matchAll(MARK)) {
    if (m.index > last) parts.push(src.slice(last, m.index))
    parts.push({ text: m[1], id: m[2] })
    last = m.index + m[0].length
  }
  if (last < src.length) parts.push(src.slice(last))
  return parts
}

export const plainText = (text) => String(text ?? "").replace(MARK, "$1")
