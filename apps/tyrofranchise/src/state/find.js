// Arama: satırı, ekranda sütunu olmasa da bilinen her alanından bul (telefonda az sütun var, şehir hücrenin içinde).
import { fold } from "@tyro/ui/lib/format.js"

/** seek(rows, "izmir alev", (d) => [d.name, d.city, d.tier]) */
export function seek(rows, q, fields) {
  const words = fold(q).split(/\s+/).filter(Boolean)
  return words.length ? rows.filter((r) => { const t = fold(fields(r).join(" ")); return words.every((w) => t.includes(w)) }) : rows
}
