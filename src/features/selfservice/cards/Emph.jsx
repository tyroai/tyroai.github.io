export function Emph({ text }) {
  return String(text)
    .split("**")
    .map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))
}
