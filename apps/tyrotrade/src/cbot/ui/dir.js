export function inferDir(text) {
  const s = String(text ?? "").trim()
  if (/^[+↑▲]/.test(s)) return "up"
  if (/^[-−–↓▼]/.test(s)) return "down"
  return "flat"
}
