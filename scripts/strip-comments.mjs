// Kaynağın yorumlarını siler (kod aynen kalır). Yorumlar iş verisi, ölçüm ya da kişi anlatabildiği için
// eşitlenen hiçbir uygulamada herkese açık depoya girmez.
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

/** Stil dosyası: lisans notu (`/*!`) kalır, tırnak içindeki `/*` yorum sayılmaz. */
export function stripCssComments(text) {
  const MARK = "\u0000"
  return text
    .replace(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\/\*(?!!)[\s\S]*?\*\//g, (_m, str) => str ?? MARK)
    .replace(/^[ \t]*\u0000[ \t\u0000]*\n/gm, "")
    .replace(/[ \t]*\u0000/g, "")
}

/** Sayfa: HTML yorumları ile satır içi betik ve stillerin yorumları. */
export function stripHtmlComments(text) {
  return text
    .replace(/(<script(?![^>]*\bsrc=)[^>]*>)([\s\S]*?)(<\/script>)/gi, (all, open, body, close) => {
      if (/type=["'](?!module|text\/javascript)/i.test(open)) return all
      const clean = stripComments("sayfa.js", body)
      return clean == null ? all : open + clean + close
    })
    .replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/gi, (_m, open, body, close) => open + stripCssComments(body) + close)
    .replace(/^[ \t]*<!--(?!\[if)[\s\S]*?-->[ \t]*\n/gm, "")
    .replace(/<!--(?!\[if)[\s\S]*?-->/g, "")
}

/** Dosya türüne göre temiz metin; yorum taşımayan türde metnin kendisi, çözümlenemezse `null`. */
export function cleanFile(name, text) {
  if (/\.(m?js|jsx|ts|tsx)$/.test(name)) return stripComments(name, text)
  if (name.endsWith(".css")) return stripCssComments(text)
  if (name.endsWith(".html")) return stripHtmlComments(text)
  return text
}
