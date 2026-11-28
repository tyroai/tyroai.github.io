/** Yönü metinden çıkarır: "+12,3 %" artış, "-5" ya da "−5" azalış, gerisi yatay. */
export function inferDir(text) {
  const s = String(text ?? "").trim()
  if (/^[+↑▲]/.test(s)) return "up"
  if (/^[-−–↓▼]/.test(s)) return "down"
  return "flat"
}
