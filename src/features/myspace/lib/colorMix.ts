const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

/** İki #rrggbb rengin t oranında karışımı (t=0 → a, t=1 → b). */
export function mix(a: string, b: string, t: number): string {
  const A = hex(a)
  const B = hex(b)
  return `#${A.map((v, i) =>
    Math.round(v * (1 - t) + (B[i] ?? 0) * t)
      .toString(16)
      .padStart(2, "0"),
  ).join("")}`
}
