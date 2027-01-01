import { getNumberFormat } from "@/lib/intl-cache"

export function compactHours(minutes, t, locale) {
  return minutes < 60
    ? t("calendar.durationMinutes", { minutes })
    : t("calendar.durationHours", {
        hours: getNumberFormat(locale, { maximumFractionDigits: 1 }).format(minutes / 60),
      })
}

export function formatHM(total, t) {
  const h = Math.floor(total / 60)
  const m = total % 60
  const parts = []
  if (h) parts.push(`${h} ${t("myspace.rhythm.h")}`)
  if (m || !h) parts.push(`${m} ${t("myspace.rhythm.m")}`)
  return parts.join(" ")
}
