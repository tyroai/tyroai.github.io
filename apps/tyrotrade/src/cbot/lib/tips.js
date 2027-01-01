import { formatDate } from "@/freight/lib/format"


export function makeTip(title, rows, note) {
  const kept = rows.filter((r) => r.value !== null && r.value !== undefined && r.value !== "")
  return kept.length >= 2 ? { title, rows: kept, ...(note ? { note } : {}) } : null
}

export function compactTips(map) {
  return Object.fromEntries(Object.entries(map).filter(([key, tip]) => key && tip))
}

export const datedLabel = (t, key, plainKey, iso) => (iso ? t(key, { date: formatDate(iso) }) : t(plainKey))
