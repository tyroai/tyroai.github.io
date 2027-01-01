import { getNumberFormat, pluralKey } from "@/lib/intl-cache"
import { money } from "@/lib/money"
import { urgencyOf, waitingDays } from "./model"
import type { Approval } from "./types"

/**
 * Onay görevinin kısa anlatımı — Onaylarım satırı, bildirim çanı ve Kadran aynı cümleyi kurar:
 * öne çıkan değer (tutar ya da gün) ve bekleme. Metinler `approvals.*` (Türkçesi
 * `lib/i18n/approvals` ile iner; kullanan yüzey onu içe aktarır).
 */

type T = (key: string, vars?: Record<string, unknown>) => string
export type WaitTone = "danger" | "warning" | "neutral"

const count = (t: T, locale: string, base: string, n: number) =>
  t(pluralKey(base, locale, n), {
    n: getNumberFormat(locale, { maximumFractionDigits: 2 }).format(n),
  })

/** Satırın sağındaki öne çıkan değer: masraf ve avansta tutar, izinde gün; yoksa boş. */
export function headline(item: Approval, t: T, locale: string): string {
  const s = item.summary
  if (!s) return ""
  if (s.amount != null) return money(s.amount, s.currency ?? "TRY", locale)
  if (s.days != null) return count(t, locale, "approvals.days", s.days)
  return ""
}

/** Bekleme cümlesi ve tonu: geri döndü · süresi geçti · n gündür bekliyor · bugün geldi. */
export function waitText(
  item: Approval,
  t: T,
  locale: string,
  now: Date,
): { text: string; tone: WaitTone } {
  if (item.returned) return { text: t("approvals.row.returned"), tone: "warning" }
  const urgency = urgencyOf(item, now)
  if (urgency === "overdue") return { text: t("approvals.row.overdue"), tone: "danger" }
  const days = waitingDays(item, now)
  if (days === 0) return { text: t("approvals.row.today"), tone: "neutral" }
  return {
    text: count(t, locale, "approvals.waiting", days),
    tone: urgency === "stale" ? "warning" : "neutral",
  }
}
