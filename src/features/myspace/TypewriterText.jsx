export function TypewriterText({ text, delay = 0, step = 34 }) {
  return Array.from(text).map((ch, i) => (
    <span
      key={i}
      className="ms-type-char"
      style={{ "--type-at": `${delay + i * step}ms`, "--type-step": `${step}ms` }}
    >
      {ch}
    </span>
  ))
}
