// Türkçe ekler ve süre yazımı
const VOWEL = /[aeıioöuü]/gi
/** "Cem" → "Cem'e", "Tolga" → "Tolga'ya" */
export function toWhom(name) { const v = name.toLocaleLowerCase("tr").match(VOWEL)?.at(-1) ?? "e", back = "aıou".includes(v), ends = /[aeıioöuü]$/i.test(name); return `${name}'${ends ? "y" : ""}${back ? "a" : "e"}` }
/** "Cem" → "Cem'in", "Tolga" → "Tolga'nın" */
export function whose(name) { const v = name.toLocaleLowerCase("tr").match(VOWEL)?.at(-1) ?? "e", i = { a: "ı", ı: "ı", o: "u", u: "u", e: "i", i: "i", ö: "ü", ü: "ü" }[v]; return `${name}'${/[aeıioöuü]$/i.test(name) ? "n" : ""}${i}n` }
/** Dakika → "42 dk", "1 sa 10 dk" */
export const span = (m) => (m < 60 ? `${Math.max(1, Math.round(m))} dk` : `${Math.floor(m / 60)} sa${Math.round(m % 60) ? ` ${Math.round(m % 60)} dk` : ""}`)
