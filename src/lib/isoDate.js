export function parseIsoDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""))
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null
}
