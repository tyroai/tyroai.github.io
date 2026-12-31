// Kaynağın kod yorumlarını siler (kod aynen kalır). Yorumlar iş verisi ya da kişi anlatabildiği için
// `apps.config.mjs`te `stripComments: true` olan uygulamalarda yayına gitmez.
import { parseSync } from "rolldown/experimental"

// Derleyiciye konuşan yorumlar kalır.
const KEEP = /[@#]__PURE__|@vite-ignore|@jsx|<reference|webpackChunkName/

/** Yorumsuz metin; dosya çözümlenemezse `null`. */
export function stripComments(name, text) {
  const { comments, errors } = parseSync(name, text, {})
  if (errors.length) return null
  let out = ""
  let at = 0
  for (const c of comments) {
    if (KEEP.test(c.value)) continue
    let { start, end } = c
    const lineStart = text.lastIndexOf("\n", start - 1) + 1
    const nl = text.indexOf("\n", end)
    const lineEnd = nl < 0 ? text.length : nl
    const alone = !text.slice(Math.max(lineStart, at), start).trim() && lineStart >= at && !text.slice(end, lineEnd).trim()
    if (alone) {
      // Yalnız yorumdan oluşan satırlar bütünüyle gider.
      out += text.slice(at, lineStart)
      at = Math.min(lineEnd + 1, text.length)
      continue
    }
    const tail = !text.slice(end, lineEnd).trim()
    if (tail) while (start > at && /[ \t]/.test(text[start - 1])) start--
    out += text.slice(at, start)
    if (!tail) out += c.value.includes("\n") ? "\n" : " "
    at = end
  }
  return out + text.slice(at)
}
