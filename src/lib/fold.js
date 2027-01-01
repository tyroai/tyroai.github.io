const FOLD = { ı: "i", ğ: "g", ü: "u", ş: "s", ö: "o", ç: "c", â: "a", î: "i", û: "u" }

export function fold(text) {
  return String(text ?? "")
    .toLocaleLowerCase("tr")
    .replace(/[ığüşöçâîû]/g, (ch) => FOLD[ch])
    .trim()
}
