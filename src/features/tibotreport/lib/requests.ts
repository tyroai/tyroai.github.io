// Bir sayının arkasındaki talepler: en yeniler ya da en uzun sürenler.
import type { ReportDoc } from "./doc"

export type Order = "new" | "long"
/** Açık talebin yaşı, kapananın süresi (saat). */
export const ageOf = ({ cols, today }: ReportDoc, i: number) =>
  cols.hours[i] < 0 ? (today - cols.day[i]) * 24 : cols.hours[i]

export function listRequests(doc: ReportDoc, rows: number[], order: Order, limit: number) {
  const { day, no } = doc.cols
  const newest = (a: number, b: number) => day[b] - day[a] || no[b] - no[a]
  return [...rows]
    .sort(order === "new" ? newest : (a, b) => ageOf(doc, b) - ageOf(doc, a) || newest(a, b))
    .slice(0, limit)
}
