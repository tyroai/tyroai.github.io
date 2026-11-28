// Mini çizgi (Spark) yardımcıları: noktaları etiketle, imleci en yakın noktaya çevir. React bilmez (tests/unit/cbotSpark.test.js).
const isNum = (v) => typeof v === "number" && Number.isFinite(v)

/**
 * Etiketli noktalardan çizgi için sayı dizisi ve ipucu bilgisi: boş değerler atılır, son `n` nokta kalır, her
 * nokta kendi dönem etiketi ve biçimli metniyle aynı sırada gider. `note`: çizginin altına yazılan açıklama
 * (sayıyı alır: "Son 26 hafta"). Dönüş kancanın öğesine yayılır: `{ spark, sparkInfo }`.
 */
export function sparkProps(points, n, note) {
  const kept = (points ?? []).filter((p) => isNum(p?.value)).slice(-n)
  return {
    spark: kept.map((p) => p.value),
    sparkInfo: { labels: kept.map((p) => p.label), texts: kept.map((p) => p.text), note: note ? note(kept.length) : undefined },
  }
}

/** İmleç konumu (0–1) → en yakın nokta sırası. */
export const nearestIndex = (ratio, count) => (count < 2 ? 0 : Math.min(count - 1, Math.max(0, Math.round(ratio * (count - 1)))))
