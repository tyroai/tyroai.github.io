import { MISSING, averageLine, seriesLine } from "./format"
import { isNum, myLabel } from "./numeric"

/** Grafikte seçilebilen göstergeler: iki akış (haftalık) ve iki stok (birikmiş). */
export const CHART_METRICS = ["netSales", "exports", "accumulated", "commitments"]

/**
 * Seri kuralı (tasarım belgesi §5): bu MY = ilk seri rengi ve en kalın çizgi, geçen yıl = ikinci seri
 * rengi, 5 yıl ortalaması (yalnız tüm yıllar varsa) = nötr noktalı çizgi. İki ihracat modülü de bunu kullanır.
 */
export function weekChartLines(my, avgLabel) {
  return [
    { key: "current", label: myLabel(my), ...seriesLine(0), width: 3, dots: true, kind: "line" },
    { key: "lastYear", label: myLabel(my - 1), ...seriesLine(1), kind: "line" },
    { key: "avg5", label: avgLabel, ...averageLine, dashed: true, kind: "dash" },
  ]
}

/** Eksen ortak ayarları: çizgi ve çentik yok; yazı rengi ve boyu `charts.css`ten gelir. */
export const AXIS = { tickLine: false, axisLine: false }

/** `Legend` öğeleri: ekran göstergesi ve PNG anahtarı aynı serilerden beslenir. */
export const legendItems = (lines) => lines.map((l) => ({ label: l.label, color: l.token, kind: l.kind }))

/**
 * Ekran okuyucu özeti (grafiğin adı `aria-label`da, burası açıklaması): son dolu haftanın değerleri.
 * Görünen grafikle aynı diziden okunur, ayrı hesap yoktur. Eksik değer tire olur.
 */
export function lineSummary({ data, lines, format, weekText }) {
  const last = [...data].reverse().find((d) => isNum(d.current))
  if (!last) return ""
  const values = lines.map((l) => `${l.label}: ${isNum(last[l.key]) ? format(last[l.key]) : MISSING}`)
  return `${weekText(last.week)}, ${values.join("; ")}`
}
