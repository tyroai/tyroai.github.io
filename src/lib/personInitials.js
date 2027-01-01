let segmenter
function firstGrapheme(word) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return Array.from(word)[0] ?? ""
  segmenter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  for (const { segment } of segmenter.segment(word)) return segment
  return ""
}

export function initialsOf(name, locale) {
  const words = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  const lettered = words.filter((w) => /^[\p{L}\p{N}]/u.test(w))
  return (lettered.length ? lettered : words)
    .slice(0, 2)
    .map((w) => {
      const g = firstGrapheme(w)
      return locale ? g.toLocaleUpperCase(locale) : g.toUpperCase()
    })
    .join("")
}
