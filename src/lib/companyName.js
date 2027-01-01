import { COMPANY_SHORT_NAMES } from "@/data/companyShortNames"


const START = "(^|[^\\p{L}\\p{N}])"
const I = "[iİıI]"

const SUFFIXES = [
  {
    re: new RegExp(`${START}(san\\.)\\s*(?:(ve)\\s*)?(t${I}c\\.)`, "giu"),
    canon: ["San.", "ve", "Tic."],
  },
  {
    re: new RegExp(`${START}(t${I}c\\.)\\s*(?:(ve)\\s*)?(san\\.)`, "giu"),
    canon: ["Tic.", "ve", "San."],
  },
  { re: new RegExp(`${START}(ltd\\.)\\s*(şt${I}\\.)`, "giu"), canon: ["Ltd.", "Şti."] },
  {
    re: new RegExp(`(^|[^\\p{L}\\p{N}.])(a\\.)\\s*(ş)(\\.?)(?![\\p{L}\\p{N}])`, "giu"),
    canon: ["A.", "Ş", "."],
    join: "",
  },
]

const WORD = /[\p{L}\p{N}]/u

export function tidyCompanyName(value) {
  const s = String(value ?? "").trim()
  if (!s) return ""
  const upper = s === s.toLocaleUpperCase("tr")
  return SUFFIXES.reduce(
    (out, { re, canon, join = " " }) =>
      out.replace(re, (...args) => {
        const [match, lead, ...rest] = args
        const offset = rest.at(-2)
        const parts = rest
          .slice(0, -2)
          .map((p, i) => (p ? (upper ? p : canon[i]) : ""))
          .filter(Boolean)
        const next = rest.at(-1)[offset + match.length]
        return lead + parts.join(join) + (next && WORD.test(next) ? " " : "")
      }),
    s,
  )
}

const fold = (word) =>
  word
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/[.,]/g, "")

const nameKey = (value) =>
  fold(String(value ?? ""))
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "")
const KNOWN = new Map()
for (const [code, names] of Object.entries(COMPANY_SHORT_NAMES))
  for (const name of [code, ...names]) KNOWN.set(nameKey(name), names[0])

const LEGAL = new Set([
  "san",
  "sanayi",
  "sanayii",
  "tic",
  "ticaret",
  "ltd",
  "limited",
  "sti",
  "sirketi",
  "as",
  "anonim",
  "inc",
  "llc",
  "llp",
  "gmbh",
  "bv",
  "sa",
  "co",
  "corp",
  "plc",
  "pvt",
  "ltda",
  "srl",
  "spa",
  "ag",
  "kg",
  "too",
  "ooo",
  "jsc",
  "fze",
  "fzco",
  "dmcc",
])
const SECTOR = new Set([
  "gida",
  "tarim",
  "urunleri",
  "lojistik",
  "nakliyat",
  "insaat",
  "enerji",
  "tekstil",
  "kimya",
  "pazarlama",
  "ithalat",
  "ihracat",
  "hizmetleri",
  "danismanlik",
  "dis",
  "yazilim",
  "bilisim",
])
const JOINERS = new Set(["ve", "&", "-", "and"])

export function shortCompanyName(value) {
  const tidy = tidyCompanyName(value)
  const words = tidy.split(/\s+/).filter(Boolean)
  while (words.length > 1 && LEGAL.has(fold(words[0]))) words.shift()
  const tail = words.findIndex((w) => LEGAL.has(fold(w)))
  const kept = tail === -1 ? words : words.slice(0, tail)
  while (kept.length && JOINERS.has(fold(kept.at(-1)))) kept.pop()
  if (tail !== -1) while (kept.length > 2 && SECTOR.has(fold(kept.at(-1)))) kept.pop()
  return kept.length ? kept.join(" ") : tidy
}

const titleWord = (w) => {
  if ([...w].filter((c) => /\p{L}/u.test(c)).length <= 3) return w
  const rest = /[İŞĞÜÖÇ]/u.test(w) ? w.slice(1).toLocaleLowerCase("tr") : w.slice(1).toLowerCase()
  return w.charAt(0) + rest
}

export function displayCompanyName(value) {
  const known = KNOWN.get(nameKey(value))
  if (known) return known
  const short = shortCompanyName(value)
  const upper = /\p{L}/u.test(short) && short === short.toLocaleUpperCase("tr")
  return upper ? short.split(" ").map(titleWord).join(" ") : short
}

export function companyLabel(code, name) {
  const short =
    COMPANY_SHORT_NAMES[
      String(code ?? "")
        .trim()
        .toUpperCase()
    ]?.[0]
  return short ?? displayCompanyName(name || code)
}
