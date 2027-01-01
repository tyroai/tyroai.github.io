import { getDateTimeFormat } from "@/lib/intl-cache"

export function editedStamp(date: Date | null, locale: string): string {
  if (!date) return ""
  return getDateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}
