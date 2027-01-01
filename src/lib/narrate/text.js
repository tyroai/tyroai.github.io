const LETTERS = { ı: "i", ş: "s", ğ: "g", ü: "u", ö: "o", ç: "c", â: "a", î: "i", û: "u" }

export function fold(text) {
  return String(text ?? "")
    .toLocaleLowerCase("tr")
    .replace(/[’'`´]/g, "")
    .replace(/[ışğüöçâîû]/g, (c) => LETTERS[c])
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
}

export const words = (folded) => folded.match(/[\p{L}\p{N}]+/gu) ?? []

export const stem = (word, root, max = 6) =>
  word.startsWith(root) && word.length - root.length <= max

export function findStem(list, roots, max) {
  for (const w of list) for (const r of roots) if (stem(w, r, max)) return r
  return null
}

export const mask = (text, from, to) => text.slice(0, from) + " ".repeat(to - from) + text.slice(to)
