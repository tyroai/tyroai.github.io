const isNum = (v) => typeof v === "number" && Number.isFinite(v)

export function sparkProps(points, n, note) {
  const kept = (points ?? []).filter((p) => isNum(p?.value)).slice(-n)
  return {
    spark: kept.map((p) => p.value),
    sparkInfo: { labels: kept.map((p) => p.label), texts: kept.map((p) => p.text), note: note ? note(kept.length) : undefined },
  }
}

export const nearestIndex = (ratio, count) => (count < 2 ? 0 : Math.min(count - 1, Math.max(0, Math.round(ratio * (count - 1)))))
