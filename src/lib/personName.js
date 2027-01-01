const LETTER = /\p{L}/u
const LOWER = /\p{Ll}/u

export function tidyPersonName(raw) {
  return String(raw ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      !LETTER.test(word) || LOWER.test(word)
        ? word
        : word
            .toLocaleLowerCase("tr")
            .replace(/(^|[-'’])(\p{L})/gu, (_, sep, ch) => sep + ch.toLocaleUpperCase("tr")),
    )
    .join(" ")
}
